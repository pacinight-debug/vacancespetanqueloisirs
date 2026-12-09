// Demandes de réservation : enregistrement dans la base D1 (binding DB),
// e-mails via Brevo (secret BREVO_API_KEY) et page /admin/demandes.

const STATUTS = [
  ["nouvelle", "Nouvelle"],
  ["contactee", "Contactée"],
  ["payee", "Payée"],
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

let schemaOk = false;
async function ensureSchema(env) {
  if (schemaOk) return;
  await env.DB.prepare(SCHEMA).run();
  try { await env.DB.prepare("ALTER TABLE demandes ADD COLUMN detail TEXT").run(); } catch { /* colonne déjà présente */ }
  schemaOk = true;
}

async function loadData(env, origin) {
  const get = async (p) => (await env.ASSETS.fetch(new Request(origin + p))).json();
  const [s, r, c] = await Promise.all([get("/data/sejours.json"), get("/data/reglages.json").catch(() => ({})), get("/data/chambres.json").catch(() => ({}))]);
  return { sejours: s.sejours || [], cfg: r || {}, types: (c && c.types) || [] };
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
  if (b.botcheck) return json({ ok: true, dossier: "VPL-0000-00000" }); // robot : on fait semblant

  const origin = new URL(request.url).origin;
  const { sejours, cfg, types } = await loadData(env, origin);
  const TYPES = types.length ? types : TYPES_DEFAUT;
  const today = new Date().toISOString().slice(0, 10);
  const s = sejours.find((x) => x.id === b.sejour && x.actif !== false && !x.complet && (!x.date_fin || x.date_fin >= today));
  const tf = s && tarif(s, String(b.arrivee || ""), String(b.depart || ""));
  const email = clean(b.email, 120).toLowerCase();
  const voy = (Array.isArray(b.voyageurs) ? b.voyageurs : []).slice(0, 20).map((p) => ({
    nom: clean(p && p.nom, 80), prenom: clean(p && p.prenom, 80), tel: clean(p && p.tel, 30),
    email: clean(p && p.email, 120).toLowerCase(), adresse: clean(p && p.adresse, 200),
  }));
  const n = voy.length;
  const bad = () => json({ ok: false, error: "champs" }, 400);
  if (!s || !tf || !n || !EMAIL_RE.test(email) || !b.consentement || voy.some((p) => !p.nom || !p.prenom || !p.tel || !EMAIL_RE.test(p.email))) return bad();

  // Chambres : chaque voyageur dans une seule chambre, capacité respectée, prix connu
  const cap = (code) => Number((TYPES.find((x) => x.code === code) || {}).capacite) || 0;
  const nom = (code, en) => { const x = TYPES.find((y) => y.code === code) || {}; return (en && x.nom_en) || x.nom_fr || code; };
  const rooms = (Array.isArray(b.chambres) ? b.chambres : []).slice(0, 20).map((r) => ({
    type: clean(r && r.type, 30), occ: (Array.isArray(r && r.occ) ? r.occ : []).map(Number),
  }));
  const seen = new Set();
  for (const r of rooms) {
    if (!r.occ.length || r.occ.length > cap(r.type) || tf.prix(r.type) == null) return bad();
    if (r.occ.length === 1 && r.type !== "individuelle" && tf.prix("individuelle") != null) return bad(); // personne seule = individuelle
    for (const i of r.occ) { if (!Number.isInteger(i) || i < 0 || i >= n || seen.has(i)) return bad(); seen.add(i); }
  }
  if (seen.size !== n) return bad();

  // Équipes (facultatives)
  const tabs = TABLEAUX[s.equipes] || [];
  const used = new Set();
  const equipes = [];
  for (const e of (Array.isArray(b.equipes) ? b.equipes : []).slice(0, 40)) {
    const tb = tabs.find((x) => x[0] === (e && e.tableau));
    if (!tb) continue;
    const joueurs = (Array.isArray(e.joueurs) ? e.joueurs : []).map(Number).slice(0, tb[3]);
    const remp = s.remplacant && e.remplacant != null && e.remplacant !== "" ? Number(e.remplacant) : null;
    const all = remp == null ? joueurs : [...joueurs, remp];
    if (all.some((i) => !Number.isInteger(i) || i < 0 || i >= n || used.has(i))) return bad();
    all.forEach((i) => used.add(i));
    if (all.length) equipes.push({ tableau: tb[0], libelle: tb[1], libelle_en: tb[2], joueurs, remplacant: remp });
  }

  await ensureSchema(env);
  const ipHash = await sha256((request.headers.get("CF-Connecting-IP") || "") + "|vpl");
  const recent = await env.DB.prepare("SELECT COUNT(*) AS c FROM demandes WHERE ip_hash = ? AND cree_le > ?")
    .bind(ipHash, new Date(Date.now() - 3600e3).toISOString()).first();
  if (recent && recent.c >= 5) return json({ ok: false, error: "trop" }, 429);

  const chambres = rooms.map((r) => ({ type: r.type, nom: nom(r.type), nom_en: nom(r.type, true), occ: r.occ, prix: tf.prix(r.type), inconnu: tf.inconnu(r.type) }));
  const total = chambres.reduce((a, r) => a + r.prix * r.occ.length, 0);
  const totalNote = chambres.some((r) => r.inconnu) ? "nuits supplémentaires à confirmer" : "";
  const ordre = s.cheque_ordre || cfg.cheque_ordre || "VPL";
  const langue = b.langue === "en" ? "en" : "fr";

  let dossier = /^VPL-\d{4}-[A-Z0-9]{5}$/.test(b.dossier) ? b.dossier : null;
  const exists = async (d) => !!(await env.DB.prepare("SELECT 1 FROM demandes WHERE dossier = ?").bind(d).first());
  while (!dossier || (await exists(dossier))) {
    dossier = "VPL-" + new Date().getFullYear() + "-" + [...crypto.getRandomValues(new Uint8Array(5))].map((x) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x % 32]).join("");
  }

  const detail = { chambres, equipes, nuits_avant: tf.before, nuits_apres: tf.after, duree: tf.dur };
  const d = {
    dossier, cree_le: new Date().toISOString(), sejour_id: s.id, sejour_titre: s.titre_fr, organisateur: s.organisateur || "VPL",
    cheque_ordre: ordre, formule: dureeTxt(tf.dur) + (tf.extra ? ` + ${tf.extra} nuit(s) en plus` : ""), anticipee: tf.before,
    arrivee: b.arrivee, depart: b.depart, personnes: n, chambres: rooms.length, participants: JSON.stringify(voy), email, telephone: voy[0].tel,
    club: "", message: cleanText(b.message), total, total_note: totalNote, langue, ip_hash: ipHash, detail: JSON.stringify(detail),
  };
  const cols = Object.keys(d);
  await env.DB.prepare(`INSERT INTO demandes (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).bind(...cols.map((k) => d[k])).run();

  // E-mails (une erreur d'envoi ne fait pas perdre la demande)
  const ctx = { d, voy, detail, s, cfg, origin };
  const to = cfg.email_contact || "contact@vacancespetanqueloisirs.com";
  // Brevo n'envoie que si « envoi_brevo » est coché dans Réglages (sinon : secours Web3Forms côté navigateur)
  const viaBrevo = cfg.envoi_brevo === true;
  const [okAdmin, okClient] = !viaBrevo ? [false, false] : await Promise.all([
    sendMail(env, { to, replyTo: email, subject: `Nouvelle demande ${dossier} — ${s.titre_fr} (${n} pers.)`, html: mailAdmin(ctx) }),
    sendMail(env, { to: email, replyTo: to, subject: langue === "en" ? `Your booking request ${dossier} — Vacances Pétanque Loisirs` : `Votre demande ${dossier} — Vacances Pétanque Loisirs`, html: mailClient(ctx) }),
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

async function sendMail(env, { to, replyTo, subject, html }) {
  if (!env.BREVO_API_KEY) return false;
  const from = env.MAIL_FROM || "contact@vacancespetanqueloisirs.com";
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ sender: { name: "Vacances Pétanque Loisirs", email: from }, to: [{ email: to }], replyTo: { email: replyTo }, subject, htmlContent: html }),
    });
    if (!r.ok) console.log("Brevo", r.status, (await r.text()).slice(0, 300));
    return r.ok;
  } catch (e) { console.log("Brevo erreur", String(e)); return false; }
}

/* Texte lisible d'une demande (e-mails et page admin) */
export function resume(row, en = false) {
  const voy = JSON.parse(row.participants || "[]");
  const det = JSON.parse(row.detail || "null");
  const who = (i) => { const p = voy[i] || {}; return `${p.prenom || ""} ${(p.nom || "").toUpperCase()}`.trim(); };
  const voyageurs = voy.map((p, i) => `${en ? "Traveller" : "Voyageur"} ${i + 1} : ${p.prenom} ${String(p.nom || "").toUpperCase()}${p.tel ? " — " + p.tel : ""}${p.email ? " — " + p.email : ""}${p.adresse ? " — " + p.adresse : ""}`);
  const chambres = det ? det.chambres.map((r, i) => `${en ? "Room" : "Chambre"} ${i + 1} (${en ? r.nom_en || r.nom : r.nom}, ${eur(r.prix)} / pers.${r.inconnu ? (en ? " + extra nights tbc" : " + nuits à confirmer") : ""}) : ${r.occ.map(who).join(", ")}`) : [];
  const cnt = {};
  const equipes = det ? det.equipes.map((e) => { cnt[e.tableau] = (cnt[e.tableau] || 0) + 1; return `${en ? e.libelle_en : e.libelle} — ${en ? "team" : "équipe"} ${cnt[e.tableau]} : ${e.joueurs.map(who).join(", ")}${e.remplacant != null ? ` (${en ? "substitute" : "remplaçant"} : ${who(e.remplacant)})` : ""}`; }) : [];
  return { voy, det, voyageurs, chambres, equipes };
}

function rows(list) {
  return list.map(([k, v]) => `<tr><td style="padding:6px 10px;color:#5b6575;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:6px 10px;color:#1b2433"><b>${v}</b></td></tr>`).join("");
}
function shell(title, inner, origin) {
  return `<!doctype html><html><body style="margin:0;background:#f7f1e5;font-family:Arial,sans-serif">
<div style="max-width:620px;margin:0 auto;background:#fff">
<div style="background:#0b2a5b;color:#fff;padding:16px 20px;display:flex;align-items:center;gap:12px">
<img src="${origin}/assets/img/logo.png" width="48" height="48" alt="" style="vertical-align:middle"> <b style="font-size:18px;margin-left:10px">Vacances Pétanque Loisirs</b></div>
<div style="padding:20px"><h2 style="color:#0b2a5b;margin:0 0 12px">${title}</h2>${inner}</div></div></body></html>`;
}
function detailsTable(c, en) {
  const { d, s } = c;
  const R = resume(d, en);
  const L = en
    ? ["Booking no.", "Holiday", "Dates", "Package", "Travellers", "Rooms", "Teams", "Email", "Message", "Estimated total"]
    : ["N° de dossier", "Séjour", "Dates", "Formule", "Voyageurs", "Chambres", "Équipes", "E-mail", "Message", "Total estimé"];
  const det = R.det || {};
  const formule = dureeTxt(det.duree || 0, en) + (det.nuits_avant || det.nuits_apres ? ` + ${(det.nuits_avant || 0) + (det.nuits_apres || 0)} ${en ? "extra night(s)" : "nuit(s) en plus"}` : "");
  return `<table style="border-collapse:collapse;width:100%;font-size:14px">${rows([
    [L[0], esc(d.dossier)],
    [L[1], esc(en ? s.titre_en || d.sejour_titre : d.sejour_titre) + ` <span style="font-weight:normal">(${esc(d.organisateur)})</span>`],
    [L[2], `${esc(jour(d.arrivee, en ? "en" : "fr"))} → ${esc(jour(d.depart, en ? "en" : "fr"))} (${nights(d.arrivee, d.depart)} ${en ? "nights" : "nuits"})`],
    [L[3], esc(formule)],
    [L[4], R.voyageurs.map(esc).join("<br>")],
    [L[5], R.chambres.map(esc).join("<br>")],
    ...(R.equipes.length ? [[L[6], R.equipes.map(esc).join("<br>")]] : []),
    [L[7], esc(d.email)],
    ...(d.message ? [[L[8], esc(d.message).replace(/\n/g, "<br>")]] : []),
    [L[9], eur(d.total) + (d.total_note ? ` + ${esc(en ? "extra nights to be confirmed" : d.total_note)}` : "")],
  ])}</table>`;
}
function mailAdmin(c) {
  return shell("Nouvelle demande de réservation", detailsTable(c, false) +
    `<p style="margin-top:16px">Chèque à l'ordre de <b>${esc(c.d.cheque_ordre)}</b>. Répondez à cet e-mail pour écrire directement au client.</p>
<p><a href="${c.origin}/admin/demandes" style="background:#f6c431;color:#071d40;padding:10px 18px;border-radius:20px;text-decoration:none;font-weight:bold">Voir toutes les demandes</a></p>`, c.origin);
}
function mailClient(c) {
  const en = c.d.langue === "en";
  const cfg = c.cfg;
  const adr = cfg.cheque_adresse ? esc(cfg.cheque_adresse) : "";
  const steps = en
    ? [`Print your booking form (button on the website) or write your booking number on a sheet.`, `Enclose a cheque payable to <b>${esc(c.d.cheque_ordre)}</b>.`, `Write the <b>booking number ${esc(c.d.dossier)}</b> on the back of the cheque.`, adr ? `Send it to: <b>${adr}</b>.` : ""]
    : [`Imprimez votre bulletin (bouton sur le site) ou notez votre numéro de dossier sur une feuille.`, `Joignez un chèque à l'ordre de <b>${esc(c.d.cheque_ordre)}</b>.`, `Inscrivez le <b>numéro de dossier ${esc(c.d.dossier)}</b> au dos du chèque.`, adr ? `Envoyez-le à : <b>${adr}</b>.` : ""];
  const mention = (en ? cfg.mention_en : cfg.mention_fr) || "";
  const intro = en
    ? `<p>Hello ${esc(c.voy[0].prenom)},</p><p>Thank you! We have received your booking request. Here is your summary:</p>`
    : `<p>Bonjour ${esc(c.voy[0].prenom)},</p><p>Merci ! Nous avons bien reçu votre demande de réservation. Voici votre récapitulatif :</p>`;
  return shell(en ? "Your booking request" : "Votre demande de réservation", intro + detailsTable(c, en) +
    `<p style="color:#5b6575;font-size:13px">${en ? "Extra nights are subject to availability." : "Les nuits supplémentaires sont sous réserve de disponibilité."}</p>` +
    `<h3 style="color:#0b2a5b">${en ? "Pay by cheque" : "Payer par chèque"}</h3><ol>${steps.filter(Boolean).map((x) => `<li>${x}</li>`).join("")}</ol>` +
    (mention ? `<p style="color:#8a5a00">⚠️ ${esc(mention)}</p>` : "") +
    `<p>${en ? "Questions? Simply reply to this email." : "Une question ? Répondez simplement à cet e-mail."}</p><p>Vacances Pétanque Loisirs</p>`, c.origin);
}

/* ---------- Session admin (cookie signé) ---------- */
const hex = (t) => [...new TextEncoder().encode(t)].map((b) => b.toString(16).padStart(2, "0")).join("");
async function hmac(key, data) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function makeSession(env, email) {
  const exp = Date.now() + 12 * 3600e3;
  const payload = `${hex(email)}.${exp}`;
  return `${payload}.${await hmac("vpl-session|" + env.ADMIN_PASSWORD, payload)}`;
}
async function readSession(request, env) {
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
main{padding:16px;max-width:1200px;margin:0 auto}
.filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.filters a{padding:6px 12px;border-radius:999px;background:#fff;color:#0b2a5b;text-decoration:none;font-weight:600;border:1px solid #d9dee8}
.filters a.on{background:#0b2a5b;color:#fff}
.card{background:#fff;border-radius:12px;box-shadow:0 2px 10px rgba(7,29,64,.08);padding:14px 16px;margin-bottom:12px}
.top{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline}.top b{color:#0b2a5b;font-size:1.05rem}
.muted{color:#5b6575;font-size:.9rem}.tag{display:inline-block;padding:2px 10px;border-radius:999px;font-size:.82rem;font-weight:700}
.nouvelle{background:#fff1c2;color:#7a5200}.contactee{background:#dbe8ff;color:#123d8a}.payee{background:#d5f3dc;color:#11612a}.annulee{background:#eee;color:#555}
details{margin-top:8px}summary{cursor:pointer;color:#1a4f9c;font-weight:600}
table{border-collapse:collapse;margin-top:6px}td{padding:4px 10px 4px 0;vertical-align:top}
form.inline{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}
select,input,textarea,button{font:inherit;padding:8px 10px;border-radius:8px;border:1px solid #ccd}
button{background:#f6c431;border:0;font-weight:700;cursor:pointer;color:#071d40}button.del{background:#fde2e1;color:#a50e0e}
.login{max-width:360px;margin:60px auto}.login input{width:100%;box-sizing:border-box;margin:4px 0 12px}.err{background:#fde2e1;color:#a50e0e;padding:8px;border-radius:8px}
.warn{color:#a50e0e;font-weight:600}
</style></head><body><header><img src="/assets/img/logo.png" alt=""><b>${esc(title)}</b><a href="/admin/">Gérer les séjours</a><a href="/">Voir le site</a></header><main>${body}</main></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

function loginForm(error) {
  return page("Demandes de réservation", `<form class="card login" method="post" action="/admin/demandes/login">
<h2 style="margin-top:0;color:#0b2a5b">Connexion</h2>${error ? `<p class="err">${esc(error)}</p>` : ""}
<label>E-mail<input name="email" type="email" autocomplete="username" required></label>
<label>Mot de passe<input name="password" type="password" autocomplete="current-password" required></label>
<button type="submit" style="width:100%">Se connecter</button></form>`);
}

async function brevoBandeau(env, url) {
  let cfg = {};
  try { cfg = (await (await env.ASSETS.fetch(new Request(url.origin + "/data/reglages.json"))).json()) || {}; } catch { /* rien */ }
  if (!env.BREVO_API_KEY || cfg.envoi_brevo !== true) return `<div class="card muted">✉️ Envoi des e-mails par Brevo : pas encore activé (les demandes partent par Web3Forms).${env.BREVO_API_KEY ? " La clé Brevo est en place." : ""}</div>`;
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
      return loginForm("E-mail ou mot de passe incorrect.");
    }
    return new Response(null, { status: 303, headers: { Location: "/admin/demandes", "Set-Cookie": `vpl_admin=${await makeSession(env, email)}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=43200` } });
  }
  if (path === "/admin/demandes/logout") {
    return new Response(null, { status: 303, headers: { Location: "/admin/demandes", "Set-Cookie": "vpl_admin=; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0" } });
  }
  const user = await readSession(request, env);
  if (!user) return loginForm("");
  if (!env.DB) return page("Demandes de réservation", `<p class="card warn">La base de données n'est pas encore branchée.</p>`);
  await ensureSchema(env);

  if (path === "/admin/demandes/maj" && request.method === "POST") {
    const f = await request.formData();
    const id = parseInt(f.get("id"), 10);
    if (f.get("action") === "supprimer") await env.DB.prepare("DELETE FROM demandes WHERE id = ?").bind(id).run();
    else {
      const st = String(f.get("statut"));
      if (STATUTS.some(([k]) => k === st)) await env.DB.prepare("UPDATE demandes SET statut = ?, note = ? WHERE id = ?").bind(st, cleanText(f.get("note"), 1000), id).run();
    }
    return new Response(null, { status: 303, headers: { Location: "/admin/demandes" + (f.get("retour") ? "?statut=" + encodeURIComponent(f.get("retour")) : "") } });
  }

  if (path === "/admin/demandes/brevo" && request.method === "POST") {
    await brevoKeepAlive(env);
    return new Response(null, { status: 303, headers: { Location: "/admin/demandes" } });
  }

  if (path === "/admin/demandes.csv" || path === "/admin/demandes/export") {
    const { results } = await env.DB.prepare("SELECT * FROM demandes ORDER BY cree_le DESC").all();
    const head = ["Dossier", "Date demande", "Statut", "Séjour", "Organisateur", "Formule", "Arrivée", "Départ", "Voyageurs (nb)", "Chambres (nb)", "Voyageurs", "Détail chambres", "Équipes", "E-mail", "Téléphone", "Message", "Total estimé", "Chèque à l'ordre de", "Note"];
    const lines = results.map((r) => [r.dossier, r.cree_le.slice(0, 16).replace("T", " "), r.statut, r.sejour_titre, r.organisateur, r.formule, fr(r.arrivee), fr(r.depart), r.personnes, r.chambres,
      JSON.parse(r.participants || "[]").map((p) => [`${p.prenom} ${p.nom}`, p.tel, p.email, p.adresse].filter(Boolean).join(" ")).join(" | "), resume(r).chambres.join(" | "), resume(r).equipes.join(" | "), r.email, r.telephone, r.message, String(r.total).replace(".", ","), r.cheque_ordre, r.note]
      .map((v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`).join(";"));
    return new Response("﻿" + [head.join(";"), ...lines].join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="demandes-vpl-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
  }

  const filtre = url.searchParams.get("statut") || "";
  const q = filtre && STATUTS.some(([k]) => k === filtre)
    ? env.DB.prepare("SELECT * FROM demandes WHERE statut = ? ORDER BY cree_le DESC LIMIT 500").bind(filtre)
    : env.DB.prepare("SELECT * FROM demandes ORDER BY cree_le DESC LIMIT 500");
  const { results } = await q.all();
  const counts = Object.fromEntries((await env.DB.prepare("SELECT statut, COUNT(*) AS c FROM demandes GROUP BY statut").all()).results.map((r) => [r.statut, r.c]));
  const totalCount = Object.values(counts).reduce((a, b) => a + b, 0);

  const filters = `<div class="filters"><a href="/admin/demandes" class="${filtre ? "" : "on"}">Toutes (${totalCount})</a>` +
    STATUTS.map(([k, l]) => `<a href="/admin/demandes?statut=${k}" class="${filtre === k ? "on" : ""}">${l} (${counts[k] || 0})</a>`).join("") +
    `<a href="/admin/demandes.csv">⬇ Export Excel (CSV)</a><a href="/admin/demandes/logout">Se déconnecter</a></div>`;

  const cards = results.map((r) => {
    const parts = JSON.parse(r.participants || "[]");
    const R = resume(r);
    const lib = (STATUTS.find(([k]) => k === r.statut) || ["", r.statut])[1];
    const mailWarn = !r.mail_admin || !r.mail_client ? `<div class="warn">⚠️ E-mail non envoyé${!r.mail_client ? " au client" : ""}${!r.mail_admin ? (!r.mail_client ? " ni" : "") + " à contact@" : ""}.</div>` : "";
    return `<div class="card"><div class="top"><span class="tag ${esc(r.statut)}">${esc(lib)}</span><b>${esc(parts[0] ? parts[0].prenom + " " + parts[0].nom.toUpperCase() : r.email)}</b>
<span>${esc(r.sejour_titre)}</span><span>${r.personnes} pers. · ${eur(r.total)}</span><span class="muted">${esc(r.dossier)} · reçue le ${fr(r.cree_le.slice(0, 10))} à ${r.cree_le.slice(11, 16)} UTC</span></div>${mailWarn}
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
<tr><td class="muted">Total estimé</td><td>${eur(r.total)}${r.total_note ? " + " + esc(r.total_note) : ""}</td></tr>
<tr><td class="muted">Chèque à l'ordre de</td><td>${esc(r.cheque_ordre)} (${esc(r.organisateur)})</td></tr>
</table></details>
<form class="inline" method="post" action="/admin/demandes/maj"><input type="hidden" name="id" value="${r.id}"><input type="hidden" name="retour" value="${esc(filtre)}">
<select name="statut">${STATUTS.map(([k, l]) => `<option value="${k}"${k === r.statut ? " selected" : ""}>${l}</option>`).join("")}</select>
<input name="note" placeholder="Note interne (ex : chèque reçu le…)" value="${esc(r.note || "")}" style="flex:1;min-width:180px">
<button type="submit" name="action" value="maj">Enregistrer</button>
<button type="submit" name="action" value="supprimer" class="del" onclick="return confirm('Supprimer définitivement la demande ${esc(r.dossier)} ?')">Supprimer</button></form></div>`;
  }).join("");

  return page("Demandes de réservation", (await brevoBandeau(env, url)) + filters + (cards || `<p class="card muted">Aucune demande${filtre ? " avec ce statut" : ""} pour le moment.</p>`));
}
