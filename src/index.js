// Petit serveur Cloudflare : sert le site et gère la connexion à l'espace admin (GitHub).
// Secrets à définir dans Cloudflare : GITHUB_CLIENT_ID et GITHUB_CLIENT_SECRET
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Redirige vacancespetanqueloisirs.com vers www.vacancespetanqueloisirs.com
    if (url.hostname === "vacancespetanqueloisirs.com") {
      url.hostname = "www.vacancespetanqueloisirs.com";
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === "/api/auth") return auth(url, env);
    if (url.pathname === "/api/callback") return callback(request, url, env);
    return env.ASSETS.fetch(request);
  },
};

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

  const message = `authorization:github:${status}:${JSON.stringify(content)}`;
  const origin = url.origin;
  const html = `<!doctype html><html><body><p>Connexion en cours…</p><script>
(function () {
  function receive(e) {
    if (e.origin !== ${JSON.stringify(origin)}) return;
    window.opener.postMessage(${JSON.stringify(message)}, e.origin);
    window.removeEventListener("message", receive, false);
    setTimeout(function () { window.close(); }, 300);
  }
  window.addEventListener("message", receive, false);
  window.opener.postMessage("authorizing:github", ${JSON.stringify(origin)});
})();
</script></body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Set-Cookie": "vpl_oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
    },
  });
}
