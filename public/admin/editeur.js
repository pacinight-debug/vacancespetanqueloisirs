/* Éditeur des séjours plus simple (Vacances Pétanque Loisirs)
   - menu des séjours à gauche (liste déroulante sur téléphone) : un seul séjour affiché à la fois ;
   - champs rangés en blocs repliables (Infos générales, Dates, Formules et tarifs…) ;
   - français et anglais côte à côte, zone d'édition élargie.
   Rien n'est changé dans les données : on ne fait que masquer, regrouper et marquer les champs de Decap. */
(function () {
  if (!window.CMS) return;
  var PAGE = /^#\/collections\/sejours\/entries\/sejours/;
  var GROUPES = [
    ["infos", "📋 Infos générales", ["titre_fr", "titre_en", "actif", "organisateur", "cheque_ordre", "dotation", "id"], true],
    ["dates", "📅 Dates", ["date_debut", "date_fin", "nuits_avant", "nuits_apres"], true],
    ["tarifs", "💶 Formules et tarifs", ["formules"], true],
    ["complet", "🔴 Complet et liste d'attente", ["complet", "complet_auto_actif", "chambres_dispo", "complet_texte_fr", "complet_texte_en"], false],
    ["textes", "📝 Textes de la fiche", ["resume_fr", "resume_en", "description_fr", "description_en", "inclus_fr", "inclus_en", "rubriques"], false],
    ["photo", "🖼️ Photo principale", ["image"], false],
    ["form", "🧩 Formulaire de réservation", ["alerte_fr", "alerte_en", "equipes", "remplacant"], false]
  ];
  // Champs affichés à moitié de largeur (deux par ligne : français | anglais, arrivée | départ…)
  var DEMI = ["titre_fr", "titre_en", "organisateur", "cheque_ordre", "date_debut", "date_fin", "nuits_avant", "nuits_apres",
    "complet_texte_fr", "complet_texte_en", "resume_fr", "resume_en", "description_fr", "description_en", "inclus_fr", "inclus_en", "alerte_fr", "alerte_en"];
  var GRP = {}; GROUPES.forEach(function (g) { g[2].forEach(function (n) { GRP[n] = g[0]; }); });

  var st = document.createElement("style");
  st.textContent =
    "[data-vpl-cache]{display:none!important}" +
    "body.vpl-sej [class*=PreviewPaneContainer]{padding-left:330px!important;padding-right:24px!important}" +
    "body.vpl-sej [class*=ControlPaneContainer]:not([class*=PreviewPaneContainer]){width:auto!important;max-width:1100px!important;margin:0!important;padding:0!important}" +
    "#vpl-side{position:fixed;left:16px;top:calc(var(--vpl-bb,0px) + 82px);bottom:16px;width:290px;z-index:50;background:#fff;border-radius:12px;padding:10px;box-shadow:0 2px 10px rgba(7,29,64,.12);overflow:auto;font:14px system-ui,sans-serif;display:none}" +
    "body.vpl-sej #vpl-side{display:block}#vpl-side h3{margin:4px 8px 8px;font-size:12px;text-transform:uppercase;color:#5b6575;letter-spacing:.04em}" +
    "#vpl-side a{display:block;padding:8px 10px;border-radius:8px;margin-bottom:3px;color:#1b2433;text-decoration:none;cursor:pointer}#vpl-side a b{display:block;font-size:13.5px}#vpl-side a small{color:#5b6575}" +
    "#vpl-side a.on{background:#0b2a5b;color:#fff}#vpl-side a.on small{color:#c8d3ea}#vpl-side a:hover:not(.on){background:#f3f5f9}" +
    "#vpl-side button{width:100%;margin-top:8px;border:0;border-radius:8px;padding:9px;background:#f7f1e5;color:#0b2a5b;font:700 13px system-ui;cursor:pointer}#vpl-side select{display:none}" +
    "[data-vpl-champs]{display:grid!important;grid-template-columns:1fr 1fr;column-gap:16px}[data-vpl-champs]>*{grid-column:1/-1;min-width:0}[data-vpl-champs]>[data-vpl-demi]{grid-column:auto}" +
    ".vpl-grp{grid-column:1/-1;margin:18px 0 6px;padding:12px 14px;border-radius:10px;background:#0b2a5b;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer;user-select:none;display:flex;gap:8px;align-items:center}" +
    ".vpl-grp:first-child{margin-top:4px}.vpl-grp::before{content:'▾';display:inline-block;transition:transform .15s}.vpl-grp.ferme::before{transform:rotate(-90deg)}.vpl-grp.ferme{background:#e9edf5;color:#0b2a5b}" +
    "@media(max-width:800px){body.vpl-sej [class*=PreviewPaneContainer]{padding-left:10px!important;padding-right:10px!important;padding-top:56px!important}" +
    "#vpl-side{left:0;right:0;top:calc(var(--vpl-bb,0px) + 64px);bottom:auto;width:auto;border-radius:0;padding:8px}#vpl-side h3,#vpl-side a,#vpl-side button{display:none!important}" +
    "#vpl-side select{display:block;width:100%;padding:10px;border-radius:10px;border:1.5px solid #0b2a5b;font:600 15px system-ui;background:#fff}[data-vpl-champs]{grid-template-columns:1fr}}";
  document.head.appendChild(st);

  var side = document.createElement("nav"); side.id = "vpl-side"; document.body.appendChild(side);
  var choix = 0; try { choix = +localStorage.getItem("vpl-sej-i") || 0; } catch (e) {}
  var ouverts = {}; try { ouverts = JSON.parse(localStorage.getItem("vpl-sej-grp") || "{}"); } catch (e) {}
  var signature = "";

  function donnees() { var c = window.vplCtx, e = c && c.entry, d = e && e.data; d = d && d.toJS ? d.toJS() : d; return (d && d.sejours) || null; }
  function fr(x) { x = String(x || ""); return x.length >= 10 ? x.slice(8, 10) + "/" + x.slice(5, 7) + "/" + x.slice(0, 4) : ""; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // Séjours de 1er niveau (les listes imbriquées, comme les formules, sont aussi des « SortableListItem »)
  function items() { return [].slice.call(document.querySelectorAll("[class*=SortableListItem]")).filter(function (x) { return !x.parentElement.closest("[class*=SortableListItem]"); }); }

  function menu(list) {
    var sig = JSON.stringify(list.map(function (s) { return [s.titre_fr, s.date_debut, s.actif, s.complet]; })) + choix;
    if (sig === signature) return; signature = sig;
    var etat = function (s) { return s.actif === false ? "masqué" : s.complet ? "🔴 complet" : "🟢 en ligne"; };
    side.innerHTML = "<h3>Séjours</h3>" + list.map(function (s, i) {
      return '<a data-i="' + i + '"' + (i === choix ? ' class="on"' : "") + "><b>" + esc(s.titre_fr || "Nouveau séjour") + "</b><small>" + (fr(s.date_debut) ? fr(s.date_debut) + " · " : "") + etat(s) + "</small></a>";
    }).join("") + '<button type="button" data-add="1">➕ Ajouter un séjour</button><button type="button" data-modele="1">📋 Partir d\'un séjour existant</button>' +
      "<select>" + list.map(function (s, i) { return '<option value="' + i + '"' + (i === choix ? " selected" : "") + ">" + esc((s.titre_fr || "Nouveau séjour") + (fr(s.date_debut) ? " · " + fr(s.date_debut) : "")) + "</option>"; }).join("") + "</select>";
  }
  side.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-i]"), b = e.target.closest("[data-add]");
    if (a) choisir(+a.getAttribute("data-i"));
    if (e.target.closest("[data-modele]")) ouvrirModeles();
    if (b) {
      // Bouton « Ajouter séjour » de Decap : le nouveau séjour arrive à la fin de la liste
      var add = [].slice.call(document.querySelectorAll("button")).filter(function (x) { return /Ajouter s[ée]jour/i.test(x.textContent || ""); })[0];
      if (add) { add.click(); setTimeout(function () { var d = donnees(); if (d) choisir(d.length - 1); }, 400); }
    }
  });
  side.addEventListener("change", function (e) { if (e.target.tagName === "SELECT") choisir(+e.target.value); });
  /* « Partir d'un séjour existant » : copie la fiche d'un séjour archivé ou en cours (sans dates ni réservations) */
  var modal = document.createElement("div"); modal.id = "vpl-modeles"; modal.hidden = true; document.body.appendChild(modal);
  st.textContent += "#vpl-modeles{position:fixed;inset:0;z-index:10050;background:rgba(7,29,64,.45);display:flex;align-items:flex-start;justify-content:center;padding:60px 12px;font:14px system-ui,sans-serif}#vpl-modeles[hidden]{display:none}" +
    "#vpl-modeles .bx{background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:80vh;overflow:auto;padding:16px 18px;box-shadow:0 10px 40px rgba(0,0,0,.3)}#vpl-modeles h2{margin:0 0 4px;font-size:18px;color:#0b2a5b}" +
    "#vpl-modeles p{color:#5b6575;margin:0 0 10px}#vpl-modeles h3{margin:14px 0 6px;font-size:12px;text-transform:uppercase;color:#5b6575}" +
    "#vpl-modeles a{display:block;padding:9px 12px;border:1px solid #e3e7ef;border-radius:10px;margin-bottom:6px;cursor:pointer;color:#1b2433}#vpl-modeles a:hover{background:#f3f5f9;border-color:#0b2a5b}#vpl-modeles a small{display:block;color:#5b6575}" +
    "#vpl-modeles .fermer{float:right;border:0;background:#f7f1e5;border-radius:8px;padding:6px 10px;cursor:pointer;font-weight:700}" +
    "@media(max-width:800px){#vpl-side button[data-modele]{display:none!important}}";
  var modeles = [];
  function ouvrirModeles() {
    var cur = (donnees() || []).map(function (f) { return { t: "en", f: f }; });
    modal.hidden = false;
    modal.innerHTML = '<div class="bx"><button type="button" class="fermer">✕</button><h2>📋 Partir d\'un séjour existant</h2><p>Tout est recopié (titres, formules et prix, textes, photo, équipes…) sauf les dates, l\'identifiant et les chambres disponibles. Le nouveau séjour est créé <b>masqué sur le site</b>.</p><div class="ls">Chargement…</div></div>';
    fetch("/admin/demandes/archives.json", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : { archives: [] }; }).catch(function () { return { archives: [] }; }).then(function (j) {
      var arch = (j.archives || []).map(function (a) { return { t: "ar", f: a.fiche }; });
      modeles = arch.concat(cur);
      var ligne = function (m, i) { return '<a data-m="' + i + '"><b>' + esc(m.f.titre_fr || "Séjour sans titre") + "</b><small>" + (fr(m.f.date_debut) ? fr(m.f.date_debut) + " → " + fr(m.f.date_fin) + " · " : "") + (m.f.formules || []).length + " formule(s)</small></a>"; };
      var h = "";
      if (arch.length) h += "<h3>📦 Séjours archivés</h3>" + modeles.map(function (m, i) { return m.t === "ar" ? ligne(m, i) : ""; }).join("");
      if (cur.length) h += "<h3>Séjours de la liste</h3>" + modeles.map(function (m, i) { return m.t === "en" ? ligne(m, i) : ""; }).join("");
      modal.querySelector(".ls").innerHTML = h || "<p>Aucun séjour.</p>";
    });
  }
  modal.addEventListener("click", function (e) {
    if (e.target === modal || e.target.closest(".fermer")) { modal.hidden = true; return; }
    var a = e.target.closest("[data-m]"); if (!a) return;
    var m = modeles[+a.getAttribute("data-m")], c = window.vplCtx, list = donnees();
    if (!m || !c || !c.applyFieldPatch || !list) return;
    var n = JSON.parse(JSON.stringify(m.f));
    n.id = ""; n.date_debut = ""; n.date_fin = ""; n.actif = false; n.complet = false; n.chambres_dispo = [];
    delete n.pleins; delete n.complet_auto;
    c.applyFieldPatch([{ path: "sejours", value: list.concat([n]) }]);
    modal.hidden = true;
    setTimeout(function () { var d = donnees(); if (d) choisir(d.length - 1); }, 300);
  });
  function choisir(i) { choix = i; try { localStorage.setItem("vpl-sej-i", String(i)); } catch (e) {} signature = ""; appliquer(); window.scrollTo(0, 0); }

  function ranger(item) {
    var lab = item.querySelector('label[for^="titre_fr-field-"]');
    var champs = lab && lab.closest("[class*=ControlContainer]") && lab.closest("[class*=ControlContainer]").parentElement;
    if (!champs) return;
    champs.setAttribute("data-vpl-champs", "1");
    var vu = {};
    [].slice.call(champs.children).forEach(function (c) {
      if (c.classList.contains("vpl-grp")) return;
      var l = c.querySelector(":scope > [class*=ControlTopbar] label, :scope label");
      var nom = l && (l.getAttribute("for") || "").replace(/-field-.*$/, "");
      var g = GRP[nom]; if (!g) return;
      if (DEMI.indexOf(nom) >= 0) c.setAttribute("data-vpl-demi", "1");
      c.setAttribute("data-vpl-g", g);
      // Titre du bloc juste avant le premier champ du bloc
      if (!vu[g]) {
        vu[g] = 1;
        var prev = c.previousElementSibling;
        if (!prev || !prev.classList.contains("vpl-grp") || prev.getAttribute("data-g") !== g) {
          var def = GROUPES.filter(function (x) { return x[0] === g; })[0];
          var h = document.createElement("div"); h.className = "vpl-grp"; h.setAttribute("data-g", g); h.textContent = def[1];
          champs.insertBefore(h, c);
        }
      }
      var ouvert = ouverts[g] != null ? ouverts[g] : GROUPES.filter(function (x) { return x[0] === g; })[0][3];
      if (ouvert) c.removeAttribute("data-vpl-cache"); else c.setAttribute("data-vpl-cache", "1");
    });
    [].slice.call(champs.querySelectorAll(":scope > .vpl-grp")).forEach(function (h) {
      var g = h.getAttribute("data-g"), ouvert = ouverts[g] != null ? ouverts[g] : GROUPES.filter(function (x) { return x[0] === g; })[0][3];
      h.classList.toggle("ferme", !ouvert);
    });
  }
  document.addEventListener("click", function (e) {
    var h = e.target.closest && e.target.closest(".vpl-grp"); if (!h) return;
    var g = h.getAttribute("data-g"); ouverts[g] = h.classList.contains("ferme");
    try { localStorage.setItem("vpl-sej-grp", JSON.stringify(ouverts)); } catch (x) {}
    appliquer();
  });

  // Croix ✕ d'un séjour : on demande confirmation avant de le supprimer
  document.addEventListener("click", function (e) {
    if (!document.body.classList.contains("vpl-sej")) return;
    var b = e.target.closest && e.target.closest("button"); if (!b) return;
    // Seulement la croix de la barre du séjour lui-même (pas « Ajouter rubrique », ni les croix des formules ou rubriques)
    var tb = b.parentElement; if (!tb || !/ListItemTopBar/.test(String(tb.className)) || b !== tb.lastElementChild || b === tb.firstElementChild) return;
    var it = tb.closest("[class*=SortableListItem]"); if (!it || it.parentElement.closest("[class*=SortableListItem]")) return;
    if (it.querySelector("[class*=ListItemTopBar]") !== tb) return;
    var i = items().indexOf(it), list = donnees() || [], s = list[i] || {};
    var nom = s.titre_fr || "Nouveau séjour";
    if (!window.confirm("Supprimer le séjour « " + nom + " »" + (s.date_debut ? " du " + fr(s.date_debut) : "") + " ?\n\nTant que vous ne cliquez pas sur « Publier », le site en ligne ne change pas.")) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    } else { ouvertPour = -1; signature = ""; }
  }, true);

  var ouverture = 0, ouvertPour = -1;
  function appliquer() {
    var ici = PAGE.test(location.hash);
    document.body.classList.toggle("vpl-sej", ici);
    if (!ici) return;
    var list = donnees(); if (!list) return;
    if (choix >= list.length) choix = Math.max(0, list.length - 1);
    menu(list);
    var its = items(); if (!its.length) return;
    its.forEach(function (it, i) { if (i === choix) it.removeAttribute("data-vpl-cache"); else it.setAttribute("data-vpl-cache", "1"); });
    // En-tête « 6 liste des séjours / Ajouter séjour » de Decap : remplacé par le menu
    var bar = its[0].parentElement && its[0].parentElement.parentElement && its[0].parentElement.parentElement.querySelector(":scope > [class*=TopBarContainer]");
    if (bar) bar.setAttribute("data-vpl-cache", "1");
    var it = its[choix]; if (!it) return;
    // Séjour replié : on l'ouvre (un seul clic, pas en boucle)
    // (on regarde le bloc des champs lui-même, pas un champ : nos blocs repliés cachent les champs)
    var lab = it.querySelector('label[for^="titre_fr-field-"]');
    var cc = lab && lab.closest("[class*=ControlContainer]");
    var champs = cc && cc.parentElement;
    var visible = champs && champs.getClientRects().length > 0;
    if (!visible) {
      if (ouvertPour !== choix && Date.now() - ouverture > 1500) {
        var t = it.querySelector("[class*=TopBar] button");
        if (t) { ouverture = Date.now(); ouvertPour = choix; t.click(); }
      }
      return;
    }
    ouvertPour = choix;
    ranger(it);
  }
  var t1 = null;
  new MutationObserver(function () { clearTimeout(t1); t1 = setTimeout(appliquer, 120); }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("hashchange", function () { signature = ""; ouvertPour = -1; setTimeout(appliquer, 50); });
  setInterval(appliquer, 1500);
})();
