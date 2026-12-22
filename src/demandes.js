import { xlsx } from "./xlsx.js";
import { statsHTML, remettreAZero } from "./stats.js";
// Demandes de réservation : enregistrement dans la base D1 (binding DB),
// e-mails via Brevo (secret BREVO_API_KEY) et page /admin/demandes.

const ICONE = { nouvelle: "🟡", contactee: "🔵", payee: "🟢", offerte: "🎁", annulee: "⚪" };
const STATUTS = [
  ["nouvelle", "Nouvelle"],
  ["contactee", "Contactée"],
  ["payee", "Payée"],
  ["offerte", "Offerte"],
  ["annulee", "Annulée"],
];

const SCHEMA = `CREATE TABLE IF NOT EXISTS demandes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dossier TEXT UNIQUE NOT NULL,
  cree_le TEXT NOT NULL,
  sejour_id TEXT, sejour_titre TEXT, organisateur TEXT, cheque_ordre TEXT,
  formule TEXT, anticipee INTEGER, arrivee TEXT, depart TEXT,
  personnes INTEGER, chambres INTEGER, participants TEXT,
  email TEXT, telephone TEXT, club TEXT, message TEXT,
  total REAL, total_note TEXT, langue TEXT,
  statut TEXT NOT NULL DEFAULT 'nouvelle', note TEXT,
  ip_hash TEXT, mail_admin INTEGER DEFAULT 0, mail_client INTEGER DEFAULT 0,
  detail TEXT
)`;

const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const clean = (v, max = 200) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
const cleanText = (v, max = 2000) => String(v == null ? "" : v).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, max);
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// Montant dû : 0 € pour une réservation « Offerte » (le total enregistré tient déjà compte d'une remise éventuelle)
const du = (r) => (r.statut === "offerte" ? 0 : Number(r.total) || 0);
const remiseTxt = (rm, en) => rm ? `−${eur(rm.montant)}${rm.unite === "pct" ? ` (${String(rm.valeur).replace(".", ",")} %)` : ""}${rm.motif ? ` — ${rm.motif}` : ""}` : "";

