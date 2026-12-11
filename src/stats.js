// Statistiques de fréquentation, sans cookie de suivi ni service extérieur.
// Une visite est comptée quand la page s'est vraiment affichée dans un navigateur
// (petit signal envoyé par app.js après 2 secondes à l'écran) : les robots et
// scanners qui téléchargent les pages sans les afficher ne sont donc pas comptés.
// Un « visiteur » = une empreinte anonyme (adresse IP + navigateur + date, hachées),
// effacée au bout de 2 jours : on ne garde que des totaux.

const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|pagespeed|curl|wget|python|java\/|go-http|node-fetch|axios|monitor|uptime|scan|httpclient|okhttp|feed/i;

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS stats_jour (jour TEXT PRIMARY KEY, vues INTEGER NOT NULL DEFAULT 0, visiteurs INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS stats_vu (jour TEXT NOT NULL, h TEXT NOT NULL, PRIMARY KEY (jour, h))",
  "CREATE TABLE IF NOT EXISTS stats_cle (jour TEXT NOT NULL, type TEXT NOT NULL, cle TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (jour, type, cle))",
];
let schemaOk = false;
async function ensure(env) {
  if (schemaOk) return;
  for (const s of SCHEMA) await env.DB.prepare(s).run();
  // Version 3 : remise à zéro demandée le 10/12/2026 (après les visites de test)
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS stats_version (v INTEGER NOT NULL)").run();
  const v = await env.DB.prepare("SELECT MAX(v) AS v FROM stats_version").first();
  if (!v || !(v.v >= 3)) {
    for (const t of ["stats_jour", "stats_vu", "stats_cle"]) await env.DB.prepare(`DELETE FROM ${t}`).run();
    await env.DB.prepare("INSERT INTO stats_version (v) VALUES (3)").run();
  }
  schemaOk = true;
}

