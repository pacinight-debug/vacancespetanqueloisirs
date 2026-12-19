/* Brouillons et prévisualisation de l'espace admin (Vacances Pétanque Loisirs)
   - chaque modification est gardée automatiquement comme brouillon (le site ne change pas tant qu'on ne publie pas) ;
   - en revenant sur une page, le brouillon est repris ;
   - « 👁 Prévisualiser » (à côté de « Publier ») ouvre le vrai site avec les modifications non publiées ;
   - un bandeau en haut signale les brouillons non publiés. */
(function () {
  if (!window.CMS) return;
  var NOMS = {
    "sejours/sejours": ["Séjours", "/#sejours"], "accueil/accueil": ["Page d'accueil", "/"], "accueil/rubriques": ["Galeries photos", "/#hotel"],
    "accueil/infos": ["Infos pratiques", "/#infos"], "pages/contact": ["Page Contact", "/contact"], "pages/mentions": ["Mentions légales", "/mentions-legales"],
    "pages/confidentialite": ["Confidentialité", "/confidentialite"], "pages/hotel": ["Page Hôtel Don Angel", "/hotel"],
    "reglages/reglages": ["Réglages", "/#sejours"], "reglages/chambres": ["Types de chambre", "/#sejours"],
    "pages/infos-pratiques": ["Page Informations pratiques", "/informations-pratiques"], "reglages/modeles_mail": ["Modèles d'e-mails", "/"]
  };
  // La sauvegarde locale de Decap ferait doublon avec nos brouillons : on ne pose pas sa question
  var conf0 = window.confirm;
  window.confirm = function (m) {
    if (/^Une sauvegarde locale a été trouvée/.test(String(m))) return false;
    // « Quitter sans enregistrer ? » : inutile quand le brouillon est déjà gardé
    if (/quitter cette page/i.test(String(m)) && etat.cle && etat.brouillon && !etat.envoi) return true;
    return conf0.apply(window, arguments);
  };

  function api(method, f, data) {
    return fetch("/api/brouillon?f=" + encodeURIComponent(f), { method: method, credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: data ? JSON.stringify({ data: data }) : undefined })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "Erreur " + r.status); return j; }); });
  }
  function cle() { var m = location.hash.match(/^#\/collections\/([^/]+)\/entries\/([^/?#]+)/); return m && NOMS[m[1] + "/" + m[2]] ? m[1] + "/" + m[2] : null; }
  function ctxDe(k) {
    var c = window.vplCtx, e = c && c.entry; if (!e) return null;
    var col = e.collection && (e.collection.get ? e.collection.get("name") : e.collection);
    if (col && e.slug && col + "/" + e.slug !== k) return null;
    return c;
  }
  function donnees(c) { var d = c.entry.data; return d && d.toJS ? d.toJS() : d; }
  function heure(iso) { var d = new Date(iso); return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }) + " à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); }

  /* ---------- Bandeau en haut ---------- */
  var bandeau = document.createElement("div");
  bandeau.id = "vpl-brouillons";
  bandeau.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:10001;background:#f6c431;color:#071d40;font:600 14px system-ui,sans-serif;padding:7px 12px;display:none;align-items:center;gap:8px 12px;flex-wrap:wrap;box-shadow:0 2px 8px rgba(0,0,0,.2)";
  document.body.appendChild(bandeau);
  var st = document.createElement("style");
  st.textContent = "#vpl-brouillons a,#vpl-brouillons button{background:#fff;color:#071d40;border:0;border-radius:999px;padding:4px 11px;font:700 13px system-ui,sans-serif;text-decoration:none;cursor:pointer}" +
    "#vpl-brouillons button.dng{background:#fde2e1;color:#a50e0e}#vpl-brouillons .moi{background:#0b2a5b;color:#fff}" +
    "body.vpl-bb{padding-top:var(--vpl-bb,0px)}body.vpl-bb [class*=AppHeaderContainer],body.vpl-bb [class*=EditorContainer] > [class*=ToolbarContainer]{top:var(--vpl-bb,0px)!important}" +
    ".vpl-save{margin:0 0 0 6px;border:0;border-radius:6px;background:#f6c431;color:#071d40;font:700 14px system-ui,sans-serif;padding:0 14px;height:36px;cursor:pointer;white-space:nowrap}" +
    ".vpl-prev{margin:0 6px;border:0;border-radius:6px;background:#0b2a5b;color:#fff;font:700 14px system-ui,sans-serif;padding:0 14px;height:36px;cursor:pointer;white-space:nowrap}" +
    "[class*=ToolbarSubSectionFirst],[class*=ToolbarSectionMain]{flex-wrap:nowrap!important}" +
    "@media (max-width:1350px){.vpl-lx{display:none}.vpl-save,.vpl-prev{padding:0 10px;font-size:13px}}";
  document.head.appendChild(st);
  var liste = [], etat = { cle: null };
  function afficher() {
    var k = cle(), ici = k && etat.cle === k && etat.brouillon;
    var autres = liste.filter(function (b) { return b.fichier !== k; });
    var h = "";
    if (ici) h += "<span>📝 <b>" + NOMS[k][0] + "</b> : brouillon non publié (enregistré le " + heure(etat.brouillon) + "). Le site affiche encore l'ancienne version.</span>" +
      '<button type="button" data-a="prev">👁 Prévisualiser</button><button type="button" class="dng" data-a="annuler">↩ Annuler le brouillon</button>';
    if (autres.length) h += "<span>📝 " + (ici ? "Autres brouillons" : autres.length > 1 ? autres.length + " brouillons non publiés" : "1 brouillon non publié") + " :</span>" +
      autres.map(function (b) { var p = b.fichier.split("/"); return '<a href="/admin/#/collections/' + p[0] + "/entries/" + p[1] + '">' + (NOMS[b.fichier] || [b.fichier])[0] + "</a>"; }).join("");
    bandeau.innerHTML = h; bandeau.style.display = h ? "flex" : "none";
    var hh = h ? bandeau.offsetHeight : 0;
    document.body.style.setProperty("--vpl-bb", hh + "px"); document.body.classList.toggle("vpl-bb", !!hh);
  }
  function chargerListe() {
    return fetch("/api/brouillons", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : { brouillons: [] }; })
      .then(function (j) { liste = j.brouillons || []; afficher(); }).catch(function () {});
  }
  bandeau.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.a === "prev") previsualiser();
    if (b.dataset.a === "annuler") annuler();
  });

  /* ---------- Enregistrement automatique ---------- */
  function appliquer(c, data) {
    var cur = donnees(c) || {}, cles = {};
    Object.keys(cur).concat(Object.keys(data || {})).forEach(function (x) { cles[x] = 1; });
    c.applyFieldPatch(Object.keys(cles).map(function (x) { return { path: x, value: data[x] === undefined ? null : data[x] }; }));
  }
  function enregistrer(k, data) {
    etat.envoi = true;
    return api("POST", k, data).then(function (j) { etat.brouillon = j.maj; return chargerListe(); })
      .catch(function (e) { console.warn("Brouillon non enregistré", e); }).then(function () { etat.envoi = false; });
  }
  function tic() {
    var k = cle();
    if (!k) { if (etat.cle) { etat = { cle: null }; afficher(); } return; }
    if (etat.cle !== k) { etat = { cle: k, base: null }; afficher(); }
    var c = ctxDe(k); if (!c || etat.charge || etat.envoi) return;
    var data = donnees(c); if (!data) return;
    var txt = JSON.stringify(data);
    if (etat.base === null) {
      // 1re lecture de la page : c'est la version en ligne ; on reprend le brouillon s'il y en a un
      etat.base = txt; etat.dernier = txt; etat.charge = true;
      api("GET", k).then(function (j) {
        if (j.data && JSON.stringify(j.data) !== txt) { appliquer(c, j.data); etat.brouillon = j.maj; etat.dernier = JSON.stringify(j.data); }
        else if (j.data) api("DELETE", k).then(chargerListe);
      }).catch(function () {}).then(function () { etat.charge = false; afficher(); });
      return;
    }
    if (txt === etat.dernier) return;
    etat.dernier = txt;
    if (txt === etat.base) { if (etat.brouillon) { etat.brouillon = null; api("DELETE", k).then(chargerListe); } afficher(); }
    else enregistrer(k, data);
  }
  setInterval(tic, 1500);
  window.addEventListener("hashchange", function () { setTimeout(tic, 50); });

  /* ---------- Actions ---------- */
  function previsualiser() {
    var k = cle(); if (!k) return;
    var page = NOMS[k][1], i = page.indexOf("#"), url = (i < 0 ? page : page.slice(0, i)) + (page.indexOf("?") < 0 ? "?" : "&") + "apercu=1" + (i < 0 ? "" : page.slice(i));
    var w = window.open("about:blank", "vpl-apercu");
    var c = ctxDe(k), data = c && donnees(c);
    var fin = function () { if (w) w.location.href = url; else location.href = url; };
    if (data && JSON.stringify(data) !== etat.base) { etat.dernier = JSON.stringify(data); enregistrer(k, data).then(fin); } else fin();
  }
  function annuler() {
    var k = cle(), c = ctxDe(k); if (!k || !c || etat.base === null) return;
    if (!conf0.call(window, "Annuler le brouillon de « " + NOMS[k][0] + " » ?\n\nLes modifications non publiées seront perdues et la page reviendra à la version en ligne.")) return;
    appliquer(c, JSON.parse(etat.base)); etat.dernier = etat.base; etat.brouillon = null;
    api("DELETE", k).then(chargerListe);
    afficher();
  }
  // Après « Publier » : le brouillon devient la version en ligne
  function publie() {
    var k = cle(); if (!k) return;
    var c = ctxDe(k), data = c && donnees(c);
    if (data) { etat.base = JSON.stringify(data); etat.dernier = etat.base; }
    etat.brouillon = null; api("DELETE", k).then(chargerListe).catch(function () {}); afficher();
  }
  if (CMS.registerEventListener) ["postSave", "postPublish"].forEach(function (n) { try { CMS.registerEventListener({ name: n, handler: publie }); } catch (e) {} });

  // « 💾 Enregistrer sans publier » : garde le brouillon tout de suite (le site ne change pas)
  function sauverMaintenant(b) {
    var k = cle(), c = k && ctxDe(k), data = c && donnees(c); if (!data) return;
    var txt = JSON.stringify(data), ok = function () { b.textContent = "✅ Enregistré"; setTimeout(function () { b.innerHTML = LBL_SAVE; }, 2500); afficher(); };
    if (txt === etat.base) { b.textContent = "Rien à enregistrer"; setTimeout(function () { b.innerHTML = LBL_SAVE; }, 2000); return; }
    etat.dernier = txt; b.textContent = "Enregistrement…"; enregistrer(k, data).then(ok);
  }

  // Sur un écran étroit, « sans publier » est masqué pour que « Publier » reste sur la même ligne
  var LBL_SAVE = '💾 Enregistrer<span class="vpl-lx"> sans publier</span>';
  /* ---------- Boutons « 💾 Enregistrer sans publier » et « 👁 Prévisualiser » à côté de « Publier » ---------- */
  function poserBouton() {
    if (!cle()) return;
    if (document.querySelector(".vpl-prev")) return;
    var pub = [].slice.call(document.querySelectorAll("button,[role=button]")).filter(function (b) {
      return /^Publi(er|é)/.test((b.textContent || "").trim()) && b.getBoundingClientRect().top < 160 && b.offsetParent;
    })[0];
    if (!pub) return;
    var hote = pub.closest("[class*=Dropdown]") || pub;
    var b = document.createElement("button");
    b.type = "button"; b.className = "vpl-prev"; b.textContent = "👁 Prévisualiser";
    b.title = "Voir le site avec vos modifications, avant de publier";
    b.onclick = function (e) { e.preventDefault(); previsualiser(); };
    var sv = document.createElement("button");
    sv.type = "button"; sv.className = "vpl-save"; sv.innerHTML = LBL_SAVE;
    sv.title = "Garder vos modifications en brouillon : le site ne change pas tant que vous ne cliquez pas sur « Publier »";
    sv.onclick = function (e) { e.preventDefault(); sauverMaintenant(sv); };
    hote.parentNode.insertBefore(sv, hote.previousSibling && hote.previousSibling.className === "vpl-prev" ? hote.previousSibling : hote);
    hote.parentNode.insertBefore(b, hote);
  }
  // Decap affiche « Modifications non enregistrées » tant que rien n'est publié : avec un brouillon gardé, on l'indique clairement
  function corrigerStatut() {
    if (!cle() || !etat.brouillon || etat.dernier !== JSON.stringify(donnees(ctxDe(cle()) || { entry: {} }) || null)) return;
    [].slice.call(document.querySelectorAll("header div, header span, [class*=Toolbar] div, [class*=Toolbar] span")).forEach(function (el) {
      if (el.children.length === 0 && /^modifications non enregistrées$/i.test((el.textContent || "").trim())) { el.textContent = "Brouillon enregistré · non publié"; el.style.color = "#8a6d00"; }
    });
  }
  var t1 = null;
  new MutationObserver(function () { clearTimeout(t1); t1 = setTimeout(function () { poserBouton(); corrigerStatut(); }, 200); }).observe(document.body, { childList: true, subtree: true });
  setInterval(corrigerStatut, 1500);
  chargerListe(); setInterval(chargerListe, 60000);
})();

/* Fichiers trop lourds (vidéos) : le site ne peut pas publier un fichier de plus de 25 Mo, on bloque l'envoi tout de suite */
(function () {
  var MAX = 25 * 1000 * 1000;
  function trop(files) { return [].some.call(files || [], function (f) { return f.size > MAX; }); }
  function msg() { alert("Ce fichier fait plus de 25 Mo : il est trop lourd pour le site.\n\nPour une vidéo, mettez-la plutôt sur YouTube (elle peut être « non répertoriée ») et collez son lien dans le champ « Lien YouTube »."); }
  window.addEventListener("change", function (e) {
    var i = e.target; if (!i || i.type !== "file" || !trop(i.files)) return;
    e.stopImmediatePropagation(); e.preventDefault(); i.value = ""; msg();
  }, true);
  window.addEventListener("drop", function (e) {
    if (!e.dataTransfer || !trop(e.dataTransfer.files)) return;
    e.stopImmediatePropagation(); e.preventDefault(); msg();
  }, true);
})();
