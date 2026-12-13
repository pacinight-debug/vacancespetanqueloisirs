// Petit serveur Cloudflare : sert le site, enregistre les demandes (src/demandes.js)
// et gère la connexion à l'espace admin.
// Envoi des e-mails : secret BREVO_API_KEY (Brevo). Base de données : binding DB (D1).
//
// Deux modes de connexion à l'admin :
//  1. E-mail + mot de passe (prioritaire si ces 3 secrets existent dans Cloudflare) :
//     ADMIN_EMAILS   = adresses autorisées, séparées par des virgules
//     ADMIN_PASSWORD = mot de passe de l'admin
//     GITHUB_TOKEN   = jeton GitHub (fine-grained) limité au dépôt du site, droit "Contents: Read and write"
//  2. Sinon, connexion avec un compte GitHub : GITHUB_CLIENT_ID et GITHUB_CLIENT_SECRET
import { brouillons } from "./brouillons.js";
import { creerDemande, adminDemandes, brevoKeepAlive, readSession, makeSession, COOKIE_ADMIN, marquerComplets } from "./demandes.js";
import { aCompter, compter, compterAdmin, noter, purgerStats } from "./stats.js";
import { traduire } from "./traduction.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Redirige vacancespetanqueloisirs.com vers www.vacancespetanqueloisirs.com
    if (url.hostname === "vacancespetanqueloisirs.com") {
      url.hostname = "www.vacancespetanqueloisirs.com";
      return Response.redirect(url.toString(), 301);
    }
    // Brouillons de l'admin et aperçu du site avec les modifications non publiées (session admin obligatoire)
    if (url.pathname === "/api/brouillon" || url.pathname === "/api/brouillons" || url.pathname === "/api/apercu") return brouillons(request, env, url);
    // Page de test des suggestions e-mail / adresse : visible seulement avec la session admin
    if (/^\/reserver-test(\.html|\/)?$/.test(url.pathname) && !(await readSession(request, env))) {
      return new Response(null, { status: 303, headers: { Location: "/admin/demandes?next=/reserver-test", "Cache-Control": "no-store" } });
    }
    if (url.pathname === "/api/demande" && request.method === "POST") return creerDemande(request, env);
    // Liste des séjours : ajoute « Complet » automatiquement quand toutes les chambres disponibles sont payées
    if (url.pathname === "/data/sejours.json" && request.method === "GET") {
      const r = await env.ASSETS.fetch(request);
      if (!r.ok) return r;
      try {
        const data = await r.json();
        if (Array.isArray(data.sejours)) data.sejours = await marquerComplets(env, data.sejours);
        return new Response(JSON.stringify(data), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-cache" } });
      } catch { return env.ASSETS.fetch(request); }
    }
    if (url.pathname.startsWith("/admin/demandes")) {
      return adminDemandes(request, env, url, async (email, password) => {
        const allowed = String(env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
        return Boolean(env.ADMIN_PASSWORD) && allowed.includes(email) && (await sameText(password, String(env.ADMIN_PASSWORD)));
      });
    }
    // Espace admin unique : une seule connexion (e-mail + mot de passe) ouvre séjours, demandes et statistiques
    if (passwordMode(env) && request.method === "GET" && /^\/admin(\/|\/index\.html)?$/.test(url.pathname) && !(await readSession(request, env))) {
      return new Response(null, { status: 303, headers: { Location: "/admin/demandes?next=/admin/", "Cache-Control": "no-store" } });
    }
    // Donne le jeton GitHub à la page /admin (même site seulement) quand la session admin est ouverte
    if (url.pathname === "/api/jeton") {
      const same = !request.headers.get("Sec-Fetch-Site") || request.headers.get("Sec-Fetch-Site") === "same-origin";
      const ok = passwordMode(env) && same && (await readSession(request, env));
      return new Response(ok ? JSON.stringify({ token: env.GITHUB_TOKEN }) : "{}", { status: ok ? 200 : 401, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }
    // Traduction FR → EN pour l'admin (session admin obligatoire)
    if (url.pathname === "/api/traduire" && request.method === "POST") {
      if (!(await readSession(request, env)) || (request.headers.get("Sec-Fetch-Site") && request.headers.get("Sec-Fetch-Site") !== "same-origin")) {
        return new Response(JSON.stringify({ error: "Session expirée : rechargez la page et reconnectez-vous." }), { status: 401, headers: { "Content-Type": "application/json" } });
      }
      return traduire(request, env);
    }
    // Diagnostic : indique seulement quels réglages secrets sont présents (jamais leur valeur)
    if (url.pathname === "/api/etat") {
      const noms = ["ADMIN_EMAILS", "ADMIN_PASSWORD", "GITHUB_TOKEN", "GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET", "BREVO_API_KEY"];
      return new Response(JSON.stringify(Object.fromEntries(noms.map((n) => [n, Boolean(env[n])])), null, 1), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }
    if (url.pathname === "/api/auth") return passwordMode(env) ? loginPage("") : auth(url, env);
    if (url.pathname === "/api/login" && request.method === "POST" && passwordMode(env)) return login(request, env);
    if (url.pathname === "/api/callback") return callback(request, url, env);
    // Statistiques (page admin) : signal de visite envoyé par la page une fois affichée
    if (url.pathname === "/api/v") {
      // Le corps doit être lu AVANT de répondre (sinon Cloudflare refuse de le lire ensuite)
      const k = env.DB ? aCompter(request) : false;
      try {
        if (k === true) { await compter(request, env, await request.text()); await noter(env, "visite", "ok"); }
        else if (k === "admin") { await compterAdmin(env); await noter(env, "admin", "ok"); }
      } catch (e) { console.log("stats", String(e)); await noter(env, "erreur", String(e)); }
      return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    }
    return env.ASSETS.fetch(request);
  },
  // Chaque lundi : petit appel à Brevo pour que la clé ne s'éteigne pas après 90 jours sans envoi
  async scheduled(event, env, ctx) {
    ctx.waitUntil(Promise.all([brevoKeepAlive(env), purgerStats(env).catch(() => {})]));
  },
};

function passwordMode(env) {
  return Boolean(env.ADMIN_PASSWORD && env.ADMIN_EMAILS && env.GITHUB_TOKEN);
}

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function loginPage(error) {
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Connexion admin | VPL</title>
<style>body{font-family:system-ui,sans-serif;background:#0b2a5b;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0}
form{background:#fff;color:#1b2433;padding:28px;border-radius:14px;width:min(360px,90vw);box-shadow:0 8px 24px rgba(0,0,0,.3)}
h1{margin:0 0 16px;font-size:1.3rem;color:#0b2a5b}label{display:block;font-weight:600;margin:12px 0 4px}
input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #ccd;border-radius:8px;font-size:16px}
button{margin-top:18px;width:100%;padding:12px;border:0;border-radius:999px;background:#f6c431;color:#071d40;font-weight:700;font-size:1rem;cursor:pointer}
.err{background:#fde2e1;color:#a50e0e;padding:10px;border-radius:8px;margin-bottom:8px}img{width:70px;display:block;margin:0 auto 10px}
.pw{position:relative;display:block}.pw input{padding-right:46px!important}.pw button{position:absolute;right:4px;top:50%;transform:translateY(-50%);margin:0!important;width:auto!important;background:none!important;border:0;padding:6px 8px!important;font-size:20px!important;line-height:1;cursor:pointer;color:#0b2a5b}</style></head>
<body><form method="post" action="/api/login"><img src="/assets/img/logo.png" alt=""><h1>Espace admin VPL</h1>
${error ? `<div class="err">${esc(error)}</div>` : ""}
<label for="e">E-mail</label><input id="e" name="email" type="email" autocomplete="username" required>
<label for="p">Mot de passe</label><span class="pw"><input id="p" name="password" type="password" autocomplete="current-password" required><button type="button" aria-label="Afficher le mot de passe" title="Afficher / masquer">👁</button></span>
<button type="submit">Se connecter</button></form><script>document.querySelectorAll(".pw button").forEach(function(b){b.onclick=function(){var i=b.previousElementSibling,show=i.type==="password";i.type=show?"text":"password";b.textContent=show?"🙈":"👁";b.setAttribute("aria-label",show?"Masquer le mot de passe":"Afficher le mot de passe");i.focus();};});</script></body></html>`;
  return new Response(html, { status: error ? 401 : 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

async function sameText(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}

async function login(request, env) {
  const form = await request.formData();
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");
  const allowed = String(env.ADMIN_EMAILS).split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  const ok = allowed.includes(email) && (await sameText(password, String(env.ADMIN_PASSWORD)));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 1500)); // ralentit les essais au hasard
    return loginPage("E-mail ou mot de passe incorrect.");
  }
  const res = handshake(new URL(request.url).origin, "success", { token: env.GITHUB_TOKEN, provider: "github" });
  res.headers.append("Set-Cookie", COOKIE_ADMIN(await makeSession(env, email), 604800));
  res.headers.append("Set-Cookie", "vpl_moi=1; Path=/; Secure; SameSite=Lax; Max-Age=31536000"); // les admins ne sont pas comptés dans les statistiques
  return res;
}

function auth(url, env) {
  const state = crypto.randomUUID();
  const gh = new URL("https://github.com/login/oauth/authorize");
  gh.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  gh.searchParams.set("redirect_uri", `${url.origin}/api/callback`);
  gh.searchParams.set("scope", "repo,user");
  gh.searchParams.set("state", state);
  return new Response(null, {
    status: 302,
    headers: {
      Location: gh.toString(),
      "Set-Cookie": `vpl_oauth_state=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    },
  });
}

async function callback(request, url, env) {
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const saved = ((request.headers.get("Cookie") || "").match(/vpl_oauth_state=([^;]+)/) || [])[1];
  let status = "error";
  let content = { error: "Connexion refusée" };

  if (code && state && saved && state === saved) {
    const r = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": "vpl-admin" },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code }),
    });
    const data = await r.json();
    if (data.access_token) {
      status = "success";
      content = { token: data.access_token, provider: "github" };
    } else {
      content = { error: data.error_description || "Échec de la connexion" };
    }
  }

  return handshake(url.origin, status, content);
}

function handshake(origin, status, content) {
  const message = `authorization:github:${status}:${JSON.stringify(content)}`;
  const html = `<!doctype html><html><body><p>Connexion en cours…</p><script>
(function () {
  function receive(e) {
    if (e.origin !== ${JSON.stringify(origin)}) return;
    window.opener.postMessage(${JSON.stringify(message)}, e.origin);
    window.removeEventListener("message", receive, false);
    setTimeout(function () { window.close(); }, 300);
  }
  if (!window.opener) { document.body.innerHTML = "<p>Ouvrez l'espace admin depuis /admin.</p>"; return; }
  window.addEventListener("message", receive, false);
  window.opener.postMessage("authorizing:github", ${JSON.stringify(origin)});
})();
</script></body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Set-Cookie": "vpl_oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
    },
  });
}