async function sha(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Jour au fuseau de Paris
export function jourParis(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/* Signal de visite envoyé par la page (POST /api/v) : renvoie true s'il doit être compté */
export function aCompter(request) {
  if (request.method !== "POST") return false;
  const ua = request.headers.get("User-Agent") || "";
  if (!ua || BOTS.test(ua) || !/Mozilla\//.test(ua)) return false;
  const origin = request.headers.get("Origin") || "";
  if (origin && !/^https:\/\/(www\.)?vacancespetanqueloisirs\.com$/.test(origin)) return false;
  const site = request.headers.get("Sec-Fetch-Site");
  if (site && site !== "same-origin") return false;
  if (/(^|;\s*)vpl_moi=1/.test(request.headers.get("Cookie") || "")) return "admin"; // les admins ne sont pas comptés (mais on note leurs passages à part)
  return true;
}

function nomPage(url) {
  const p = url.pathname.replace(/\.html$/, "").replace(/\/+$/, "") || "/";
  if (p === "/sejour") return "sejour:" + (url.searchParams.get("id") || "").slice(0, 80);
  if (p === "/index") return "/";
  return p.slice(0, 80);
}
function source(ref) {
  if (!ref) return "direct";
  try {
    const h = new URL(ref).hostname.replace(/^www\.|^m\.|^l\.|^lm\./, "");
    if (h.endsWith("vacancespetanqueloisirs.com")) return null; // navigation interne
    return h.slice(0, 80);
  } catch { return "direct"; }
}
function appareil(ua) {
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablette";
  if (/Mobi|iPhone|Android/i.test(ua)) return "mobile";
  return "ordinateur";
}

export async function compter(request, env, corps) {
  if (!env.DB) return;
  let b = {};
  try { b = JSON.parse(String(corps || "").slice(0, 2000)) || {}; } catch { return; }
  let url;
  try { url = new URL(String(b.p || "/"), "https://www.vacancespetanqueloisirs.com"); } catch { return; }
  if (/^\/(admin|api)(\/|$)/.test(url.pathname)) return;
  await ensure(env);
  const jour = jourParis();
  const ua = request.headers.get("User-Agent") || "";
  const h = await sha(`${jour}|${request.headers.get("CF-Connecting-IP") || ""}|${ua}|vpl-stats`);
  const inc = (type, cle) => env.DB.prepare("INSERT INTO stats_cle (jour, type, cle, n) VALUES (?, ?, ?, 1) ON CONFLICT (jour, type, cle) DO UPDATE SET n = n + 1").bind(jour, type, cle).run();

  const r = await env.DB.prepare("INSERT OR IGNORE INTO stats_vu (jour, h) VALUES (?, ?)").bind(jour, h).run();
  const nouveau = Boolean(r && r.meta && r.meta.changes);
  await env.DB.prepare("INSERT INTO stats_jour (jour, vues, visiteurs) VALUES (?, 1, ?) ON CONFLICT (jour) DO UPDATE SET vues = vues + 1, visiteurs = visiteurs + excluded.visiteurs").bind(jour, nouveau ? 1 : 0).run();
  await inc("page", nomPage(url));
  if (nouveau) {
    const src = source(String(b.r || ""));
    await inc("source", src || "direct");
    await inc("pays", String(request.headers.get("CF-IPCountry") || "XX").slice(0, 2).toUpperCase());
    await inc("appareil", appareil(ua));
  }
}

// Pages vues par les admins connectés : comptées à part, pour vérifier que le comptage marche
export async function compterAdmin(env) {
  if (!env.DB) return;
  await ensure(env);
  await env.DB.prepare("INSERT INTO stats_cle (jour, type, cle, n) VALUES (?, 'admin', 'vues', 1) ON CONFLICT (jour, type, cle) DO UPDATE SET n = n + 1").bind(jourParis()).run();
}

// Diagnostic affiché dans la page Statistiques : dernier signal reçu et dernière erreur
export async function noter(env, cle, valeur) {
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS stats_diag (cle TEXT PRIMARY KEY, valeur TEXT, date TEXT)").run();
    await env.DB.prepare("INSERT INTO stats_diag (cle, valeur, date) VALUES (?, ?, ?) ON CONFLICT (cle) DO UPDATE SET valeur = excluded.valeur, date = excluded.date").bind(cle, String(valeur).slice(0, 300), new Date().toISOString()).run();
  } catch { /* rien */ }
}
async function lireDiag(env) {
  try { await env.DB.prepare("CREATE TABLE IF NOT EXISTS stats_diag (cle TEXT PRIMARY KEY, valeur TEXT, date TEXT)").run(); return Object.fromEntries((await env.DB.prepare("SELECT * FROM stats_diag").all()).results.map((r) => [r.cle, r])); } catch { return {}; }
}

// Remise à zéro demandée depuis la page Statistiques
export async function remettreAZero(env) {
  await ensure(env);
  for (const t of ["stats_jour", "stats_vu", "stats_cle"]) await env.DB.prepare(`DELETE FROM ${t}`).run();
  await noter(env, "remise", "ok");
}

// Efface les empreintes de plus de 2 jours (appelé chaque lundi et à l'ouverture des stats)
export async function purgerStats(env) {
  if (!env.DB) return;
  await ensure(env);
  const d = new Date(); d.setUTCDate(d.getUTCDate() - 2);
  await env.DB.prepare("DELETE FROM stats_vu WHERE jour < ?").bind(jourParis(d)).run();
}

/* ---------- Page admin « Statistiques » ---------- */
const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nb = (n) => Number(n || 0).toLocaleString("fr-FR");
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const SOURCES = [[/google\./, "Google"], [/bing\.|msn\./, "Bing"], [/qwant/, "Qwant"], [/duckduckgo/, "DuckDuckGo"], [/yahoo/, "Yahoo"], [/ecosia/, "Ecosia"],
  [/facebook\.|fb\.|fb\.me/, "Facebook"], [/instagram/, "Instagram"], [/t\.co$|twitter|x\.com/, "X (Twitter)"], [/youtube|youtu\.be/, "YouTube"], [/whatsapp|wa\.me/, "WhatsApp"], [/linkedin|lnkd/, "LinkedIn"],
  [/mail\.|outlook|live\.com|gmail|yahoo\.mail|orange\.fr|free\.fr|sfr\.fr|laposte/, "Webmail"]];
const nomSource = (h) => h === "direct" ? "Accès direct (favori, lien dans un e-mail ou une appli)" : ((SOURCES.find(([re]) => re.test(h)) || [])[1] || h);
let regions;
const nomPays = (c) => { if (c === "XX" || c === "T1") return "Inconnu"; try { regions = regions || new Intl.DisplayNames(["fr"], { type: "region" }); return regions.of(c) || c; } catch { return c; } };
const APP = { mobile: "📱 Téléphone", ordinateur: "💻 Ordinateur", tablette: "📲 Tablette" };

function barres(rows, total) {
  if (!rows.length) return `<p class="muted">Pas encore de données.</p>`;
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return rows.map(([k, n]) => `<div class="bar"><div class="l"><span>${esc(k)}</span><b>${nb(n)}${total ? ` <small>(${Math.round((n / total) * 100)} %)</small>` : ""}</b></div><div class="t"><span style="width:${Math.max(1, Math.round((n / max) * 100))}%"></span></div></div>`).join("");
}
function regrouper(map, f) { const o = {}; for (const [k, n] of map) { const g = f(k); o[g] = (o[g] || 0) + n; } return Object.entries(o).sort((a, b) => b[1] - a[1]); }

export async function statsHTML(env, url, sejours) {
  await ensure(env);
  await purgerStats(env);
  const jours = [7, 30, 90, 365].includes(+url.searchParams.get("p")) ? +url.searchParams.get("p") : 30;
  const fin = jourParis();
  const d0 = new Date(fin + "T12:00:00Z"); d0.setUTCDate(d0.getUTCDate() - (jours - 1));
  const debut = d0.toISOString().slice(0, 10);

  const { results: parJour } = await env.DB.prepare("SELECT jour, vues, visiteurs FROM stats_jour WHERE jour >= ? ORDER BY jour").bind(debut).all();
  const { results: cles } = await env.DB.prepare("SELECT type, cle, SUM(n) AS n FROM stats_cle WHERE jour >= ? GROUP BY type, cle").bind(debut).all();
  let demandes = 0;
  try { demandes = ((await env.DB.prepare("SELECT COUNT(*) AS c FROM demandes WHERE cree_le >= ?").bind(debut + "T00:00:00").first()) || {}).c || 0; } catch { /* table absente */ }
  const tot = parJour.reduce((a, r) => ({ vues: a.vues + r.vues, visiteurs: a.visiteurs + r.visiteurs }), { vues: 0, visiteurs: 0 });
  const of = (t) => cles.filter((r) => r.type === t).map((r) => [r.cle, r.n]);
  const vuesAdmin = of("admin").reduce((a, r) => a + r[1], 0);
  const diag = await lireDiag(env);
  const quand = (r) => r ? new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(r.date)) : "jamais";
  const titres = Object.fromEntries((sejours || []).map((s) => [s.id, s.titre_fr]));
  const nomP = (k) => k === "/" ? "🏠 Accueil" : k.startsWith("sejour:") ? "📅 " + (titres[k.slice(7)] || k.slice(7) || "Séjour") : k === "/mentions-legales" ? "Mentions légales" : k === "/contact" ? "✉️ Contact" : k === "/confidentialite" ? "Confidentialité" : k === "/hotel" ? "🏨 Hôtel Don Angel" : k === "/reserver" ? "📝 Page Réserver" : k === "/informations-pratiques" ? "ℹ️ Informations pratiques" : k;

  // Courbe : par jour (7 et 30 j), par semaine (90 j), par mois (365 j)
  const m = Object.fromEntries(parJour.map((r) => [r.jour, r]));
  const pts = [];
  for (let i = 0; i < jours; i++) {
    const d = new Date(d0); d.setUTCDate(d.getUTCDate() + i);
    const iso = d.toISOString().slice(0, 10), r = m[iso] || { vues: 0, visiteurs: 0 };
    const cle = jours <= 30 ? iso : jours === 90 ? "S" + Math.floor(i / 7) : iso.slice(0, 7);
    const last = pts[pts.length - 1];
    if (last && last.cle === cle) { last.v += r.visiteurs; last.p += r.vues; }
    else pts.push({ cle, iso, v: r.visiteurs, p: r.vues });
  }
  const lab = (pt) => jours <= 30 ? `${+pt.iso.slice(8)} ${MOIS[+pt.iso.slice(5, 7) - 1]}` : jours === 90 ? `sem. du ${+pt.iso.slice(8)} ${MOIS[+pt.iso.slice(5, 7) - 1]}` : `${MOIS[+pt.iso.slice(5, 7) - 1]} ${pt.iso.slice(0, 4)}`;
  const max = Math.max(1, ...pts.map((p) => p.v));
  const courbe = `<div class="chart">${pts.map((p) => `<div class="col" title="${esc(lab(p))} : ${nb(p.v)} visiteur(s), ${nb(p.p)} page(s) vue(s)"><span style="height:${Math.round((p.v / max) * 100)}%"></span></div>`).join("")}</div>
<div class="axis"><span>${esc(lab(pts[0]))}</span><span>${esc(lab(pts[pts.length - 1]))}</span></div>`;

  const per = [7, 30, 90, 365].map((p) => `<a href="/admin/demandes/stats?p=${p}" class="${p === jours ? "on" : ""}">${p === 365 ? "12 mois" : p + " jours"}</a>`).join("");
  const sourcesNew = regrouper(of("source"), nomSource);
  const visTot = of("appareil").reduce((a, r) => a + r[1], 0);
  return `<style>
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:12px}.kpi{background:#fff;border-radius:12px;padding:14px 16px;box-shadow:0 2px 10px rgba(7,29,64,.08)}
.kpi b{display:block;font-size:1.8rem;color:#0b2a5b}.kpi span{color:#5b6575;font-size:.9rem}
.chart{display:flex;align-items:flex-end;gap:2px;height:140px;padding-top:6px}.col{flex:1;height:100%;display:flex;align-items:flex-end}.col span{display:block;width:100%;background:#0b2a5b;border-radius:3px 3px 0 0;min-height:1px}.col:hover span{background:#f6c431}
.axis{display:flex;justify-content:space-between;color:#5b6575;font-size:.85rem;margin-top:4px}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px}
.bar{margin:0 0 10px}.bar .l{display:flex;justify-content:space-between;gap:10px}.bar .l b{white-space:nowrap}.bar small{color:#5b6575;font-weight:400}
.bar .t{background:#f1ece0;border-radius:6px;height:8px;margin-top:4px}.bar .t span{display:block;height:8px;background:#f6c431;border-radius:6px}
h2{color:#0b2a5b;font-size:1.1rem;margin:0 0 8px}</style>
<div class="filters"><a href="/admin/demandes">← Demandes</a>${per}</div>
<div class="kpis"><div class="kpi"><b>${nb(tot.visiteurs)}</b><span>visiteurs</span></div><div class="kpi"><b>${nb(tot.vues)}</b><span>pages vues</span></div>
<div class="kpi"><b>${nb(demandes)}</b><span>demandes de réservation</span></div><div class="kpi"><b>${tot.visiteurs ? (Math.round((demandes / tot.visiteurs) * 1000) / 10).toLocaleString("fr-FR") : 0} %</b><span>des visiteurs ont réservé</span></div></div>
<div class="card"><h2>Visiteurs ${jours <= 30 ? "par jour" : jours === 90 ? "par semaine" : "par mois"}</h2>${courbe}</div>
<div class="grid2">
<div class="card"><h2>Pages les plus vues</h2>${barres(of("page").sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => [nomP(k), n]))}</div>
<div class="card"><h2>D'où viennent les visiteurs</h2>${barres(sourcesNew.slice(0, 10), visTot)}</div>
<div class="card"><h2>Pays</h2>${barres(regrouper(of("pays"), nomPays).slice(0, 10), visTot)}</div>
<div class="card"><h2>Appareils</h2>${barres(regrouper(of("appareil"), (k) => APP[k] || k), visTot)}</div>
</div>
<div class="card muted">👤 <b>Vos propres visites ne sont pas comptées</b> : dès qu'un appareil s'est connecté à l'admin, ses visites sur le site sont mises de côté pour ne pas fausser les chiffres. Sur la période : <b>${nb(vuesAdmin)}</b> page${vuesAdmin > 1 ? "s" : ""} vue${vuesAdmin > 1 ? "s" : ""} par les admins (non comptées). Pour vous compter comme un visiteur normal, ouvrez le site en navigation privée ou sur un appareil qui ne s'est jamais connecté à l'admin.<br><small>Dernière visite comptée : ${quand(diag.visite)} · dernier passage d'un admin : ${quand(diag.admin)}${diag.erreur ? ` · ⚠️ dernière erreur (${quand(diag.erreur)}) : ${esc(diag.erreur.valeur)}` : ""}</small></div>
<p class="muted">Comptage anonyme, sans cookie de suivi : un visiteur est compté une fois par jour. Seules les pages réellement affichées dans un navigateur sont comptées : les robots, les scanners et les membres connectés à l'admin ne le sont pas. Statistiques démarrées le ${esc(await premierJour(env))}.</p>
<form method="post" action="/admin/demandes/stats/zero" onsubmit="return confirm('Remettre tous les compteurs de visites à zéro ? Les chiffres actuels seront effacés définitivement (les demandes de réservation ne sont pas touchées).')"><button type="submit" class="del">Remettre les compteurs à zéro</button></form>`;
}
async function premierJour(env) {
  const r = await env.DB.prepare("SELECT MIN(jour) AS j FROM stats_jour").first();
  if (!r || !r.j) return "aujourd'hui (encore aucune visite)";
  return `${+r.j.slice(8)} ${MOIS[+r.j.slice(5, 7) - 1]} ${r.j.slice(0, 4)}`;
}