function addDays(iso, n) { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function nights(a, b) { return Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 864e5); }
function fr(iso) { return iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : ""; }
const JOURS = { fr: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"], en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] };
const MOIS = { fr: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"], en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] };
function jour(iso, l = "fr") { if (!iso) return ""; const d = new Date(iso + "T12:00:00Z"); return `${JOURS[l][d.getUTCDay()]} ${d.getUTCDate()} ${MOIS[l][d.getUTCMonth()]} ${d.getUTCFullYear()}`; }
function eur(n) { return Number(n || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"; }
const dureeTxt = (n, en) => en ? `${n + 1} days / ${n} nights` : `${n + 1} jours / ${n} nuits`;

async function sha256(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Archives : un dossier figé par séjour archivé (fiche du séjour + copie des demandes au moment de l'archivage)
const SCHEMA_ARCHIVES = `CREATE TABLE IF NOT EXISTS archives (
  id INTEGER PRIMARY KEY AUTOINCREMENT, sejour_id TEXT UNIQUE NOT NULL, titre TEXT, debut TEXT, fin TEXT,
  archive_le TEXT NOT NULL, par TEXT, fiche TEXT, demandes TEXT, nb INTEGER, total REAL, purge_le TEXT, retire_ok INTEGER DEFAULT 0
)`;
const GH_REPO = "pacinight-debug/vacancespetanqueloisirs", GH_SEJOURS = "public/data/sejours.json";
const auj = () => new Date().toISOString().slice(0, 10);
// Données personnelles gardées 10 ans après la fin du séjour (pièces comptables), puis effacées par l'admin
const echeance = (fin) => { if (!fin) return ""; const d = new Date(fin + "T12:00:00Z"); d.setUTCFullYear(d.getUTCFullYear() + 10); return d.toISOString().slice(0, 10); };
const aEffacer = (a) => !a.purge_le && a.fin && echeance(a.fin) <= auj();
// Séjours archivés : retirés du site (même si une ancienne version du fichier les contient encore)
export async function sejoursArchives(env) {
  if (!env.DB) return new Set();
  try { const { results } = await env.DB.prepare("SELECT sejour_id FROM archives").all(); return new Set(results.map((r) => r.sejour_id)); } catch { return new Set(); }
}
const b64dec = (t) => new TextDecoder().decode(Uint8Array.from(atob(String(t).replace(/\s/g, "")), (c) => c.charCodeAt(0)));
function b64enc(t) { const u = new TextEncoder().encode(t); let x = ""; for (let i = 0; i < u.length; i += 0x8000) x += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(x); }
async function ghSejours(env, method = "GET", body) {
  if (!env.GITHUB_TOKEN) throw new Error("jeton GitHub absent");
  const r = await fetch(`https://api.github.com/repos/${GH_REPO}/contents/${GH_SEJOURS}${method === "GET" ? "?ref=main" : ""}`, {
    method, headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "vpl-admin", ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error("GitHub " + r.status);
  return r.json();
}
// Retire le séjour du fichier des séjours (éditeur + site) et du brouillon éventuel
async function retirerSejour(env, sid, titre) {
  const f = await ghSejours(env);
  const data = JSON.parse(b64dec(f.content));
  const avant = (data.sejours || []).length;
  data.sejours = (data.sejours || []).filter((x) => x.id !== sid);
  if (data.sejours.length !== avant) {
    await ghSejours(env, "PUT", { message: `Archivage du séjour « ${titre} »`, content: b64enc(JSON.stringify(data, null, 2) + "\n"), sha: f.sha, branch: "main" });
  }
  try {
    const br = await env.DB.prepare("SELECT data FROM brouillons WHERE fichier = 'sejours/sejours'").first();
    if (br) { const d = JSON.parse(br.data); if (Array.isArray(d.sejours) && d.sejours.some((x) => x.id === sid)) { d.sejours = d.sejours.filter((x) => x.id !== sid); await env.DB.prepare("UPDATE brouillons SET data = ? WHERE fichier = 'sejours/sejours'").bind(JSON.stringify(d)).run(); } }
  } catch { /* pas de table brouillons */ }
}
// Efface les données personnelles d'une demande (garde dossier, dates, montants, statuts)
const EFF = "(effacé)";
function anonymiser(r) {
  const voy = JSON.parse(r.participants || "[]").map(() => ({ nom: EFF, prenom: "", tel: "", email: "", adresse: "" }));
  const det = JSON.parse(r.detail || "null");
  if (det && Array.isArray(det.equipes)) det.equipes.forEach((e) => { e.joueurs = (e.joueurs || []).map((j) => (typeof j === "string" ? EFF : j)); if (typeof e.remplacant === "string") e.remplacant = EFF; });
  const mails = JSON.parse(r.mails || "[]").map((m) => ({ ...m, a: EFF }));
  return { ...r, participants: JSON.stringify(voy), email: "", telephone: "", club: "", message: "", ip_hash: "", detail: det ? JSON.stringify(det) : r.detail, mails: JSON.stringify(mails) };
}

let schemaOk = false;
async function ensureSchema(env) {
  if (schemaOk) return;
  await env.DB.prepare(SCHEMA).run();
  try { await env.DB.prepare("ALTER TABLE demandes ADD COLUMN detail TEXT").run(); } catch { /* colonne déjà présente */ }
  try { await env.DB.prepare("ALTER TABLE demandes ADD COLUMN origine TEXT").run(); } catch { /* colonne déjà présente */ }
  try { await env.DB.prepare("ALTER TABLE demandes ADD COLUMN attente INTEGER DEFAULT 0").run(); } catch { /* colonne déjà présente */ }
  try { await env.DB.prepare("ALTER TABLE demandes ADD COLUMN mails TEXT").run(); } catch { /* colonne déjà présente */ }
  try { await env.DB.prepare("ALTER TABLE demandes ADD COLUMN archive INTEGER").run(); } catch { /* colonne déjà présente */ }
  await env.DB.prepare(SCHEMA_ARCHIVES).run();
  schemaOk = true;
}

async function loadData(env, origin) {
  const get = async (p) => (await env.ASSETS.fetch(new Request(origin + p))).json();
  const [s, r, c] = await Promise.all([get("/data/sejours.json"), get("/data/reglages.json").catch(() => ({})), get("/data/chambres.json").catch(() => ({}))]);
  return { sejours: await marquerComplets(env, s.sejours || []), cfg: r || {}, types: (c && c.types) || [] };
}

/* Complet automatique : stock de chambres par type (et version supérieure) saisi dans l'admin.
   Seules les réservations « Payée » (hors liste d'attente) sont décomptées. Un type plein est grisé dans le formulaire ;
   quand tous les types listés sont pleins, le séjour passe « Complet » (réservation en liste d'attente) */
const cleStock = (type, sup) => `${type}|${sup ? 1 : 0}`;
export async function chambresPayees(env) {
  if (!env.DB) return {};
  const q = () => env.DB.prepare("SELECT sejour_id, detail FROM demandes WHERE statut IN ('payee', 'offerte') AND COALESCE(attente, 0) = 0").all();
  try {
    let res; try { res = await q(); } catch { await ensureSchema(env); res = await q(); } // colonne « attente » pas encore créée
    const out = {};
    for (const r of res.results) {
      const det = JSON.parse(r.detail || "null"); if (!det) continue;
      const m = (out[r.sejour_id] = out[r.sejour_id] || {});
      for (const c of det.chambres || []) { const k = cleStock(c.type, c.sup); m[k] = (m[k] || 0) + 1; }
    }
    return out;
  } catch { return {}; }
}
export function stockSejour(s, payees) {
  // Uniquement si l'admin a coché « Gérer le complet automatiquement » sur le séjour
  const lignes = (s.complet_auto_actif === true && Array.isArray(s.chambres_dispo) ? s.chambres_dispo : []).filter((x) => x && x.chambre && x.nombre !== "" && x.nombre != null && !isNaN(Number(x.nombre)));
  const pay = payees || {};
  const pleins = lignes.filter((x) => (pay[cleStock(x.chambre, x.superieure)] || 0) >= Number(x.nombre)).map((x) => cleStock(x.chambre, x.superieure));
  return { lignes, pleins, toutPlein: lignes.length > 0 && pleins.length === lignes.length };
}
export async function marquerComplets(env, sejours) {
  if (!sejours.some((s) => s.complet_auto_actif === true && Array.isArray(s.chambres_dispo) && s.chambres_dispo.length)) return sejours;
  const pay = await chambresPayees(env);
  return sejours.map((s) => {
    const st = stockSejour(s, pay[s.id]);
    if (!st.lignes.length) return s;
    const x = { ...s, pleins: st.pleins };
    if (st.toutPlein && !s.complet) { x.complet = true; x.complet_auto = true; }
    return x;
  });
}

const TYPES_DEFAUT = [
  { code: "individuelle", nom_fr: "Individuelle", nom_en: "Single", capacite: 1 }, { code: "double", nom_fr: "Double", nom_en: "Double", capacite: 2 },
  { code: "twin", nom_fr: "Twin (2 lits)", nom_en: "Twin (2 beds)", capacite: 2 }, { code: "triple", nom_fr: "Triple", nom_en: "Triple", capacite: 3 },
];
const TABLEAUX = {
  doublette: [["d", "Doublettes", "Doubles", 2]],
  triplette: [["t", "Triplettes", "Triples", 3]],
  veterans: [["tm", "Triplettes masculines", "Men's triples", 3], ["df", "Doublettes féminines", "Women's doubles", 2]],
};

/* Calcul du prix : mêmes règles que le formulaire du site (public/assets/js/app.js) */
export function tarif(s, arr, dep) {
  const durs = [...new Set((s.formules || []).map((f) => Number(f.nuits)).filter((n) => n > 0))].sort((a, b) => a - b);
  if (!durs.length) return null;
  const d1 = s.date_debut, max = durs[durs.length - 1], end = addDays(d1, max);
  const avant = Math.max(0, Math.min(4, Number(s.nuits_avant) || 0)), apres = Math.max(0, Math.min(4, Number(s.nuits_apres) || 0));
  const arrOk = []; for (let i = avant; i >= 0; i--) arrOk.push(addDays(d1, -i));
  const depOk = durs.map((n) => addDays(d1, n)); for (let j = 1; j <= apres; j++) depOk.push(addDays(end, j));
  if (!arrOk.includes(arr) || !depOk.includes(dep)) return null;
  const before = nights(arr, d1);
  let dur, after = 0;
  if (dep <= end) dur = nights(d1, dep); else { dur = max; after = nights(end, dep); }
  const extra = before + after;
  const fo = (type) => (s.formules || []).find((f) => Number(f.nuits) === dur && f.chambre === type);
  const prix = (type) => { const f = fo(type); return f ? Number(f.prix) + extra * (Number(f.prix_nuit_sup) || 0) : null; };
  const inconnu = (type) => { const f = fo(type); return extra > 0 && !!f && !Number(f.prix_nuit_sup); };
  return { dur, before, after, extra, fo, prix, inconnu };
}

/* ---------- POST /api/demande ---------- */
export async function creerDemande(request, env) {
  if (!env.DB) return json({ ok: false, error: "base non configurée" }, 503);
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: "format" }, 400); }
  // Saisie par l'admin (réservation prise par téléphone, bulletin papier…) : session admin obligatoire
  const adm = b.admin ? await readSession(request, env) : null;
  if (b.admin && !adm) return json({ ok: false, error: "session" }, 401);
  if (b.botcheck && !adm) return json({ ok: true, dossier: "VPL-0000-00000" }); // robot : on fait semblant
  const editId = adm && b.id != null ? parseInt(b.id, 10) : null;

  const origin = new URL(request.url).origin;
  const { sejours, cfg, types } = await loadData(env, origin);
  const TYPES = types.length ? types : TYPES_DEFAUT;
  const today = new Date().toISOString().slice(0, 10);
  const archives = await sejoursArchives(env);
  const s0 = archives.has(b.sejour) ? null : adm ? sejours.find((x) => x.id === b.sejour) : sejours.find((x) => x.id === b.sejour && x.actif !== false && (!x.date_fin || x.date_fin >= today));
  // Sur le site, les formules non affichées (case « Afficher sur le site » décochée) ne sont pas réservables
  const s = s0 && !adm ? { ...s0, formules: (s0.formules || []).filter((f) => f.visible_site !== false && f.masquer_site !== true) } : s0;
  const tf = s && tarif(s, String(b.arrivee || ""), String(b.depart || ""));
  const email = clean(b.email, 120).toLowerCase();
  const voy = (Array.isArray(b.voyageurs) ? b.voyageurs : []).slice(0, 20).map((p) => ({
    nom: clean(p && p.nom, 80), prenom: clean(p && p.prenom, 80), tel: clean(p && p.tel, 30),
    email: clean(p && p.email, 120).toLowerCase(), adresse: clean(p && p.adresse, 200),
    // Adresse découpée (n° et rue, code postal, ville, pays) gardée pour pouvoir la modifier ensuite dans l'admin
    ...(p && (p.rue || p.cp || p.ville) ? { rue: clean(p.rue, 150), cp: clean(p.cp, 20), ville: clean(p.ville, 80), pays: clean(p.pays, 60) } : {}),
  }));
  const n = voy.length;
  const bad = () => json({ ok: false, error: "champs" }, 400);
  if (adm) { if (!s || !tf || !n || (email && !EMAIL_RE.test(email)) || voy.some((p) => !p.nom || !p.prenom || (p.email && !EMAIL_RE.test(p.email)))) return bad(); }
  else if (!s || !tf || !n || !EMAIL_RE.test(email) || !b.consentement || voy.some((p) => !p.nom || !p.prenom || !p.tel || !p.adresse || !EMAIL_RE.test(p.email))) return bad();

  // Chambres : chaque voyageur dans une seule chambre, capacité respectée, prix connu
  const cap = (code) => Number((TYPES.find((x) => x.code === code) || {}).capacite) || 0;
  const nom = (code, en) => { const x = TYPES.find((y) => y.code === code) || {}; return (en && x.nom_en) || x.nom_fr || code; };
  const rooms = (Array.isArray(b.chambres) ? b.chambres : []).slice(0, 20).map((r) => ({
    type: clean(r && r.type, 30), occ: (Array.isArray(r && r.occ) ? r.occ : []).map(Number), sup: !!(r && r.sup),
    av: Math.max(0, Math.min(60, parseInt(r && r.av, 10) || 0)), ap: Math.max(0, Math.min(60, parseInt(r && r.ap, 10) || 0)),
  }));
  const seen = new Set();
  for (const r of rooms) {
    if (!r.occ.length || r.occ.length > cap(r.type) || tf.prix(r.type) == null) return bad();
    if (r.occ.length === 1 && r.type !== "individuelle" && tf.prix("individuelle") != null) return bad(); // personne seule = individuelle
    if (!adm && r.occ.length >= 2 && cap(r.type) > r.occ.length && TYPES.some((x) => Number(x.capacite) === r.occ.length && tf.prix(x.code) != null)) return bad(); // ex. 2 personnes ≠ triple
    for (const i of r.occ) { if (!Number.isInteger(i) || i < 0 || i >= n || seen.has(i)) return bad(); seen.add(i); }
  }
  if (seen.size !== n) return bad();
  // Type de chambre plein (stock de l'admin atteint par les réservations payées) : refusé, sauf en liste d'attente
  if (!adm && !s.complet && Array.isArray(s.pleins) && rooms.some((r) => s.pleins.includes(`${r.type}|${r.sup ? 1 : 0}`))) return json({ ok: false, error: "plein" }, 400);

  // Équipes (facultatives)
  const tabs = TABLEAUX[s.equipes] || [];
  const used = new Set();
  const equipes = [];
  for (const e of (Array.isArray(b.equipes) ? b.equipes : []).slice(0, 40)) {
    const tb = tabs.find((x) => x[0] === (e && e.tableau));
    if (!tb) continue;
    // Joueur = n° de voyageur, ou nom saisi à la main (joueur qui ne voyage pas avec ce dossier)
    const joueur = (v) => (typeof v === "string" && v.trim() && !/^\d+$/.test(v.trim()) ? clean(v, 60) : Number(v));
    const joueurs = (Array.isArray(e.joueurs) ? e.joueurs : []).filter((v) => v !== "" && v != null).map(joueur).slice(0, tb[3]);
    const remp = s.remplacant && e.remplacant != null && e.remplacant !== "" ? joueur(e.remplacant) : null;
    const all = remp == null ? joueurs : [...joueurs, remp];
    const idx = all.filter((i) => typeof i !== "string");
    if (idx.some((i) => !Number.isInteger(i) || i < 0 || i >= n || used.has(i))) return bad();
    if (all.some((i) => i === "")) return bad();
    idx.forEach((i) => used.add(i));
    if (all.length) equipes.push({ tableau: tb[0], libelle: tb[1], libelle_en: tb[2], joueurs, remplacant: remp });
  }

  await ensureSchema(env);
  const ipHash = await sha256((request.headers.get("CF-Connecting-IP") || "") + "|vpl");
  const recent = await env.DB.prepare("SELECT COUNT(*) AS c FROM demandes WHERE ip_hash = ? AND cree_le > ?")
    .bind(ipHash, new Date(Date.now() - 3600e3).toISOString()).first();
  if (!adm && recent && recent.c >= 5) return json({ ok: false, error: "trop" }, 429);

  // Option chambre supérieure (sous réserve de disponibilité) : supplément par chambre et par nuit, réglable dans Réglages
  const supPrix = cfg.sup_prix === "" || cfg.sup_prix == null || isNaN(Number(cfg.sup_prix)) ? 40 : Number(cfg.sup_prix);
  const nbNuits = Math.max(0, Math.round((Date.parse(b.depart) - Date.parse(b.arrivee)) / 864e5)) || 0;
  // Arrivée anticipée / départ tardif d'une chambre : nuits en plus au tarif « nuit sup. » de la formule
  const chambres = rooms.map((r) => {
    const x = r.av + r.ap, f = tf.fo(r.type), ns = Number(f && f.prix_nuit_sup) || 0;
    return { type: r.type, nom: nom(r.type), nom_en: nom(r.type, true), occ: r.occ, prix: tf.prix(r.type) + x * ns, inconnu: tf.inconnu(r.type) || (x > 0 && !ns),
      ...(x ? { av: r.av, ap: r.ap, arrivee: addDays(b.arrivee, -r.av), depart: addDays(b.depart, r.ap) } : {}),
      ...(r.sup ? { sup: true, sup_nuits: nbNuits + x, sup_prix: supPrix, sup_montant: supPrix * (nbNuits + x) } : {}) };
  });
  const brut = chambres.reduce((a, r) => a + r.prix * r.occ.length + (r.sup_montant || 0), 0);
  // Remise accordée par l'admin (en € ou en %), avec son motif
  let remise = null;
  if (adm && b.remise && Number(b.remise.valeur) > 0) {
    const unite = b.remise.unite === "pct" ? "pct" : "eur", valeur = Math.round(Number(b.remise.valeur) * 100) / 100;
    const montant = unite === "pct" ? Math.round(brut * Math.min(valeur, 100)) / 100 : Math.min(valeur, brut);
    remise = { valeur, unite, motif: clean(b.remise.motif, 120), montant, brut };
  }
  const total = brut - (remise ? remise.montant : 0);
  const totalNote = chambres.some((r) => r.inconnu) ? "nuits supplémentaires à confirmer" : "";
  const ordre = s.cheque_ordre || cfg.cheque_ordre || "VPL";
  const langue = b.langue === "en" ? "en" : "fr";

  const ancien = editId ? await env.DB.prepare("SELECT * FROM demandes WHERE id = ?").bind(editId).first() : null;
  if (editId && !ancien) return json({ ok: false, error: "introuvable" }, 404);
  if (ancien && ancien.archive) return json({ ok: false, error: "Séjour archivé : cette réservation ne peut plus être modifiée." }, 403);
  let dossier = ancien ? ancien.dossier : /^VPL-\d{4}-[A-Z0-9]{5}$/.test(b.dossier) ? b.dossier : null;
  const exists = async (d) => !!(await env.DB.prepare("SELECT 1 FROM demandes WHERE dossier = ?").bind(d).first());
  while (!ancien && (!dossier || (await exists(dossier)))) {
    dossier = "VPL-" + new Date().getFullYear() + "-" + [...crypto.getRandomValues(new Uint8Array(5))].map((x) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x % 32]).join("");
  }

  const detail = { chambres, equipes, nuits_avant: tf.before, nuits_apres: tf.after, duree: tf.dur, ...(remise ? { remise } : {}) };
  const d = {
    dossier, cree_le: new Date().toISOString(), sejour_id: s.id, sejour_titre: s.titre_fr, organisateur: s.organisateur || "VPL",
    cheque_ordre: ordre, formule: dureeTxt(tf.dur) + (tf.extra ? ` + ${tf.extra} nuit(s) en plus` : ""), anticipee: tf.before,
    arrivee: b.arrivee, depart: b.depart, personnes: n, chambres: rooms.length, participants: JSON.stringify(voy), email, telephone: voy[0].tel,
    club: "", message: cleanText(b.message), total, total_note: totalNote, langue, ip_hash: ipHash, detail: JSON.stringify(detail),
    // Séjour complet : la demande du client est enregistrée en liste d'attente (hors totaux et export)
    attente: !adm && s.complet ? 1 : 0,
  };
  if (adm) {
    const st = String(b.statut || "nouvelle");
    d.statut = STATUTS.some(([k]) => k === st) ? st : "nouvelle";
    d.origine = clean(b.origine, 40) || "Autre";
    d.note = cleanText(b.note, 1000);
    if (ancien) { d.cree_le = ancien.cree_le; d.ip_hash = ancien.ip_hash; d.langue = ancien.langue || langue; if (d.origine === "Site internet") d.origine = ancien.origine || null; d.attente = ancien.attente ? 1 : 0; }
  }
  const cols = Object.keys(d);
  if (ancien) {
    const up = cols.filter((k) => k !== "dossier");
    await env.DB.prepare(`UPDATE demandes SET ${up.map((k) => k + " = ?").join(", ")} WHERE id = ?`).bind(...up.map((k) => d[k]), editId).run();
  } else await env.DB.prepare(`INSERT INTO demandes (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).bind(...cols.map((k) => d[k])).run();
  if (adm) {
    // Pas d'e-mail admin (c'est l'admin qui saisit) ; récapitulatif au client seulement si la case est cochée,
    // avec copie cachée à la boîte contact (rangée dans « Envoyés » par une règle Infomaniak)
    const contact = cfg.email_contact || "contact@vacancespetanqueloisirs.com";
    const okC = b.envoyer_mail && EMAIL_RE.test(email) && cfg.envoi_brevo === true
      ? await sendMail(env, { to: email, replyTo: contact, copie: contact, subject: langue === "en" ? `Your booking ${dossier} — Vacances Pétanque Loisirs` : `Votre réservation ${dossier} — Vacances Pétanque Loisirs`, ...mailClient({ d, voy, detail, s, cfg, origin }) })
      : false;
    if (okC) await env.DB.prepare("UPDATE demandes SET mail_client = 1 WHERE dossier = ?").bind(dossier).run();
    return json({ ok: true, dossier, total, mail: okC, ...(b.envoyer_mail && !okC ? { mail_erreur: true } : {}) });
  }

  // E-mails (une erreur d'envoi ne fait pas perdre la demande)
  const ctx = { d, voy, detail, s, cfg, origin };
  const to = cfg.email_contact || "contact@vacancespetanqueloisirs.com";
  // Brevo n'envoie que si « envoi_brevo » est coché dans Réglages (sinon la demande est seulement enregistrée)
  const viaBrevo = cfg.envoi_brevo === true;
  const [okAdmin, okClient] = !viaBrevo ? [false, false] : await Promise.all([
    sendMail(env, { to, replyTo: email, subject: `${d.attente ? "[Liste d'attente] " : ""}Nouvelle demande ${dossier} — ${s.titre_fr} (${n} pers.)`, ...mailAdmin(ctx) }),
    sendMail(env, { to: email, replyTo: to, subject: langue === "en" ? `${d.attente ? "Waiting list — " : ""}Your booking request ${dossier} — Vacances Pétanque Loisirs` : `${d.attente ? "Liste d'attente — " : ""}Votre demande ${dossier} — Vacances Pétanque Loisirs`, ...mailClient(ctx) }),
  ]);
  await env.DB.prepare("UPDATE demandes SET mail_admin = ?, mail_client = ? WHERE dossier = ?").bind(okAdmin ? 1 : 0, okClient ? 1 : 0, dossier).run();

  return json({ ok: true, dossier, mail: okAdmin, total });
}

/* ---------- Clé Brevo : appel hebdomadaire pour éviter l'expiration après 90 jours d'inactivité ---------- */
async function etat(env, cle, valeur) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS etat (cle TEXT PRIMARY KEY, valeur TEXT)").run();
  if (valeur === undefined) { const r = await env.DB.prepare("SELECT valeur FROM etat WHERE cle = ?").bind(cle).first(); return r ? JSON.parse(r.valeur) : null; }
  await env.DB.prepare("INSERT INTO etat (cle, valeur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur").bind(cle, JSON.stringify(valeur)).run();
}
export async function brevoKeepAlive(env) {
  if (!env.BREVO_API_KEY) return null;
  let status = 0;
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/statistics/aggregatedReport?days=1", { headers: { "api-key": env.BREVO_API_KEY, Accept: "application/json" } });
    status = r.status;
  } catch (e) { console.log("Brevo ping", String(e)); }
  const res = { date: new Date().toISOString(), ok: status >= 200 && status < 300, status };
  if (env.DB) await etat(env, "brevo_ping", res);
  return res;
}

// « copie » : adresse en copie cachée (bcc), invisible pour le client ; ignorée si elle est déjà destinataire
async function sendMail(env, { to, replyTo, copie, subject, html, text }) {
  if (!env.BREVO_API_KEY) return false;
  const dest = Array.isArray(to) ? to : [to];
  const bcc = copie && !dest.some((x) => x.toLowerCase() === copie.toLowerCase()) ? { bcc: [{ email: copie }] } : {};
  const from = env.MAIL_FROM || "contact@vacancespetanqueloisirs.com";
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ sender: { name: "Vacances Pétanque Loisirs", email: from }, to: dest.map((email) => ({ email })), ...bcc, replyTo: { email: replyTo }, subject, htmlContent: html, textContent: text }),
    });
    if (!r.ok) console.log("Brevo", r.status, (await r.text()).slice(0, 300));
    return r.ok;
  } catch (e) { console.log("Brevo erreur", String(e)); return false; }
}

/* Texte lisible d'une demande (e-mails et page admin) */
export function resume(row, en = false) {
  const voy = JSON.parse(row.participants || "[]");
  const det = JSON.parse(row.detail || "null");
  const who = (i) => { if (typeof i === "string") return i; const p = voy[i] || {}; return `${p.prenom || ""} ${(p.nom || "").toUpperCase()}`.trim(); };
  const voyageurs = voy.map((p, i) => `${en ? "Traveller" : "Voyageur"} ${i + 1} : ${p.prenom} ${String(p.nom || "").toUpperCase()}${p.tel ? " — " + p.tel : ""}${p.email ? " — " + p.email : ""}${p.adresse ? " — " + p.adresse : ""}`);
  const chambres = det ? det.chambres.map((r, i) => `${en ? "Room" : "Chambre"} ${i + 1} (${en ? r.nom_en || r.nom : r.nom}, ${eur(r.prix)} / pers.${r.av ? (en ? `, early arrival on ${fr(r.arrivee)} (+${r.av} night${r.av > 1 ? "s" : ""})` : `, arrivée anticipée le ${fr(r.arrivee)} (+${r.av} nuit${r.av > 1 ? "s" : ""})`) : ""}${r.ap ? (en ? `, late departure on ${fr(r.depart)} (+${r.ap} night${r.ap > 1 ? "s" : ""})` : `, départ tardif le ${fr(r.depart)} (+${r.ap} nuit${r.ap > 1 ? "s" : ""})`) : ""}${r.inconnu ? (en ? " + extra nights tbc" : " + nuits à confirmer") : ""}${r.sup ? (en ? ` + superior room option ${r.sup_nuits} × ${eur(r.sup_prix)} = ${eur(r.sup_montant)}, subject to availability` : ` + option chambre supérieure ${r.sup_nuits} × ${eur(r.sup_prix)} = ${eur(r.sup_montant)}, sous réserve de disponibilité`) : ""}) : ${r.occ.map(who).join(", ")}`) : [];
  const cnt = {};
  const equipes = det ? det.equipes.map((e) => { cnt[e.tableau] = (cnt[e.tableau] || 0) + 1; return `${en ? e.libelle_en : e.libelle} — ${en ? "team" : "équipe"} ${cnt[e.tableau]} : ${e.joueurs.map(who).join(", ")}${e.remplacant != null ? ` (${en ? "substitute" : "remplaçant"} : ${who(e.remplacant)})` : ""}`; }) : [];
  return { voy, det, voyageurs, chambres, equipes };
}

/* ---------- E-mails : HTML en tableaux (compatible Outlook) + version texte ---------- */
const NAVY = "#0b2a5b", YEL = "#f6c431", MUTED = "#5b6575";
const FONT = "font-family:Arial,Helvetica,sans-serif;";

function lignes(c, en) {
  const { d, s } = c;
  const R = resume(d, en);
  const det = R.det || {};
  const extra = (det.nuits_avant || 0) + (det.nuits_apres || 0);
  const formule = dureeTxt(det.duree || 0, en) + (extra ? ` + ${extra} ${en ? "extra night(s)" : "nuit(s) en plus"}` : "");
  const L = en
    ? ["Booking no.", "Holiday", "Arrival", "Departure", "Package", "Travellers", "Rooms", "Teams", "Contact email", "Message", "Estimated total"]
    : ["N° de dossier", "Séjour", "Arrivée", "Départ", "Formule", "Voyageurs", "Chambres", "Équipes", "E-mail de contact", "Message", "Total estimé"];
  const lg = en ? "en" : "fr";
  return [
    [L[0], [d.dossier], true],
    [L[1], [`${en ? s.titre_en || d.sejour_titre : d.sejour_titre} (${d.organisateur})`]],
    [L[2], [jour(d.arrivee, lg)]],
    [L[3], [`${jour(d.depart, lg)} (${nights(d.arrivee, d.depart)} ${en ? "nights" : "nuits"})`]],
    [L[4], [formule]],
    [L[5], R.voy.map((p) => `${p.prenom} ${String(p.nom || "").toUpperCase()}\n` + [p.tel, p.email, p.adresse].filter(Boolean).join(" · "))],
    [L[6], R.chambres.map((x) => x.replace(/^(Chambre|Room) /, "").replace(/^(\d+) /, (m, n) => `${en ? "Room" : "Chambre"} ${n} `))],
    ...(R.equipes.length ? [[L[7], R.equipes]] : []),
    [L[8], [d.email]],
    ...(d.message ? [[L[9], [d.message]]] : []),
    ...(det.remise ? [[en ? "Discount" : "Remise", [remiseTxt(det.remise, en) + (en ? ` (price before discount ${eur(det.remise.brut)})` : ` (prix avant remise ${eur(det.remise.brut)})`)]]] : []),
    d.statut === "offerte"
      ? [L[10], [`${eur(0)} — ${en ? "stay offered" : "séjour offert"}`], true]
      : [L[10], [eur(d.total) + (d.total_note ? ` + ${en ? "extra nights to be confirmed" : d.total_note}` : "")], true],
  ];
}
function tableHTML(list) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;${FONT}font-size:14px;">` +
    list.map(([k, vals, strong], i) => `<tr><td valign="top" width="34%" style="padding:9px 10px;border-bottom:1px solid #ece6d8;color:${MUTED};${i % 2 ? "" : "background:#fbf8f1;"}">${esc(k)}</td>` +
      `<td valign="top" style="padding:9px 10px;border-bottom:1px solid #ece6d8;color:#1b2433;${strong ? "font-weight:bold;" : ""}${i % 2 ? "" : "background:#fbf8f1;"}">${vals.map((v) => { const [a, ...r] = String(v).split("\n"); return `<div style="margin:0 0 ${vals.length > 1 ? 8 : 0}px;">${r.length ? `<b>${esc(a)}</b><br><span style="color:${MUTED};font-size:13px;">${r.map(esc).join("<br>")}</span>` : esc(a)}</div>`; }).join("")}</td></tr>`).join("") +
    `</table>`;
}
function tableText(list) {
  return list.map(([k, vals]) => vals.length > 1 ? `${k} :\n${vals.map((v) => "  - " + String(v).replace(/\n/g, "\n    ")).join("\n")}` : `${k} : ${vals[0] || ""}`).join("\n");
}
function shellHTML(title, inner) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#f7f1e5;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f7f1e5;"><tr><td align="center" style="padding:20px 10px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-collapse:collapse;">
<tr><td style="background:${NAVY};padding:18px 24px;${FONT}color:#ffffff;font-size:20px;font-weight:bold;">Vacances Pétanque Loisirs</td></tr>
<tr><td style="background:${YEL};height:5px;line-height:5px;font-size:0;">&nbsp;</td></tr>
<tr><td style="padding:22px 24px;${FONT}color:#1b2433;font-size:14px;line-height:1.5;">
<h1 style="margin:0 0 14px;${FONT}font-size:20px;color:${NAVY};">${esc(title)}</h1>
${inner}
</td></tr>
<tr><td style="background:${NAVY};padding:12px 24px;${FONT}color:#c8d3ea;font-size:12px;">Vacances Pétanque Loisirs · contact@vacancespetanqueloisirs.com · www.vacancespetanqueloisirs.com</td></tr>
</table></td></tr></table></body></html>`;
}
const P = (t, style = "") => `<p style="margin:0 0 12px;${FONT}font-size:14px;color:#1b2433;${style}">${t}</p>`;

function mailAdmin(c) {
  const list = lignes(c, false);
  const wl = c.d.attente ? "⏳ Liste d'attente : le séjour est complet. Cette demande n'est pas comptée dans les totaux ; vous pourrez la passer en réservation depuis l'admin." : "";
  const html = shellHTML(wl ? "Nouvelle demande en liste d'attente" : "Nouvelle demande de réservation",
    (wl ? P(`<b>${esc(wl)}</b>`, "background:#fff1c2;padding:10px 12px;") : "") + tableHTML(list) +
    P(`Chèque à l'ordre de <b>${esc(c.d.cheque_ordre)}</b>. Répondez à cet e-mail pour écrire directement au client.`, "margin-top:16px;") +
    P(`Toutes les demandes : ${c.origin}/admin/demandes`, `color:${MUTED};`));
  const text = `${wl ? "NOUVELLE DEMANDE EN LISTE D'ATTENTE\n" + wl : "NOUVELLE DEMANDE DE RÉSERVATION"}\n\n${tableText(list)}\n\nChèque à l'ordre de ${c.d.cheque_ordre}.\nRépondez à cet e-mail pour écrire directement au client.\nToutes les demandes : ${c.origin}/admin/demandes\n`;
  return { html, text };
}
function mailClient(c) {
  const en = c.d.langue === "en";
  const cfg = c.cfg;
  const list = lignes(c, en);
  const adr = cfg.cheque_adresse || "";
  const steps = en
    ? ["Print your booking form (button on the website) or write your booking number on a sheet of paper.", `Enclose a cheque payable to ${c.d.cheque_ordre}.`, `Write the booking number ${c.d.dossier} on the back of the cheque.`, adr ? `Send it to: ${adr}.` : ""]
    : ["Imprimez votre bulletin (bouton sur le site) ou notez votre numéro de dossier sur une feuille.", `Joignez un chèque à l'ordre de ${c.d.cheque_ordre}.`, `Inscrivez le numéro de dossier ${c.d.dossier} au dos du chèque.`, adr ? `Envoyez-le à : ${adr}.` : ""];
  const st = steps.filter(Boolean);
  const mention = (en ? cfg.mention_en : cfg.mention_fr) || "";
  const hello = en ? `Hello ${c.voy[0].prenom},` : `Bonjour ${c.voy[0].prenom},`;
  const intro = en ? "Thank you! We have received your booking request. Here is your summary:" : "Merci ! Nous avons bien reçu votre demande de réservation. Voici votre récapitulatif :";
  const det = c.detail || {};
  const dispo = (det.nuits_avant || det.nuits_apres) ? (en ? "Extra nights are subject to availability." : "Les nuits supplémentaires sont sous réserve de disponibilité.") : "";
  const payTitle = en ? "Pay by cheque" : "Payer par chèque";
  const q = en ? "Any question? Simply reply to this email." : "Une question ? Répondez simplement à cet e-mail.";
  const stepsHTML = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;${FONT}font-size:14px;">` +
    st.map((x, i) => `<tr><td valign="top" width="28" style="padding:4px 0;"><span style="display:inline-block;width:22px;height:22px;line-height:22px;text-align:center;border-radius:11px;background:${NAVY};color:${YEL};font-weight:bold;font-size:12px;">${i + 1}</span></td><td valign="top" style="padding:5px 0 5px 6px;color:#1b2433;">${esc(x)}</td></tr>`).join("") + `</table>`;
  // Liste d'attente (séjour complet) : message clair, pas d'instructions de paiement
  const wl = !!c.d.attente, offert = c.d.statut === "offerte";
  const ofTxt = en ? "Your stay is offered by the organisers: there is nothing to pay." : "Votre séjour vous est offert par l'organisation : vous n'avez rien à payer.";
  const ofBox = offert ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px;"><tr><td style="background:#e9f7ec;border:2px solid #2e9e4f;padding:12px 14px;${FONT}font-size:14px;font-weight:bold;color:#11612a;">🎁 ${esc(ofTxt)}</td></tr></table>` : "";
  const wlTxt = en ? "You are on the waiting list: this is not a confirmed booking. The organisers will contact you if a place becomes available." : "Vous êtes inscrit en liste d'attente, ce n'est pas une réservation confirmée. L'organisation vous contactera si une place se libère.";
  const wlBox = wl ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px;"><tr><td style="background:#fff1c2;border:2px solid ${YEL};padding:12px 14px;${FONT}font-size:14px;font-weight:bold;color:#5a3d00;">⏳ ${esc(wlTxt)}</td></tr></table>` : "";
  const html = shellHTML(wl ? (en ? "Your waiting list request" : "Votre inscription en liste d'attente") : en ? "Your booking request" : "Votre demande de réservation",
    P(esc(hello)) + wlBox + ofBox + P(esc(intro)) + tableHTML(list) +
    (dispo ? P(esc(dispo), `margin-top:10px;font-size:12px;color:${MUTED};`) : "") +
    (wl || offert ? "" : `<h2 style="margin:18px 0 8px;${FONT}font-size:17px;color:${NAVY};">${payTitle}</h2>` + stepsHTML) +
    (mention ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;"><tr><td style="background:#fff4d1;padding:10px 12px;${FONT}font-size:13px;color:#6b4a00;">${esc(mention)}</td></tr></table>` : "") +
    P(esc(q), "margin-top:16px;") + P("Vacances Pétanque Loisirs", "font-weight:bold;"));
  const text = `${hello}\n\n${wl ? "⏳ " + wlTxt + "\n\n" : ""}${offert ? "🎁 " + ofTxt + "\n\n" : ""}${intro}\n\n${tableText(list)}\n\n${dispo ? dispo + "\n\n" : ""}${wl || offert ? "" : `${payTitle.toUpperCase()}\n${st.map((x, i) => `${i + 1}. ${x}`).join("\n")}\n\n`}${mention ? mention + "\n\n" : ""}${q}\n\nVacances Pétanque Loisirs\nwww.vacancespetanqueloisirs.com\n`;
  return { html, text };
}

/* ---------- E-mails au client depuis l'admin : modèles (Réglages › Modèles d'e-mails), modifiables avant l'envoi ---------- */
export const MODELES_DEFAUT = [
  { nom: "Place libérée (liste d'attente → réservation)", code: "place_liberee", recap: true,
    sujet_fr: "Bonne nouvelle : une place s'est libérée — {dossier}",
    texte_fr: "Bonjour {prenom},\n\nBonne nouvelle : une place s'est libérée pour le séjour « {sejour} ». Votre demande n° {dossier}, qui était en liste d'attente, est maintenant une réservation.\n\nPour la confirmer, merci de nous envoyer votre règlement de {total} par chèque à l'ordre de {ordre}, en inscrivant le numéro de dossier {dossier} au dos, à l'adresse suivante : {adresse_cheque}.\n\nÀ très bientôt !\nVacances Pétanque Loisirs",
    sujet_en: "Good news: a place has become available — {dossier}",
    texte_en: "Hello {prenom},\n\nGood news: a place has become available for « {sejour} ». Your request no. {dossier}, which was on the waiting list, is now a booking.\n\nTo confirm it, please send your payment of {total} by cheque payable to {ordre}, with the booking number {dossier} written on the back, to: {adresse_cheque}.\n\nSee you soon!\nVacances Pétanque Loisirs" },
  { nom: "Paiement reçu", code: "", recap: false,
    sujet_fr: "Paiement reçu — {dossier}",
    texte_fr: "Bonjour {prenom},\n\nNous avons bien reçu votre règlement pour le séjour « {sejour} » (dossier n° {dossier}). Votre réservation est confirmée.\n\nMerci et à très bientôt !\nVacances Pétanque Loisirs",
    sujet_en: "Payment received — {dossier}",
    texte_en: "Hello {prenom},\n\nWe have received your payment for « {sejour} » (booking no. {dossier}). Your booking is confirmed.\n\nThank you and see you soon!\nVacances Pétanque Loisirs" },
  { nom: "Rappel de paiement", code: "", recap: true,
    sujet_fr: "Rappel : règlement de votre séjour — {dossier}",
    texte_fr: "Bonjour {prenom},\n\nSauf erreur de notre part, nous n'avons pas encore reçu le règlement de votre séjour « {sejour} » (dossier n° {dossier}, {total}).\n\nMerci de nous envoyer votre chèque à l'ordre de {ordre}, avec le numéro de dossier au dos, à l'adresse suivante : {adresse_cheque}.\n\nSi vous l'avez déjà envoyé, merci de ne pas tenir compte de ce message.\nVacances Pétanque Loisirs",
    sujet_en: "Reminder: payment for your stay — {dossier}",
    texte_en: "Hello {prenom},\n\nUnless we are mistaken, we have not yet received the payment for « {sejour} » (booking no. {dossier}, {total}).\n\nPlease send your cheque payable to {ordre}, with the booking number on the back, to: {adresse_cheque}.\n\nIf you have already sent it, please disregard this message.\nVacances Pétanque Loisirs" },
  { nom: "Informations avant le départ", code: "", recap: true,
    sujet_fr: "Votre séjour approche — {sejour}",
    texte_fr: "Bonjour {prenom},\n\nVotre séjour « {sejour} » approche : arrivée le {arrivee}, départ le {depart}.\n\nVous trouverez toutes les informations pratiques sur notre site : www.vacancespetanqueloisirs.com/informations-pratiques\n\nÀ très bientôt !\nVacances Pétanque Loisirs",
    sujet_en: "Your stay is coming up — {sejour}",
    texte_en: "Hello {prenom},\n\nYour stay « {sejour} » is coming up: arrival on {arrivee}, departure on {depart}.\n\nYou will find all the practical information on our website: www.vacancespetanqueloisirs.com/informations-pratiques\n\nSee you soon!\nVacances Pétanque Loisirs" },
  { nom: "Message libre", code: "", recap: false,
    sujet_fr: "Votre réservation {dossier} — Vacances Pétanque Loisirs", texte_fr: "Bonjour {prenom},\n\n\n\nVacances Pétanque Loisirs",
    sujet_en: "Your booking {dossier} — Vacances Pétanque Loisirs", texte_en: "Hello {prenom},\n\n\n\nVacances Pétanque Loisirs" },
];
// Modèles : Réglages › « Modèles d'e-mails aux clients » (fichier modeles-mail.json)
const modelesMail = (m) => (m && Array.isArray(m.modeles) && m.modeles.length ? m.modeles : MODELES_DEFAUT);
function remplirModele(txt, r, s, cfg, en) {
  const p0 = JSON.parse(r.participants || "[]")[0] || {};
  const lg = en ? "en" : "fr";
  const v = { prenom: p0.prenom || "", nom: String(p0.nom || "").toUpperCase(), dossier: r.dossier, sejour: (en && s && s.titre_en) || r.sejour_titre, total: eur(du(r)),
    ordre: r.cheque_ordre || (cfg && cfg.cheque_ordre) || "VPL", adresse_cheque: (cfg && cfg.cheque_adresse) || "", arrivee: jour(r.arrivee, lg), depart: jour(r.depart, lg) };
  return String(txt || "").replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
}
function mailLibre(r, s, sujet, texte, recap) {
  const en = r.langue === "en";
  const corps = String(texte).split(/\n{2,}/).map((para) => P(esc(para).replace(/\n/g, "<br>"))).join("");
  const list = recap ? lignes({ d: r, s: s || {} }, en) : null;
  const titreR = en ? "Your booking summary" : "Récapitulatif de votre réservation";
  const html = shellHTML(sujet, corps + (list ? `<h2 style="margin:18px 0 8px;${FONT}font-size:17px;color:${NAVY};">${titreR}</h2>` + tableHTML(list) : ""));
  const text = `${texte}\n${list ? `\n${titreR.toUpperCase()}\n${tableText(list)}\n` : ""}\nwww.vacancespetanqueloisirs.com\n`;
  return { html, text };
}
const histoMails = (r) => { try { return JSON.parse(r.mails || "[]"); } catch { return []; } };
const heureParis = (iso) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)).replace(" ", " à ");

/* ---------- Session admin (cookie signé) ---------- */
const hex = (t) => [...new TextEncoder().encode(t)].map((b) => b.toString(16).padStart(2, "0")).join("");
async function hmac(key, data) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function makeSession(env, email) {
  const exp = Date.now() + 7 * 24 * 3600e3; // 7 jours
  const payload = `${hex(email)}.${exp}`;
  return `${payload}.${await hmac("vpl-session|" + env.ADMIN_PASSWORD, payload)}`;
}
export async function readSession(request, env) {
  const raw = ((request.headers.get("Cookie") || "").match(/vpl_admin=([^;]+)/) || [])[1];
  if (!raw || !env.ADMIN_PASSWORD) return null;
  const [em, exp, sig] = raw.split(".");
  if (!em || !exp || !sig || Number(exp) < Date.now()) return null;
  const good = await hmac("vpl-session|" + env.ADMIN_PASSWORD, `${em}.${exp}`);
  if (good.length !== sig.length) return null;
  let diff = 0; for (let i = 0; i < good.length; i++) diff |= good.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff) return null;
  let email = "";
  try { email = new TextDecoder().decode(new Uint8Array(em.match(/../g).map((h) => parseInt(h, 16)))); } catch { return null; }
  const allowed = String(env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase());
  return allowed.includes(email) ? email : null;
}

function page(title, body) {
  return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(title)} | VPL</title><link rel="icon" href="/assets/img/favicon.png"><style>
body{font-family:system-ui,Arial,sans-serif;margin:0;background:#f7f1e5;color:#1b2433}
header{background:#0b2a5b;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header img{width:40px}header b{flex:1;font-size:1.1rem}header a{color:#fff;font-weight:600;text-decoration:none;background:rgba(255,255,255,.12);padding:6px 12px;border-radius:999px}
main{padding:16px;max-width:1200px;margin:0 auto}main:has(.dwrap){max-width:1500px}
.dwrap{display:flex;gap:18px;align-items:flex-start}.dside{width:290px;flex:none;position:sticky;top:12px;background:#fff;border-radius:12px;padding:10px;box-shadow:0 2px 10px rgba(7,29,64,.08);max-height:calc(100vh - 24px);overflow:auto}
.dside h3{margin:4px 8px 8px;font-size:.8rem;text-transform:uppercase;color:#5b6575;letter-spacing:.04em}.dside h3.p{margin-top:14px}
.dside a{display:block;padding:8px 10px;border-radius:8px;margin-bottom:3px;color:#1b2433;text-decoration:none}.dside a b{display:block;font-size:.92rem}.dside a small{color:#5b6575}.dside a.on{background:#0b2a5b;color:#fff}.dside .pt{display:inline-block;min-width:18px;height:18px;padding:0 5px;margin-left:6px;border-radius:9px;background:#e03131;color:#fff;font:700 11px/18px system-ui,sans-serif;text-align:center;font-style:normal;vertical-align:1px;box-shadow:0 0 0 2px #fff}.dside a.on small{color:#c8d3ea}.dside a:hover:not(.on){background:#f3f5f9}
.dmain{flex:1;min-width:0}.dsel{display:none;width:100%;padding:11px;border-radius:10px;border:1.5px solid #0b2a5b;font-weight:600;margin-bottom:12px;background:#fff}
section.dossier{display:block}section.dossier[hidden]{display:none}.dhead{display:flex;gap:14px;align-items:flex-start;background:#fff;border-radius:12px;padding:12px;margin-bottom:12px;box-shadow:0 2px 10px rgba(7,29,64,.08)}
form.arch{float:right;margin:0 0 6px 10px}form.arch button{background:#0b2a5b;color:#fff}.ar-t{width:100%;background:#fff;border-radius:12px;overflow:hidden}.ar-t th{background:#0b2a5b;color:#fff;text-align:left;padding:8px;font-size:.85rem}.ar-t td{padding:8px;border-top:1px solid #eee;font-size:.88rem;vertical-align:top}
@media print{header,.noprint{display:none!important}body{background:#fff}main{padding:0}.card{box-shadow:none;border:1px solid #ddd}}
.dhead img{width:120px;height:80px;object-fit:cover;border-radius:8px;flex:none}.dhead h2{margin:0 0 4px;font-size:1.25rem;color:#0b2a5b}.dhead .dd{color:#5b6575;margin:0 0 6px}
.kpis{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.kpis div{background:#f7f1e5;border-radius:10px;padding:6px 12px;color:#5b6575;font-size:.85rem}.kpis b{display:block;font-size:1.15rem;color:#0b2a5b}
@media(max-width:800px){.dwrap{display:block}.dside{display:none}.dsel{display:block}.dhead img{width:80px;height:56px}}
.filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.filters a{padding:6px 12px;border-radius:999px;background:#fff;color:#0b2a5b;text-decoration:none;font-weight:600;border:1px solid #d9dee8}
.filters a.on{background:#0b2a5b;color:#fff}
.card{background:#fff;border-radius:12px;box-shadow:0 2px 10px rgba(7,29,64,.08);padding:14px 16px;margin-bottom:12px}
.top{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline}.top b{color:#0b2a5b;font-size:1.05rem}
.muted{color:#5b6575;font-size:.9rem}.tag{display:inline-block;padding:2px 10px;border-radius:999px;font-size:.82rem;font-weight:700}
.nouvelle{background:#fff1c2;color:#7a5200}.contactee{background:#dbe8ff;color:#123d8a}.payee{background:#d5f3dc;color:#11612a}.offerte{background:#efe3fb;color:#5b2a8a}.remise{background:#fde7d4;color:#8a4210}.annulee{background:#eee;color:#555}
details{margin-top:8px}summary{cursor:pointer;color:#1a4f9c;font-weight:600}
table{border-collapse:collapse;margin-top:6px}td{padding:4px 10px 4px 0;vertical-align:top}
form.inline{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}
select,input,textarea,button{font:inherit;padding:8px 10px;border-radius:8px;border:1px solid #ccd}
button{background:#f6c431;border:0;font-weight:700;cursor:pointer;color:#071d40}button.del{background:#fde2e1;color:#a50e0e}
.login{max-width:360px;margin:60px auto}.login input{width:100%;box-sizing:border-box;margin:4px 0 12px}.err{background:#fde2e1;color:#a50e0e;padding:8px;border-radius:8px}
.warn{color:#a50e0e;font-weight:600}
details.dossier{background:#fff;border-radius:12px;box-shadow:0 2px 10px rgba(7,29,64,.08);margin-bottom:10px;margin-top:0}
details.dossier>summary{list-style:none;display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:14px 16px;cursor:pointer;color:#1b2433;font-weight:400}
details.dossier>summary::-webkit-details-marker{display:none}
details.dossier>summary .ico::before{content:"📁";font-size:1.5rem}details.dossier[open]>summary .ico::before{content:"📂"}
details.dossier>summary .t{flex:1;min-width:200px;display:flex;flex-direction:column}details.dossier>summary .t b{color:#0b2a5b;font-size:1.05rem}details.dossier>summary small{color:#5b6575}
details.dossier>summary .cnt{color:#5b6575;font-size:.92rem}
details.dossier[open]>summary{border-bottom:1px solid #ece6d8}
details.dossier>.inside{padding:12px;background:#fbf8f1;border-radius:0 0 12px 12px}
details.passes>.inside details.dossier{box-shadow:none;border:1px solid #e6dfcf}
.fbar{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.fbar button,.fbar a{padding:6px 12px;border-radius:999px;border:2px solid transparent;font-weight:600;font-size:.9rem;background:#fff;color:#0b2a5b;text-decoration:none;cursor:pointer}
.fbar .f-nouvelle{background:#fff1c2;color:#7a5200}.fbar .f-contactee{background:#dbe8ff;color:#123d8a}.fbar .f-payee{background:#d5f3dc;color:#11612a}.fbar .f-offerte{background:#efe3fb;color:#5b2a8a}.fbar .f-annulee{background:#eee;color:#555}
.fbar button.on{border-color:#0b2a5b}.fbar a{border:1px solid #d9dee8}
.tag.attente{background:#ffe2b8;color:#7a3d00}.tag.complet{background:#fdd;color:#a50e0e}.tag.ch-pay{background:#e7f0ff;color:#123d8a}.tag.ch-pay.plein{background:#fdd;color:#a50e0e}
button.btn-conf{padding:8px 12px;border-radius:8px;background:#d5f3dc;color:#11612a;font-weight:700;border:0;cursor:pointer}
.card.dem{border-left:6px solid #ccc}.st-nouvelle{border-left-color:#f6c431!important}.st-contactee{border-left-color:#3b7be0!important}.st-payee{border-left-color:#2e9e4f!important}.st-offerte{border-left-color:#8e4fd0!important}.st-annulee{border-left-color:#bbb!important;opacity:.85}
.tag.saisie{background:#ede4ff;color:#4b2a8a}.fbar a.f-add{background:#0b2a5b;color:#fff;border-color:#0b2a5b}
a.btn-mod{padding:8px 12px;border-radius:8px;background:#dbe8ff;color:#123d8a;font-weight:700;text-decoration:none}
.pw{position:relative;display:block}.pw input{padding-right:46px!important}.pw button{position:absolute;right:4px;top:50%;transform:translateY(-50%);margin:0!important;width:auto!important;background:none!important;border:0;padding:6px 8px!important;font-size:20px!important;line-height:1;cursor:pointer;color:#0b2a5b}
</style></head><body><header><img src="/assets/img/logo.png" alt=""><b>${esc(title)}</b><a href="/admin/demandes">Demandes</a><a href="/admin/demandes/stats">Statistiques</a><a href="/admin/demandes/archives">📦 Archives</a><a href="/admin/">Gérer les séjours</a><a href="/">Voir le site</a></header><div id="vpl-brouillons" style="background:#f6c431;color:#071d40;font-weight:600;padding:8px 16px;display:none;gap:8px 12px;flex-wrap:wrap;align-items:center"></div><main>${body}</main>
<script>fetch("/api/brouillons",{credentials:"same-origin"}).then(function(r){return r.ok?r.json():{}}).then(function(j){var b=j.brouillons||[];if(!b.length)return;var e=document.getElementById("vpl-brouillons");
e.innerHTML="<span>📝 "+(b.length>1?b.length+" brouillons non publiés":"1 brouillon non publié")+" :</span>"+b.map(function(x){var p=x.fichier.split("/");var a=document.createElement("a");a.href="/admin/#/collections/"+p[0]+"/entries/"+p[1];a.textContent=x.nom;a.style.cssText="background:#fff;color:#071d40;border-radius:999px;padding:4px 11px;text-decoration:none;font-weight:700";return a.outerHTML}).join("");e.style.display="flex"}).catch(function(){})</script></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

const SUITE = (n) => (n === "/admin/" || /^\/admin\/demandes(\/stats)?$/.test(n || "") ? n : "/admin/demandes");
export const COOKIE_ADMIN = (v, age) => `vpl_admin=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
function loginForm(error, next) {
  return page("Espace admin", `<form class="card login" method="post" action="/admin/demandes/login">
<h2 style="margin-top:0;color:#0b2a5b">Connexion à l'espace admin</h2><input type="hidden" name="next" value="${esc(SUITE(next))}">${error ? `<p class="err">${esc(error)}</p>` : ""}
<label>E-mail<input name="email" type="email" autocomplete="username" required></label>
<label>Mot de passe<span class="pw"><input name="password" type="password" autocomplete="current-password" required><button type="button" aria-label="Afficher le mot de passe" title="Afficher / masquer">👁</button></span></label>
<button type="submit" style="width:100%">Se connecter</button></form><script>document.querySelectorAll(".pw button").forEach(function(b){b.onclick=function(){var i=b.previousElementSibling,show=i.type==="password";i.type=show?"text":"password";b.textContent=show?"🙈":"👁";b.setAttribute("aria-label",show?"Masquer le mot de passe":"Afficher le mot de passe");i.focus();};});</script>`);
}

async function brevoBandeau(env, url) {
  let cfg = {};
  try { cfg = (await (await env.ASSETS.fetch(new Request(url.origin + "/data/reglages.json"))).json()) || {}; } catch { /* rien */ }
  if (!env.BREVO_API_KEY || cfg.envoi_brevo !== true) return `<div class="card muted">✉️ Envoi des e-mails par Brevo : désactivé dans Réglages (les demandes sont enregistrées ici, sans e-mail).${env.BREVO_API_KEY ? " La clé Brevo est en place." : ""}</div>`;
  const exp = cfg.brevo_expiration || "";
  const ping = await etat(env, "brevo_ping");
  const jours = exp ? Math.ceil((new Date(exp + "T12:00:00Z") - Date.now()) / 864e5) : null;
  const alerte = (jours != null && jours <= 30) || (ping && !ping.ok);
  const lignes = [
    exp ? `Clé Brevo valable jusqu'au <b>${fr(exp)}</b> (${jours > 0 ? `dans ${jours} jours` : "<b>expirée</b>"}). Avant cette date, créez une nouvelle clé dans Brevo et remplacez le secret BREVO_API_KEY dans Cloudflare.` : "Date d'expiration de la clé Brevo non renseignée (Admin › Réglages).",
    ping ? `Dernier contrôle automatique : ${fr(ping.date.slice(0, 10))} — ${ping.ok ? "✅ clé active" : `❌ clé refusée (code ${ping.status}) : vérifiez-la dans Brevo`}.` : "Contrôle automatique chaque lundi (garde la clé active).",
  ];
  return `<div class="card${alerte ? " warn" : ""}">✉️ ${lignes.join("<br>")}
<form method="post" action="/admin/demandes/brevo" style="display:inline"><button type="submit" style="margin-top:8px">Tester la clé maintenant</button></form></div>`;
}

/* ---------- /admin/demandes ---------- */
export async function adminDemandes(request, env, url, checkPassword) {
  const path = url.pathname.replace(/\/+$/, "");
  if (path === "/admin/demandes/login" && request.method === "POST") {
    const f = await request.formData();
    const email = String(f.get("email") || "").trim().toLowerCase();
    if (!(await checkPassword(email, String(f.get("password") || "")))) {
      await new Promise((r) => setTimeout(r, 1500));
      return loginForm("E-mail ou mot de passe incorrect.", f.get("next"));
    }
    const r = new Response(null, { status: 303, headers: { Location: SUITE(String(f.get("next") || "")), "Set-Cookie": COOKIE_ADMIN(await makeSession(env, email), 604800) } });
    r.headers.append("Set-Cookie", "vpl_moi=1; Path=/; Secure; SameSite=Lax; Max-Age=31536000");
    return r;
  }
  if (path === "/admin/demandes/logout") {
    const r = new Response(`<!doctype html><meta charset="utf-8"><title>Déconnexion</title><p>Déconnexion…</p><script>try{localStorage.removeItem("decap-cms-user")}catch(e){}location.replace("/admin/demandes")</script>`,
      { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    r.headers.append("Set-Cookie", COOKIE_ADMIN("", 0));
    r.headers.append("Set-Cookie", "vpl_admin=; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0");
    return r;
  }
  const user = await readSession(request, env);
  if (!user) return loginForm("", url.searchParams.get("next") || (path === "/admin/demandes/stats" ? path : ""));
  if (path === "/admin/demandes/stats" && !env.DB) return page("Statistiques du site", `<p class="card warn">La base de données n'est pas branchée.</p>`);
  if (!env.DB) return page("Demandes de réservation", `<p class="card warn">La base de données n'est pas encore branchée.</p>`);
  await ensureSchema(env);

  // Bulletin imprimable d'une réservation (bouton « Imprimer » de chaque carte)
  if (path === "/admin/demandes/imprimer") {
    const r = await env.DB.prepare("SELECT * FROM demandes WHERE id = ?").bind(parseInt(url.searchParams.get("id"), 10) || 0).first();
    if (!r) return page("Bulletin", `<p class="card warn">Demande introuvable.</p>`);
    const { sejours, cfg } = await loadData(env, url.origin).catch(() => ({ sejours: [], cfg: {} }));
    const s = sejours.find((x) => x.id === r.sejour_id) || {};
    const list = lignes({ d: r, s }, false);
    const adr = (cfg && cfg.cheque_adresse) || "";
    const etapes = ["Imprimez ce bulletin.", `Joignez un chèque à l'ordre de <b>${esc(r.cheque_ordre)}</b>.`, `Inscrivez le numéro de dossier <b>${esc(r.dossier)}</b> au dos du chèque.`, adr ? `Envoyez-le à : <b>${esc(adr)}</b>.` : ""].filter(Boolean);
    const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(r.dossier)}</title>
<style>body{font-family:Arial,sans-serif;color:#111;max-width:760px;margin:0 auto;padding:24px}h1{color:#0b2a5b;margin:0}h2{margin:4px 0 18px;font-size:1.2rem}img.logo{width:90px;float:right}
.statut{color:#555;font-size:.9rem;margin-bottom:14px}.bar{margin:0 0 18px}.bar button{padding:10px 16px;font-size:1rem;border-radius:8px;border:0;background:#f6c431;font-weight:700;cursor:pointer}
@media print{.bar{display:none}body{padding:0}}</style></head><body>
<div class="bar"><button onclick="window.print()">🖨 Imprimer</button> <a href="/admin/demandes">← Retour aux demandes</a></div>
<img class="logo" src="/assets/img/logo.png" alt=""><h1>Vacances Pétanque Loisirs</h1><h2>Bulletin de réservation</h2>
<p class="statut">Statut : ${esc((STATUTS.find(([k]) => k === r.statut) || ["", r.statut])[1])} · ${r.origine && r.origine !== "Site internet" ? "saisie admin (" + esc(r.origine) + ")" : "reçue"} le ${fr(r.cree_le.slice(0, 10))}</p>
${tableHTML(list)}
${r.statut === "offerte" ? "<h3>🎁 Séjour offert : rien à payer</h3>" : `<h3>Payer par chèque</h3><ol>${etapes.map((x) => `<li>${x}</li>`).join("")}</ol>`}
<p style="margin-top:40px">Signature :</p>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}</script></body></html>`;
    return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  }

  // Écrire au client : modèle au choix, sujet et texte modifiables, récapitulatif joint ou non
  if (path === "/admin/demandes/mail") {
    const post = request.method === "POST";
    const f = post ? await request.formData() : null;
    const id = parseInt(post ? f.get("id") : url.searchParams.get("id"), 10) || 0;
    const r = await env.DB.prepare("SELECT * FROM demandes WHERE id = ?").bind(id).first();
    if (!r) return page("Écrire au client", `<p class="card warn">Demande introuvable. <a href="/admin/demandes">Retour aux demandes</a></p>`);
    if (r.archive) return page("Écrire au client", `<p class="card warn">Ce séjour est archivé : on ne peut plus écrire depuis ce dossier. <a href="/admin/demandes/archives?id=${r.archive}">Voir l'archive</a></p>`);
    const { sejours, cfg } = await loadData(env, url.origin).catch(() => ({ sejours: [], cfg: {} }));
    const s = sejours.find((x) => x.id === r.sejour_id) || {};
    const retour = "/admin/demandes#s-" + encodeURIComponent(r.sejour_id);
    const nomClient = (() => { const p0 = JSON.parse(r.participants || "[]")[0] || {}; return `${p0.prenom || ""} ${String(p0.nom || "").toUpperCase()}`.trim(); })();
    if (post) {
      const sujet = clean(f.get("sujet"), 200), texte = cleanText(f.get("texte"), 8000), modele = clean(f.get("modele_nom"), 80) || "Message", recap = f.get("recap") === "1";
      // Destinataires : choisis dans la liste (e-mails du dossier) ou saisis à la main
      const dest = [...new Set(f.getAll("dest").map((x) => clean(x, 120).toLowerCase()).filter(Boolean))].slice(0, 10);
      const mauvais = dest.filter((x) => !EMAIL_RE.test(x));
      if (!dest.length || mauvais.length) return page("Écrire au client", `<p class="card warn">${dest.length ? "Adresse e-mail incorrecte : " + esc(mauvais.join(", ")) : "Aucun destinataire."} <a href="javascript:history.back()">Revenir au message</a></p>`);
      if (!sujet || !texte) return page("Écrire au client", `<p class="card warn">Le sujet et le texte sont obligatoires. <a href="javascript:history.back()">Revenir au message</a></p>`);
      if (cfg.envoi_brevo !== true) return page("Écrire au client", `<p class="card warn">L'envoi des e-mails est désactivé (Réglages › « Envoyer les e-mails avec Brevo »). <a href="javascript:history.back()">Revenir au message</a></p>`);
      const contact = cfg.email_contact || "contact@vacancespetanqueloisirs.com";
      const ok = await sendMail(env, { to: dest, replyTo: contact, copie: contact, subject: sujet, ...mailLibre(r, s, sujet, texte, recap) });
      if (!ok) return page("Écrire au client", `<p class="card warn">L'e-mail n'a pas pu être envoyé (Brevo). Réessayez dans un instant. <a href="javascript:history.back()">Revenir au message</a></p>`);
      const h = histoMails(r); h.push({ date: new Date().toISOString(), modele, sujet, a: dest });
      await env.DB.prepare("UPDATE demandes SET mails = ? WHERE id = ?").bind(JSON.stringify(h.slice(-50)), id).run();
      return page("Écrire au client", `<div class="card"><p style="font-size:1.1rem;margin-top:0">✅ E-mail « ${esc(sujet)} » envoyé à <b>${esc(dest.join(", "))}</b>.</p><p><a class="btn-mod" href="${retour}">← Retour aux demandes</a></p></div>`);
    }
    const M = modelesMail(await env.ASSETS.fetch(new Request(url.origin + "/data/modeles-mail.json")).then((x) => (x.ok ? x.json() : null)).catch(() => null));
    const choisi = Math.max(0, M.findIndex((m) => m.code && m.code === url.searchParams.get("modele")));
    const data = M.map((m) => ({ nom: m.nom || "Modèle", recap: !!m.recap,
      fr: [remplirModele(m.sujet_fr, r, s, cfg, false), remplirModele(m.texte_fr, r, s, cfg, false)],
      en: [remplirModele(m.sujet_en || m.sujet_fr, r, s, cfg, true), remplirModele(m.texte_en || m.texte_fr, r, s, cfg, true)] }));
    const apres = url.searchParams.get("apres") === "confirmer";
    // E-mails connus du dossier : contact, puis chaque voyageur
    const adrs = [];
    const ajoute = (e, qui) => { e = String(e || "").trim().toLowerCase(); if (EMAIL_RE.test(e) && !adrs.some((x) => x[0] === e)) adrs.push([e, qui]); };
    ajoute(r.email, "contact");
    JSON.parse(r.participants || "[]").forEach((p, i) => ajoute(p.email, `${p.prenom || ""} ${String(p.nom || "").toUpperCase()}`.trim() || `voyageur ${i + 1}`));
    const h = histoMails(r);
    return page("Écrire au client", `${apres ? `<div class="card" style="background:#d5f3dc"><b>✅ La demande ${esc(r.dossier)} est passée en réservation.</b> Voulez-vous prévenir le client ? Relisez le message ci-dessous, modifiez-le si besoin, puis envoyez-le. Sinon, cliquez sur « Ne pas envoyer ».</div>` : ""}
<form class="card mailf" method="post" action="/admin/demandes/mail"><input type="hidden" name="id" value="${r.id}"><input type="hidden" name="modele_nom" id="m-nom">
<p style="margin-top:0">Dossier ${esc(r.dossier)} · ${esc(nomClient)} · ${esc(r.sejour_titre)}</p>
<label>Destinataires</label><div id="m-dest"></div><button type="button" id="m-add" class="btn-mod" style="border:0;margin:0 0 14px">➕ Ajouter un destinataire</button>
${h.length ? `<p class="muted">Déjà envoyés : ${h.map((x) => `${esc(x.modele)} (${esc(heureParis(x.date))})`).join(" · ")}</p>` : ""}
<div class="mrow"><label>Modèle<br><select id="m-mod">${data.map((m, i) => `<option value="${i}"${i === choisi ? " selected" : ""}>${esc(m.nom)}</option>`).join("")}</select></label>
<label>Langue<br><select id="m-lang"><option value="fr"${r.langue === "en" ? "" : " selected"}>Français</option><option value="en"${r.langue === "en" ? " selected" : ""}>Anglais</option></select></label></div>
<label>Sujet<br><input name="sujet" id="m-sujet" required></label>
<label>Message<br><textarea name="texte" id="m-texte" rows="14" required></textarea></label>
<label class="chk"><input type="checkbox" name="recap" value="1" id="m-recap"> Joindre le récapitulatif de la réservation (voyageurs, chambres, total)</label>
<p class="muted">L'e-mail part de contact@vacancespetanqueloisirs.com ; si le client répond, sa réponse arrive sur ${esc(cfg.email_contact || "contact@vacancespetanqueloisirs.com")}.</p>
<div class="mrow"><button type="submit" class="btn-conf" onclick="var a=[].map.call(document.querySelectorAll('.dest input[type=hidden]'),function(x){return x.value}).filter(Boolean);return a.length?confirm('Envoyer cet e-mail à : '+a.join(', ')+' ?'):(alert('Ajoutez au moins un destinataire.'),false)">✉️ Envoyer l'e-mail</button><a class="btn-mod" href="${retour}">${apres ? "Ne pas envoyer" : "Annuler"}</a></div></form>
<style>.mailf label{display:block;margin:0 0 12px;font-weight:600}.mailf input:not([type=checkbox]),.mailf textarea{width:100%;box-sizing:border-box;font-weight:400}.mailf .chk{font-weight:400}.mrow{display:flex;gap:12px;flex-wrap:wrap;align-items:center}.mrow label{flex:0 1 auto}</style>
<script>(function(){var D=${JSON.stringify(data).replace(/</g, "\\u003c")},$=function(i){return document.getElementById(i)},modif=false;
var A=${JSON.stringify(adrs).replace(/</g, "\\u003c")};
// Une ligne par destinataire : liste des e-mails du dossier, ou « Autre adresse… » à saisir
function ligne(v){var d=document.createElement("div");d.className="mrow dest";var autre=v==="~new"||(v&&!A.some(function(a){return a[0]===v;}));
d.innerHTML='<select></select><input type="email" placeholder="adresse@exemple.fr" style="flex:1;min-width:200px"><button type="button" title="Retirer" style="border:0;background:none;cursor:pointer;font-size:1.1rem">✕</button><input type="hidden" name="dest">';
var se=d.querySelector("select"),inp=d.querySelector("input[type=email]"),h=d.querySelector("input[type=hidden]");
se.innerHTML=A.map(function(a){return '<option value="'+a[0].replace(/"/g,"&quot;")+'">'+(a[0]+" ("+a[1]+")").replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</option>";}).join("")+'<option value="~">✏️ Autre adresse…</option>';
function maj(){var o=se.value==="~";inp.hidden=!o;h.value=o?inp.value.trim():se.value;}
se.value=autre||!A.length?"~":(v||A[0][0]);if(autre&&v!=="~new")inp.value=v;se.onchange=function(){maj();if(se.value==="~")inp.focus();};inp.oninput=maj;
d.querySelector("button").onclick=function(){if(document.querySelectorAll(".dest").length>1)d.remove();};maj();$("m-dest").appendChild(d);}
ligne(${JSON.stringify(r.email || "")});$("m-add").onclick=function(){var pris=[].map.call(document.querySelectorAll(".dest input[type=hidden]"),function(x){return x.value;});var libre=A.filter(function(a){return pris.indexOf(a[0])<0;})[0];ligne(libre?libre[0]:"~new");};
function fill(){var m=D[+$("m-mod").value],l=$("m-lang").value;$("m-sujet").value=m[l][0];$("m-texte").value=m[l][1];$("m-recap").checked=m.recap;$("m-nom").value=m.nom;modif=false;}
function chg(e){if(modif&&!confirm("Remplacer le texte que vous avez modifié par le modèle ?")){return;}fill();}
$("m-sujet").oninput=$("m-texte").oninput=function(){modif=true;};$("m-mod").onchange=chg;$("m-lang").onchange=chg;fill();})();</script>`);
  }

  if (path === "/admin/demandes/maj" && request.method === "POST") {
    const f = await request.formData();
    const id = parseInt(f.get("id"), 10);
    const ligne = await env.DB.prepare("SELECT sejour_id, archive FROM demandes WHERE id = ?").bind(id).first();
    if (ligne && ligne.archive) return page("Séjour archivé", `<p class="card warn">Ce séjour est archivé : ses demandes ne peuvent plus être modifiées ni supprimées. <a href="/admin/demandes/archives?id=${ligne.archive}">Voir l'archive</a></p>`);
    if (f.get("action") === "supprimer") await env.DB.prepare("DELETE FROM demandes WHERE id = ?").bind(id).run();
    else if (f.get("action") === "confirmer") {
      await env.DB.prepare("UPDATE demandes SET attente = 0 WHERE id = ?").bind(id).run();
      // Propose tout de suite de prévenir le client (« Place libérée »), avec la possibilité de ne pas envoyer
      const c = await env.DB.prepare("SELECT email FROM demandes WHERE id = ?").bind(id).first();
      if (c && EMAIL_RE.test(c.email || "")) return new Response(null, { status: 303, headers: { Location: `/admin/demandes/mail?id=${id}&modele=place_liberee&apres=confirmer` } });
    }
    else {
      const st = String(f.get("statut"));
      if (STATUTS.some(([k]) => k === st)) await env.DB.prepare("UPDATE demandes SET statut = ?, note = ? WHERE id = ?").bind(st, cleanText(f.get("note"), 1000), id).run();
    }
    return new Response(null, { status: 303, headers: { Location: "/admin/demandes" + (ligne ? "#s-" + encodeURIComponent(ligne.sejour_id) : "") } });
  }

  if (path === "/admin/demandes/stats/zero" && request.method === "POST") {
    await remettreAZero(env);
    return new Response(null, { status: 303, headers: { Location: "/admin/demandes/stats" } });
  }
  if (path === "/admin/demandes/stats") {
    const { sejours } = await loadData(env, url.origin).catch(() => ({ sejours: [] }));
    return page("Statistiques du site", await statsHTML(env, url, sejours));
  }

  // Formulaire du site, en mode admin : ajouter une réservation (?sejour=…) ou en modifier une (?id=…)
  if (path === "/admin/demandes/saisie") {
    const id = parseInt(url.searchParams.get("id") || "", 10);
    let sejour = url.searchParams.get("sejour") || "", edit = null;
    if (id) {
      const r = await env.DB.prepare("SELECT * FROM demandes WHERE id = ?").bind(id).first();
      if (!r) return page("Réservation introuvable", `<p class="card warn">Cette demande n'existe plus.</p>`);
      if (r.archive) return page("Séjour archivé", `<p class="card warn">Ce séjour est archivé : cette réservation ne peut plus être modifiée. <a href="/admin/demandes/archives?id=${r.archive}">Voir l'archive</a></p>`);
      const det = JSON.parse(r.detail || "null") || {};
      sejour = r.sejour_id;
      edit = { id: r.id, dossier: r.dossier, arrivee: r.arrivee, depart: r.depart, voyageurs: JSON.parse(r.participants || "[]"), chambres: det.chambres || [], equipes: det.equipes || [], remise: det.remise || null,
        email: r.email, message: r.message, statut: r.statut, origine: r.origine || null, note: r.note || "" };
    }
    const { sejours } = await loadData(env, url.origin).catch(() => ({ sejours: [] }));
    const sj = sejours.find((x) => x.id === sejour);
    if (!sj) return page("Ajouter une réservation", `<p class="card warn">Séjour introuvable. <a href="/admin/demandes">Retour aux demandes</a></p>`);
    const titre = edit ? `Modifier la réservation ${edit.dossier}` : "Ajouter une réservation";
    const data = JSON.stringify({ sejour, edit }).replace(/</g, "\\u003c");
    return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(titre)} | VPL</title><link rel="icon" href="/assets/img/favicon.png"><link rel="stylesheet" href="/assets/css/style.css?v=34">
<style>.adm-top{background:#0b2a5b;color:#fff;padding:10px 16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-family:system-ui,Arial,sans-serif}.adm-top img{width:40px}.adm-top b{flex:1;font-size:1.1rem}.adm-top a{color:#fff;font-weight:600;text-decoration:none;background:rgba(255,255,255,.12);padding:6px 12px;border-radius:999px}</style></head>
<body><div class="adm-top"><img src="/assets/img/logo.png" alt=""><b>${esc(titre)}</b><a href="/admin/demandes#s-${esc(encodeURIComponent(sejour))}">← Retour aux demandes</a></div>
<main class="block"><div class="container"><p class="muted" style="margin:0 0 12px">Séjour : <b>${esc(sj.titre_fr)}</b>. Pour une réservation prise par téléphone ou sur papier, seuls le nom et le prénom des voyageurs sont obligatoires.</p>
<div id="form-box"></div></div></main>
<script>window.VPL_ADMIN=${data};</script><script src="/assets/js/app.js?v=58"></script></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  }

  /* ---------- Archives des séjours passés ---------- */
  if (path === "/admin/demandes/archiver" && request.method === "POST") {
    const f = await request.formData();
    const sid = clean(f.get("sejour"), 120);
    if (!sid) return new Response(null, { status: 303, headers: { Location: "/admin/demandes" } });
    let a = await env.DB.prepare("SELECT * FROM archives WHERE sejour_id = ?").bind(sid).first();
    if (!a) {
      const { results: rows } = await env.DB.prepare("SELECT * FROM demandes WHERE sejour_id = ? ORDER BY cree_le").bind(sid).all();
      // Fiche du séjour : version du dépôt (la plus récente), sinon celle du site
      let fiche = null;
      try { const fgh = await ghSejours(env); fiche = (JSON.parse(b64dec(fgh.content)).sejours || []).find((x) => x.id === sid) || null; } catch { /* GitHub indisponible */ }
      if (!fiche) { const { sejours } = await loadData(env, url.origin).catch(() => ({ sejours: [] })); fiche = sejours.find((x) => x.id === sid) || null; if (fiche) { delete fiche.pleins; delete fiche.complet_auto; } }
      const fin = (fiche && fiche.date_fin) || rows.reduce((m, r) => (r.depart > m ? r.depart : m), "");
      if (!fin || fin >= auj()) return page("Archiver", `<p class="card warn">Seul un séjour terminé peut être archivé. <a href="/admin/demandes">Retour aux demandes</a></p>`);
      const debut = (fiche && fiche.date_debut) || rows.reduce((m, r) => (!m || r.arrivee < m ? r.arrivee : m), "");
      const titre = (fiche && fiche.titre_fr) || (rows[0] && rows[0].sejour_titre) || sid;
      const total = rows.filter((r) => !r.attente && r.statut !== "annulee").reduce((t, r) => t + du(r), 0);
      await env.DB.prepare("INSERT INTO archives (sejour_id, titre, debut, fin, archive_le, par, fiche, demandes, nb, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(sid, titre, debut, fin, new Date().toISOString(), user, JSON.stringify(fiche), JSON.stringify(rows), rows.length, total).run();
      a = await env.DB.prepare("SELECT * FROM archives WHERE sejour_id = ?").bind(sid).first();
      await env.DB.prepare("UPDATE demandes SET archive = ? WHERE sejour_id = ?").bind(a.id, sid).run();
    }
    // Retrait du séjour de l'éditeur et du site (le site le masque déjà grâce à l'archive, même avant la mise à jour)
    let ok = true;
    try { await retirerSejour(env, sid, a.titre); await env.DB.prepare("UPDATE archives SET retire_ok = 1 WHERE id = ?").bind(a.id).run(); } catch { ok = false; }
    return new Response(null, { status: 303, headers: { Location: `/admin/demandes/archives?id=${a.id}&ok=${ok ? 1 : 0}` } });
  }

  if (path === "/admin/demandes/archives/effacer" && request.method === "POST") {
    const f = await request.formData();
    const a = await env.DB.prepare("SELECT * FROM archives WHERE id = ?").bind(parseInt(f.get("id"), 10) || 0).first();
    if (a && !a.purge_le) {
      const { results: rows } = await env.DB.prepare("SELECT * FROM demandes WHERE archive = ?").bind(a.id).all();
      for (const r of rows) { const x = anonymiser(r); await env.DB.prepare("UPDATE demandes SET participants = ?, email = '', telephone = '', club = '', message = '', ip_hash = '', detail = ?, mails = ? WHERE id = ?").bind(x.participants, x.detail, x.mails, r.id).run(); }
      const fig = JSON.parse(a.demandes || "[]").map(anonymiser);
      await env.DB.prepare("UPDATE archives SET demandes = ?, purge_le = ? WHERE id = ?").bind(JSON.stringify(fig), new Date().toISOString(), a.id).run();
    }
    return new Response(null, { status: 303, headers: { Location: `/admin/demandes/archives?id=${a ? a.id : ""}` } });
  }

  // Fiches des séjours archivés (sans données clients) : modèles pour créer un nouveau séjour dans l'éditeur
  if (path === "/admin/demandes/archives.json") {
    const { results } = await env.DB.prepare("SELECT titre, debut, fin, fiche FROM archives ORDER BY fin DESC").all();
    return json({ archives: results.filter((a) => a.fiche && a.fiche !== "null").map((a) => ({ titre: a.titre, debut: a.debut, fin: a.fin, fiche: JSON.parse(a.fiche) })) });
  }

  if (path === "/admin/demandes/archives") {
    const id = parseInt(url.searchParams.get("id") || "", 10);
    const { results: arch } = await env.DB.prepare("SELECT id, sejour_id, titre, debut, fin, archive_le, par, nb, total, purge_le, retire_ok FROM archives ORDER BY fin DESC").all();
    const rappel = (a) => aEffacer(a) ? `<span class="tag nouvelle">⏰ Données personnelles à effacer (plus de 10 ans)</span>` : a.purge_le ? `<span class="tag annulee">Données personnelles effacées le ${fr(a.purge_le.slice(0, 10))}</span>` : `<span class="muted">Données personnelles conservées jusqu'au ${fr(echeance(a.fin))}</span>`;
    if (!id) {
      const dus = arch.filter(aEffacer);
      const liste = arch.map((a) => `<a class="card" style="display:block;text-decoration:none;color:inherit" href="/admin/demandes/archives?id=${a.id}"><div class="top"><b>📦 ${esc(a.titre)}</b><span class="muted">📅 ${fr(a.debut)} → ${fr(a.fin)}</span><span>${a.nb} demande${a.nb > 1 ? "s" : ""} · ${eur(a.total)}</span></div>
<p class="muted" style="margin:6px 0 0">Archivé le ${fr(a.archive_le.slice(0, 10))}${a.par ? " par " + esc(a.par) : ""} · ${rappel(a)}</p></a>`).join("");
      return page("📦 Archives des séjours", (dus.length ? `<div class="card" style="background:#fff1c2;color:#7a5200;font-weight:600">⏰ ${dus.length} archive${dus.length > 1 ? "s ont" : " a"} plus de 10 ans : ouvrez-la et cliquez sur « Effacer les données personnelles ».</div>` : "") +
        `<p class="muted">Les séjours archivés ne sont plus sur le site ni dans l'éditeur. Leurs demandes sont figées (lecture seule). Les données personnelles des clients sont gardées 10 ans après la fin du séjour.</p>` +
        (liste || `<p class="card muted">Aucun séjour archivé pour le moment. Pour archiver un séjour terminé, ouvrez-le dans la page Demandes et cliquez sur « 📦 Archiver ce séjour ».</p>`));
    }
    const a = await env.DB.prepare("SELECT * FROM archives WHERE id = ?").bind(id).first();
    if (!a) return page("Archive", `<p class="card warn">Archive introuvable. <a href="/admin/demandes/archives">Toutes les archives</a></p>`);
    const fiche = JSON.parse(a.fiche || "null") || {};
    const rows = JSON.parse(a.demandes || "[]");
    const lib = (k) => (STATUTS.find(([x]) => x === k) || ["", k])[1];
    const okp = url.searchParams.get("ok");
    const msg = okp === "1" ? `<div class="card noprint" style="background:#d5f3dc;color:#11612a;font-weight:600">✔ Séjour archivé. Il a été retiré de l'éditeur ; le site sera à jour d'ici 2 à 3 minutes (il ne prend déjà plus de réservation).</div>`
      : okp === "0" || !a.retire_ok ? `<div class="card noprint warn">⚠️ Le séjour est archivé, mais il n'a pas pu être retiré de l'éditeur des séjours (GitHub ne répond pas). Il est déjà masqué sur le site. <form method="post" action="/admin/demandes/archiver" style="display:inline"><input type="hidden" name="sejour" value="${esc(a.sejour_id)}"><button type="submit">Réessayer</button></form></div>` : "";
    const formules = (fiche.formules || []).map((x) => `<tr><td>${esc(x.libelle_fr || x.chambre || "")}</td><td>${esc(x.chambre || "")}</td><td>${esc(x.nuits || "")} nuits</td><td>${eur(x.prix)}</td><td>${x.prix_nuit_sup ? eur(x.prix_nuit_sup) : "—"}</td></tr>`).join("");
    const lignesA = rows.map((r) => {
      const R = resume(r);
      const mails = JSON.parse(r.mails || "[]");
      return `<tr><td><b>${esc(r.dossier)}</b><br><span class="muted">reçue le ${fr(String(r.cree_le).slice(0, 10))}${r.origine && r.origine !== "Site internet" ? "<br>saisie admin · " + esc(r.origine) : ""}</span></td>
<td><span class="tag ${esc(r.statut)}">${ICONE[r.statut] || ""} ${esc(lib(r.statut))}</span>${r.attente ? '<br><span class="tag attente">liste d\'attente</span>' : ""}${r.note ? `<br><span class="muted">${esc(r.note)}</span>` : ""}</td>
<td>${R.voyageurs.map(esc).join("<br>")}${r.email ? `<br><span class="muted">✉️ ${esc(r.email)}</span>` : ""}</td>
<td>${esc(r.formule || "")}<br>${fr(r.arrivee)} → ${fr(r.depart)}<br>${R.chambres.map(esc).join("<br>")}${R.equipes.length ? "<br>" + R.equipes.map(esc).join("<br>") : ""}</td>
<td style="white-space:nowrap">${r.statut === "offerte" ? `${eur(0)}<br><span class="muted">offert (${eur(r.total)})</span>` : eur(r.total)}${R.det && R.det.remise ? `<br><span class="muted">${esc(remiseTxt(R.det.remise))}</span>` : ""}</td>
<td>${mails.length ? mails.map((m) => `✉️ ${esc(m.sujet || m.modele || "")} — ${esc(String(m.date || "").slice(0, 10))}`).join("<br>") : "—"}</td></tr>`;
    }).join("");
    const purge = aEffacer(a) ? `<form method="post" action="/admin/demandes/archives/effacer" class="card noprint" style="background:#fff1c2" onsubmit="return confirm('Effacer définitivement les noms, adresses, téléphones et e-mails des clients de ce séjour ? Les numéros de dossier, dates, montants et statuts sont gardés.')"><input type="hidden" name="id" value="${a.id}"><b>⏰ Ce séjour est terminé depuis plus de 10 ans.</b> Les données personnelles des clients doivent maintenant être effacées. <button type="submit">Effacer les données personnelles</button></form>` : "";
    return page("📦 " + a.titre, msg + purge +
      `<div class="noprint" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><a class="btn-mod" href="/admin/demandes/archives">← Toutes les archives</a><button type="button" onclick="window.print()">🖨 Imprimer</button><a class="btn-mod" href="/admin/demandes.xlsx?sejour=${encodeURIComponent(a.sejour_id)}">⬇ Excel</a></div>
<div class="card"><h2 style="margin:0 0 4px;color:#0b2a5b">${esc(a.titre)}</h2><p class="muted" style="margin:0">📅 ${fr(a.debut)} → ${fr(a.fin)}${fiche.organisateur ? " · Organisateur : " + esc(fiche.organisateur) : ""}${fiche.dotation ? " · Dotation : " + esc(fiche.dotation) : ""}</p>
<p class="muted" style="margin:4px 0 0">Archivé le ${fr(a.archive_le.slice(0, 10))}${a.par ? " par " + esc(a.par) : ""} · dossier figé, lecture seule · ${rappel(a)}</p>
<div class="kpis"><div><b>${rows.length}</b>demande${rows.length > 1 ? "s" : ""}</div><div><b>${rows.filter((r) => !r.attente && r.statut !== "annulee").reduce((t, r) => t + (r.personnes || 0), 0)}</b>voyageurs</div><div><b>${eur(a.total)}</b>total</div></div>
${formules ? `<h3 style="margin:14px 0 4px">Formules et prix au moment de l'archivage</h3><table class="ar-t"><tr><th>Formule</th><th>Chambre</th><th>Durée</th><th>Prix / pers.</th><th>Nuit sup.</th></tr>${formules}</table>` : ""}</div>
<div style="overflow:auto"><table class="ar-t"><tr><th>Dossier</th><th>Statut</th><th>Voyageurs</th><th>Séjour et chambres</th><th>Montant</th><th>E-mails envoyés</th></tr>${lignesA || `<tr><td colspan="6" class="muted">Aucune demande.</td></tr>`}</table></div>`);
  }

  if (path === "/admin/demandes/brevo" && request.method === "POST") {
    await brevoKeepAlive(env);
    return new Response(null, { status: 303, headers: { Location: "/admin/demandes" } });
  }

  if (path === "/admin/demandes.xlsx" || path === "/admin/demandes.csv" || path === "/admin/demandes/export") {
    const sid = url.searchParams.get("sejour") || "";
    // Les demandes en liste d'attente ne sont pas exportées (ni comptées) tant qu'elles ne sont pas passées en réservation
    const { results } = await (sid ? env.DB.prepare("SELECT * FROM demandes WHERE sejour_id = ? AND COALESCE(attente, 0) = 0 ORDER BY cree_le DESC").bind(sid) : env.DB.prepare("SELECT * FROM demandes WHERE COALESCE(attente, 0) = 0 ORDER BY cree_le DESC")).all();
    const lib = (k) => (STATUTS.find(([x]) => x === k) || ["", k])[1];
    const cols = [
      { titre: "Dossier" }, { titre: "Date de la demande", min: 17 }, { titre: "Statut" }, { titre: "Origine", min: 12 }, { titre: "Séjour", max: 40, retour: true }, { titre: "Organisateur" },
      { titre: "Formule", max: 32, retour: true }, { titre: "Arrivée", min: 12 }, { titre: "Départ", min: 12 }, { titre: "Voyageurs (nb)", type: "nombre" }, { titre: "Chambres (nb)", type: "nombre" },
      { titre: "Voyageurs", max: 34, retour: true }, { titre: "Téléphone", min: 14, retour: true }, { titre: "E-mail", max: 36, retour: true }, { titre: "Adresse", max: 45, retour: true },
      { titre: "Détail chambres", max: 55, retour: true }, { titre: "Équipes", max: 50, retour: true }, { titre: "Message", largeur: 60, retour: true }, { titre: "Remise", max: 40, retour: true }, { titre: "Total estimé", type: "euro", min: 14 },
      { titre: "Chèque à l'ordre de", max: 30 }, { titre: "Note interne", largeur: 40, retour: true },
    ];
    const lines = results.map((r) => { const R = resume(r); return [r.dossier, fr(r.cree_le.slice(0, 10)) + " " + r.cree_le.slice(11, 16), lib(r.statut), r.origine || "Site internet", r.sejour_titre, r.organisateur, r.formule, fr(r.arrivee), fr(r.depart), r.personnes, r.chambres,
      ...((v) => [v.map((p) => `${p.prenom} ${String(p.nom || "").toUpperCase()}`), v.map((p) => p.tel || "—"), v.map((p) => p.email || "—"), v.map((p) => p.adresse || "—")].map((c) => c.join("\n")))(JSON.parse(r.participants || "[]")),
      R.chambres.join("\n"), R.equipes.join("\n"), r.message || "", r.statut === "offerte" ? `Offerte (prix normal ${eur((R.det && R.det.remise && R.det.remise.brut) || r.total)})` : remiseTxt(R.det && R.det.remise), du(r), r.cheque_ordre, r.note || ""]; });
    // Ligne TOTAL (demandes annulées non comptées) : voyageurs, chambres par type, montant
    const actives = results.filter((r) => r.statut !== "annulee");
    const parType = {};
    for (const r of actives) { const det = JSON.parse(r.detail || "null"); if (det) for (const c of det.chambres) parType[c.nom] = (parType[c.nom] || 0) + 1; }
    const total = cols.map(() => "");
    const ix = (t) => cols.findIndex((c) => c.titre === t);
    total[0] = "TOTAL"; total[1] = `${actives.length} demande${actives.length > 1 ? "s" : ""}`; total[ix("Séjour")] = results.length > actives.length ? "(demandes annulées non comptées)" : "";
    total[ix("Voyageurs (nb)")] = actives.reduce((a, r) => a + (r.personnes || 0), 0);
    total[ix("Chambres (nb)")] = actives.reduce((a, r) => a + (r.chambres || 0), 0);
    total[ix("Détail chambres")] = Object.entries(parType).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} : ${n}`).join("\n");
    total[ix("Total estimé")] = actives.reduce((a, r) => a + du(r), 0);
    // Nom : séjour + date du voyage (jj-mm-aaaa) + date et heure de l'export (heure de Paris), pour ne pas écraser l'export précédent
    const maintenant = Object.fromEntries(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    const exporte = `export-${maintenant.day}-${maintenant.month}-${maintenant.year}-${maintenant.hour}h${maintenant.minute}`;
    let nom = `demandes-vpl-toutes_${exporte}.xlsx`;
    if (sid) {
      const { sejours: liste } = await loadData(env, url.origin).catch(() => ({ sejours: [] }));
      const sj = liste.find((x) => x.id === sid);
      const debut = (sj && sj.date_debut) || (results[0] && results[0].arrivee) || "";
      const slug = sid.replace(/[^a-z0-9-]/gi, "").replace(/-(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)-\d{4}$/i, "").slice(0, 60);
      nom = `demandes-vpl-${slug}${debut ? "-" + debut.split("-").reverse().join("-") : ""}_${exporte}.xlsx`;
    }
    return new Response(xlsx(cols, lines, sid ? (results[0] && results[0].sejour_titre) || "Demandes" : "Toutes les demandes", total), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${nom}"`, "Cache-Control": "no-store" } });
  }

  const { results } = await env.DB.prepare("SELECT * FROM demandes WHERE archive IS NULL ORDER BY cree_le DESC LIMIT 3000").all();
  const { sejours } = await loadData(env, url.origin).catch(() => ({ sejours: [] }));
  const today = new Date().toISOString().slice(0, 10);
  const dus = (await env.DB.prepare("SELECT id, fin, purge_le FROM archives").all()).results.filter(aEffacer).length;
  const rappel = dus ? `<div class="card" style="background:#fff1c2;color:#7a5200;font-weight:600">⏰ ${dus} archive${dus > 1 ? "s ont" : " a"} plus de 10 ans : les données personnelles des clients doivent être effacées. <a href="/admin/demandes/archives">Voir les archives</a></div>` : "";
  const filters = rappel + `<div class="filters"><a href="/admin/demandes/archives">📦 Archives</a><a href="/admin/demandes/stats">📊 Statistiques</a><a href="/admin/demandes.xlsx">⬇ Export Excel de tout</a><a href="/admin/demandes/logout">Se déconnecter</a></div>`;

  // Doublons possibles : même séjour, demandes non annulées, même e-mail, même téléphone ou même nom du 1er voyageur
  const cle = (r) => {
    const p0 = (JSON.parse(r.participants || "[]")[0]) || {};
    const nomc = `${p0.prenom || ""} ${p0.nom || ""}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
    const tel = String(r.telephone || p0.tel || "").replace(/\D/g, "").slice(-9);
    return [["e-mail", String(r.email || "").trim().toLowerCase()], ["téléphone", tel.length >= 8 ? tel : ""], ["nom", nomc.length >= 4 ? nomc : ""]];
  };
  const doublons = {};
  const actifs = results.filter((r) => r.statut !== "annulee");
  for (const r of actifs) for (const o of actifs) {
    if (o.id === r.id || o.sejour_id !== r.sejour_id) continue;
    const a = cle(r), c = cle(o), pourquoi = a.filter(([k, v], i) => v && v === c[i][1]).map(([k]) => k);
    if (pourquoi.length) (doublons[r.id] = doublons[r.id] || []).push({ dossier: o.dossier, pourquoi });
  }
  const cards = results.map((r) => {
    const parts = JSON.parse(r.participants || "[]");
    const dbl = (doublons[r.id] || []).map((x) => `<div class="warn dbl">⚠️ Doublon possible avec <b>${esc(x.dossier)}</b> (même ${x.pourquoi.join(", même ")}) : comparez les voyageurs, et si le client a refait sa demande, passez l'ancienne en « Annulée ».</div>`).join("");
    const R = resume(r);
    const lib = (STATUTS.find(([k]) => k === r.statut) || ["", r.statut])[1];
    const manuel = r.origine && r.origine !== "Site internet";
    const mailWarn = manuel ? "" : !r.mail_admin || !r.mail_client ? `<div class="warn">⚠️ E-mail non envoyé${!r.mail_client ? " au client" : ""}${!r.mail_admin ? (!r.mail_client ? " ni" : "") + " à contact@" : ""}.</div>` : "";
    return [r, `<div class="card dem st-${esc(r.statut)}" data-statut="${esc(r.statut)}"><div class="top"><span class="tag ${esc(r.statut)}">${ICONE[r.statut] || ""} ${esc(lib)}</span><b>${esc(parts[0] ? parts[0].prenom + " " + parts[0].nom.toUpperCase() : r.email)}</b>
<span>${r.personnes} pers. · ${eur(du(r))}</span>${R.det && R.det.remise && r.statut !== "offerte" ? `<span class="tag remise">🏷️ Remise −${eur(R.det.remise.montant)}</span>` : ""}${manuel ? `<span class="tag saisie">✍️ saisie admin · ${esc(r.origine)}</span>` : ""}${r.attente ? `<span class="tag attente">⏳ Liste d'attente</span>` : ""}<span class="muted">${esc(r.dossier)} · ${manuel ? "saisie" : "reçue"} le ${fr(r.cree_le.slice(0, 10))} à ${r.cree_le.slice(11, 16)} UTC</span></div>${mailWarn}${dbl}${histoMails(r).map((x) => `<div class="muted histo">✉️ ${esc(x.modele)} envoyé le ${esc(heureParis(x.date))}</div>`).join("")}
<details><summary>Détails</summary><table>
<tr><td class="muted">Formule</td><td>${esc(r.formule)}</td></tr>
<tr><td class="muted">Dates</td><td>${esc(jour(r.arrivee))} → ${esc(jour(r.depart))}${r.anticipee ? ` (arrivée ${r.anticipee} nuit(s) en avance)` : ""}</td></tr>
<tr><td class="muted">Voyageurs</td><td>${R.voyageurs.map(esc).join("<br>")}</td></tr>
<tr><td class="muted">Chambres</td><td>${R.chambres.length ? R.chambres.map(esc).join("<br>") : r.chambres}</td></tr>
${R.equipes.length ? `<tr><td class="muted">Équipes</td><td>${R.equipes.map(esc).join("<br>")}</td></tr>` : ""}
<tr><td class="muted">E-mail</td><td><a href="mailto:${esc(r.email)}?subject=${encodeURIComponent("Votre demande " + r.dossier)}">${esc(r.email)}</a></td></tr>
<tr><td class="muted">Téléphone</td><td><a href="tel:${esc(r.telephone)}">${esc(r.telephone)}</a></td></tr>
${r.club ? `<tr><td class="muted">Club</td><td>${esc(r.club)}</td></tr>` : ""}
${r.message ? `<tr><td class="muted">Message</td><td>${esc(r.message).replace(/\n/g, "<br>")}</td></tr>` : ""}
${R.det && R.det.remise ? `<tr><td class="muted">Remise</td><td>${esc(remiseTxt(R.det.remise))} (prix avant remise ${eur(R.det.remise.brut)})</td></tr>` : ""}
<tr><td class="muted">Total estimé</td><td>${r.statut === "offerte" ? `${eur(0)} — séjour offert (prix normal ${eur(r.total)})` : eur(r.total) + (r.total_note ? " + " + esc(r.total_note) : "")}</td></tr>
<tr><td class="muted">Chèque à l'ordre de</td><td>${esc(r.cheque_ordre)} (${esc(r.organisateur)})</td></tr>
</table></details>
<form class="inline" method="post" action="/admin/demandes/maj"><input type="hidden" name="id" value="${r.id}">
<select name="statut">${STATUTS.map(([k, l]) => `<option value="${k}"${k === r.statut ? " selected" : ""}>${l}</option>`).join("")}</select>
<input name="note" placeholder="Note interne (ex : chèque reçu le…)" value="${esc(r.note || "")}" style="flex:1;min-width:180px">
<button type="submit" name="action" value="maj">Enregistrer</button>
${r.attente ? `<button type="submit" name="action" value="confirmer" class="btn-conf" onclick="return confirm('Passer la demande ${esc(r.dossier)} de la liste d\'attente en réservation normale ? Elle comptera alors dans les totaux et l\'export. Vous pourrez ensuite prévenir le client par e-mail.')">✅ Passer en réservation</button>` : ""}
<a class="btn-mod" href="/admin/demandes/saisie?id=${r.id}">✏️ Modifier</a>
<a class="btn-mod" href="/admin/demandes/imprimer?id=${r.id}" target="_blank" rel="noopener">🖨 Imprimer</a>
${EMAIL_RE.test(r.email || "") ? `<a class="btn-mod" href="/admin/demandes/mail?id=${r.id}">✉️ Écrire au client</a>` : ""}
<button type="submit" name="action" value="supprimer" class="del" onclick="return confirm('Supprimer définitivement la demande ${esc(r.dossier)} ?')">Supprimer</button></form></div>`];
  });

  // Un dossier par séjour (ordre des dates), les séjours terminés rangés dans « Séjours passés »
  const groupes = new Map();
  for (const s of [...sejours].sort((a, b) => String(a.date_debut).localeCompare(String(b.date_debut)))) groupes.set(s.id, { id: s.id, image: s.image || "", titre: s.titre_fr, debut: s.date_debut, fin: s.date_fin, items: [], complet: !!s.complet, auto: !!s.complet_auto, stock: stockSejour(s).lignes });
  for (const [r, html] of cards) {
    if (!groupes.has(r.sejour_id)) groupes.set(r.sejour_id, { id: r.sejour_id, titre: r.sejour_titre + " (séjour retiré du site)", debut: r.arrivee, fin: r.depart, items: [] });
    groupes.get(r.sejour_id).items.push([r, html]);
  }
  const connus = new Set(sejours.map((x) => x.id));
  const ajout = (g) => (connus.has(g.id) ? `<a class="f-add" href="/admin/demandes/saisie?sejour=${encodeURIComponent(g.id)}">➕ Ajouter une réservation</a>` : "");
  const dossier = (g) => {
    const n = {}; let voy = 0;
    let att = 0; const pay = {};
    for (const [r] of g.items) {
      if (r.attente) { att++; continue; }
      n[r.statut] = (n[r.statut] || 0) + 1; if (r.statut !== "annulee") voy += r.personnes || 0;
      if (r.statut === "payee" || r.statut === "offerte") { const det = JSON.parse(r.detail || "null"); for (const c of (det && det.chambres) || []) { const k = `${c.type}|${c.sup ? 1 : 0}`; pay[k] = (pay[k] || 0) + 1; } }
    }
    const stockTxt = (g.stock || []).map((x) => { const k = `${x.chambre}|${x.superieure ? 1 : 0}`, p = pay[k] || 0, plein = p >= Number(x.nombre); return `<span class="tag ch-pay${plein ? " plein" : ""}" title="Chambres payées / disponibles">🛏️ ${esc(x.chambre)}${x.superieure ? " supérieure" : ""} ${p}/${Number(x.nombre)}${plein ? " complet" : ""}</span>`; }).join(" ");
    const etat = (g.complet ? `<span class="tag complet">🔴 Complet${g.auto ? " (auto)" : ""}</span> ` : "") + stockTxt;
    const pastilles = STATUTS.filter(([k]) => n[k]).map(([k, l]) => `<span class="tag ${k}" title="${l}">${ICONE[k]} ${n[k]}</span>`).join(" ");
    const bandeau = `<div class="fbar"><button type="button" data-f="" class="on">Toutes (${g.items.length})</button>` +
      STATUTS.map(([k, l]) => `<button type="button" data-f="${k}" class="f-${k}">${ICONE[k]} ${l}s (${n[k] || 0})</button>`).join("") +
      `<a href="/admin/demandes.xlsx?sejour=${encodeURIComponent(g.id)}">⬇ Export Excel de ce séjour</a>${ajout(g)}</div>`;
    // Résumé chiffré du séjour (demandes en liste d'attente et annulées non comptées dans le total)
    const comptees = g.items.filter(([r]) => !r.attente && r.statut !== "annulee").map(([r]) => r);
    const montant = comptees.reduce((t, r) => t + du(r), 0);
    // Point rouge dans le menu : demandes encore « Nouvelle » (pas encore traitées), liste d'attente comprise
    g.nouv = g.items.filter(([r]) => r.statut === "nouvelle").length;
    g.menu = `${g.debut ? fr(g.debut) + " · " : ""}${comptees.length} demande${comptees.length > 1 ? "s" : ""} · ${voy} voy.${g.complet ? " · 🔴" : ""}`;
    return `<section class="dossier" id="s-${esc(g.id)}" hidden><div class="dhead">${g.image ? `<img src="${esc(g.image)}" alt="">` : ""}<div style="flex:1;min-width:0"><h2>${esc(g.titre)}</h2>
<p class="dd">${g.debut ? `📅 ${fr(g.debut)} → ${fr(g.fin)}` : ""} ${etat}</p>
${g.fin && g.fin < today ? `<form method="post" action="/admin/demandes/archiver" class="arch" onsubmit="return confirm('Archiver le séjour « ${esc(String(g.titre).replace(/'/g, "’"))} » ?\\n\\n• Il sera retiré du site et de l\\'éditeur des séjours.\\n• Ses ${g.items.length} demande(s) seront figées : plus de modification ni de suppression.\\n• Vous le retrouverez dans « 📦 Archives ».\\n\\nCe choix est définitif.')"><input type="hidden" name="sejour" value="${esc(g.id)}"><input type="hidden" name="titre" value="${esc(g.titre)}"><button type="submit">📦 Archiver ce séjour</button></form>` : ""}
<div class="kpis"><div><b>${comptees.length}</b>demande${comptees.length > 1 ? "s" : ""}</div><div><b>${voy}</b>voyageur${voy > 1 ? "s" : ""}</div><div><b>${eur(montant)}</b>total</div>${att ? `<div><b>${att}</b>en attente</div>` : ""}</div></div></div>
<div class="inside">${g.items.length ? bandeau + g.items.map((x) => x[1]).join("") + `<p class="muted vide" hidden>Aucune demande avec ce statut.</p>` : `<p class="muted">Aucune demande pour ce séjour pour le moment.</p>${ajout(g) ? `<div class="fbar">${ajout(g)}</div>` : ""}`}</div></section>`;
  };
  const tous = [...groupes.values()];
  const aVenir = tous.filter((g) => !g.fin || g.fin >= today), passes = tous.filter((g) => g.fin && g.fin < today);
  // Menu des séjours à gauche (liste déroulante sur téléphone) ; un seul séjour affiché à la fois
  passes.reverse();
  const sections = aVenir.map(dossier).join("") + passes.map(dossier).join("");
  const point = (g) => g.nouv ? `<i class="pt" title="${g.nouv} nouvelle${g.nouv > 1 ? "s" : ""} demande${g.nouv > 1 ? "s" : ""} à traiter">${g.nouv}</i>` : "";
  const lien = (g) => `<a href="#s-${esc(g.id)}" data-s="s-${esc(g.id)}"><b>${esc(g.titre)}${point(g)}</b><small>${esc(g.menu)}</small></a>`;
  const opt = (g) => `<option value="s-${esc(g.id)}">${g.nouv ? `🔔 ${g.nouv} · ` : ""}${esc(g.titre)} · ${esc(g.menu)}</option>`;
  const arbre = `<div class="dwrap"><nav class="dside"><h3>Séjours à venir</h3>${aVenir.map(lien).join("") || `<p class="muted" style="margin:0 8px">Aucun</p>`}${passes.length ? `<h3 class="p">🗂️ Séjours passés</h3>${passes.map(lien).join("")}` : ""}</nav>
<div class="dmain"><select class="dsel" aria-label="Séjour">${aVenir.map(opt).join("")}${passes.length ? `<optgroup label="Séjours passés">${passes.map(opt).join("")}</optgroup>` : ""}</select>${sections || `<p class="card muted">Aucun séjour.</p>`}</div></div>`;

  const script = `<script>(function(){
var secs=[].slice.call(document.querySelectorAll("section.dossier")),sel=document.querySelector(".dsel");
function montre(id,haut){var s=document.getElementById(id);if(!s||!s.matches("section.dossier"))s=secs[0];if(!s)return;
  secs.forEach(function(x){x.hidden=x!==s});document.querySelectorAll(".dside a").forEach(function(a){a.classList.toggle("on",a.getAttribute("data-s")===s.id)});
  if(sel)sel.value=s.id;try{localStorage.setItem("vpl-sejour",s.id)}catch(e){}if(haut)window.scrollTo(0,0);}
var h=decodeURIComponent(location.hash.slice(1)),m="";try{m=localStorage.getItem("vpl-sejour")||""}catch(e){}
montre(h||m,false);
window.addEventListener("hashchange",function(){montre(decodeURIComponent(location.hash.slice(1)),true)});
if(sel)sel.onchange=function(){location.hash=sel.value};
secs.forEach(function(d){
  var bar=d.querySelector(":scope>.inside>.fbar");if(!bar)return;
  function applique(f){bar.querySelectorAll("button").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-f")===f)});var vis=0;
    d.querySelectorAll(":scope>.inside>.dem").forEach(function(c){var ok=!f||c.getAttribute("data-statut")===f;c.hidden=!ok;if(ok)vis++;});
    var v=d.querySelector(":scope>.inside>.vide");if(v)v.hidden=vis>0;try{localStorage.setItem("vpl-f-"+d.id,f)}catch(e){}}
  bar.querySelectorAll("button").forEach(function(b){b.onclick=function(){applique(b.getAttribute("data-f"))}});
  var f0="";try{f0=localStorage.getItem("vpl-f-"+d.id)||""}catch(e){}if(f0)applique(f0);
});
})();</script>`;
  const okDos = url.searchParams.get("ok");
  const okMsg = okDos && /^VPL-\d{4}-[A-Z0-9]{5}$/.test(okDos) ? `<div class="card" style="background:#d5f3dc;color:#11612a;font-weight:600">✔ Réservation ${esc(okDos)} enregistrée.</div>` : "";
  return page("Demandes de réservation", okMsg + (await brevoBandeau(env, url)) + filters + arbre + script);
}
