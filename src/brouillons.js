// Brouillons de l'espace admin : modifications gardées sans être publiées, et aperçu du site avec ces brouillons.
// Les brouillons sont rangés dans la base D1 (table brouillons) ; le site public n'y a jamais accès.
import { readSession } from "./demandes.js";

// Fichiers modifiables dans l'admin (collection/fichier → fichier de données du site + page d'aperçu)
export const FICHIERS = {
  "sejours/sejours": { data: "/data/sejours.json", nom: "Séjours", page: "/#sejours" },
  "accueil/accueil": { data: "/data/accueil.json", nom: "Page d'accueil", page: "/" },
  "accueil/rubriques": { data: "/data/rubriques.json", nom: "Galeries photos de l'accueil", page: "/#hotel" },
  "accueil/infos": { data: "/data/infos.json", nom: "Infos pratiques", page: "/#infos" },
  "pages/contact": { data: "/data/pages/contact.json", nom: "Page Contact", page: "/contact" },
  "pages/mentions": { data: "/data/pages/mentions.json", nom: "Mentions légales", page: "/mentions-legales" },
  "pages/confidentialite": { data: "/data/pages/confidentialite.json", nom: "Confidentialité", page: "/confidentialite" },
  "pages/hotel": { data: "/data/pages/hotel.json", nom: "Page Hôtel Don Angel", page: "/hotel" },
  "pages/infos-pratiques": { data: "/data/pages/infos-pratiques.json", nom: "Page Informations pratiques", page: "/informations-pratiques" },
  "reglages/reglages": { data: "/data/reglages.json", nom: "Réglages (contact, paiement)", page: "/#sejours" },
  "reglages/chambres": { data: "/data/chambres.json", nom: "Types de chambre", page: "/#sejours" },
  "reglages/modeles_mail": { data: "/data/modeles-mail.json", nom: "Modèles d'e-mails aux clients", page: "/admin/demandes" },
};

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
let pret = false;
async function table(env) {
  if (pret) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS brouillons (fichier TEXT PRIMARY KEY, data TEXT NOT NULL, maj TEXT NOT NULL, par TEXT)").run();
  pret = true;
}

export async function brouillons(request, env, url) {
  const user = await readSession(request, env);
  const site = request.headers.get("Sec-Fetch-Site");
  if (!user || (site && site !== "same-origin" && site !== "none")) return json({ error: "Session expirée : reconnectez-vous." }, 401);
  if (!env.DB) return json({ error: "Base de données non branchée." }, 503);
  await table(env);
  const f = url.searchParams.get("f") || "";

  // Liste des brouillons (bandeau d'alerte)
  if (url.pathname === "/api/brouillons") {
    const { results } = await env.DB.prepare("SELECT fichier, maj, par FROM brouillons ORDER BY maj DESC").all();
    return json({ brouillons: results.filter((r) => FICHIERS[r.fichier]).map((r) => ({ ...r, nom: FICHIERS[r.fichier].nom, page: FICHIERS[r.fichier].page })) });
  }

  // Données du site pour l'aperçu : le brouillon s'il existe, sinon la version en ligne
  if (url.pathname === "/api/apercu") {
    const p = url.searchParams.get("p") || "";
    const cle = Object.keys(FICHIERS).find((k) => FICHIERS[k].data === p);
    if (cle) {
      const r = await env.DB.prepare("SELECT data FROM brouillons WHERE fichier = ?").bind(cle).first();
      if (r) return new Response(r.data, { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Brouillon": "1" } });
    }
    if (!/^\/data\/[a-z0-9/_-]+\.json$/.test(p)) return json({ error: "fichier" }, 400);
    return env.ASSETS.fetch(new Request(url.origin + p));
  }

  if (!FICHIERS[f]) return json({ error: "fichier inconnu" }, 400);
  if (request.method === "GET") {
    const r = await env.DB.prepare("SELECT data, maj, par FROM brouillons WHERE fichier = ?").bind(f).first();
    return r ? json({ data: JSON.parse(r.data), maj: r.maj, par: r.par }) : json({ data: null });
  }
  if (request.method === "DELETE") {
    await env.DB.prepare("DELETE FROM brouillons WHERE fichier = ?").bind(f).run();
    return json({ ok: true });
  }
  if (request.method === "POST" || request.method === "PUT") {
    let b; try { b = await request.json(); } catch { return json({ error: "format" }, 400); }
    const txt = JSON.stringify(b && b.data);
    if (!b || !b.data || typeof b.data !== "object" || txt.length > 900000) return json({ error: "données" }, 400);
    const maj = new Date().toISOString();
    await env.DB.prepare("INSERT INTO brouillons (fichier, data, maj, par) VALUES (?, ?, ?, ?) ON CONFLICT(fichier) DO UPDATE SET data = excluded.data, maj = excluded.maj, par = excluded.par").bind(f, txt, maj, user).run();
    return json({ ok: true, maj, page: FICHIERS[f].page });
  }
  return json({ error: "méthode" }, 405);
}
