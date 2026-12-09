/* Vacances Pétanque Loisirs — script principal (FR / EN, séjours, formulaire) */
(function () {
  "use strict";

  /* ---------- Textes FR / EN ---------- */
  var T = {
    fr: {
      nav_home: "Accueil", nav_sejours: "Séjours", nav_hotel: "Hôtel", nav_infos: "Infos", nav_contact: "Réserver",
      tagline: "Séjours • Tournois • Convivialité",
      from: "à partir de", per_person: "/ pers.", see: "Voir le séjour", full: "Complet",
      no_sejour: "Aucun séjour n'est ouvert à la réservation pour le moment. Revenez bientôt !",
      from_to: function (a, b) { return "Du " + a + " au " + b; },
      back: "← Tous les séjours", included: "Ce qui est inclus", prices: "Tarifs", per_person_long: "par personne",
      extra_night: "Nuit supplémentaire (arrivée anticipée), par personne",
      not_found: "Ce séjour est introuvable.",
      f_title: "Réserver votre séjour", f_sub: "Remplissez le formulaire, nous vous répondons rapidement.",
      f_sejour: "Séjour souhaité *", f_choose: "— Choisissez un séjour —", f_formule: "Formule *",
      f_early: "Arrivée anticipée", f_early_0: "Non", f_early_1: "1 jour avant", f_early_2: "2 jours avant",
      f_arrival: "Arrivée", f_departure: "Départ", f_nights: "nuits",
      f_people: "Nombre de personnes *", f_rooms: "Nombre de chambres *",
      f_participant: "Participant", f_last: "Nom *", f_first: "Prénom *", f_phone: "Téléphone *",
      f_email: "Adresse e-mail *", f_club: "Club / licence (facultatif)",
      f_msg: "Message (facultatif)", f_msg_ph: "Ex : une chambre double + une individuelle, chambre côté piscine, régime alimentaire…",
      f_consent: "J'accepte que mes informations soient utilisées pour traiter ma demande de réservation.",
      f_total: "Total estimé", f_stay: "Séjour", f_extra: "Nuits supplémentaires",
      f_send: "Envoyer ma demande", f_print: "Imprimer (réservation par chèque)", f_copy: "Copier le récap",
      f_sending: "Envoi en cours…",
      f_ok: function (n) { return "Merci ! Votre demande n° " + n + " a bien été envoyée. Nous revenons vers vous très vite. Un récapitulatif vous est envoyé par e-mail (pensez à vérifier vos spams)."; },
      f_err: "L'envoi a échoué. Réessayez ou écrivez-nous directement à ",
      f_err_fields: "Merci de remplir tous les champs obligatoires (*).",
      f_copied: "Récapitulatif copié !",
      f_dossier: "N° de dossier",
      cheque_title: "Payer par chèque",
      cheque_steps: function (ordre, adr) {
        return ["Imprimez le bulletin.", "Joignez un chèque à l'ordre de <b>" + ordre + "</b>.",
          "Inscrivez le <b>numéro de dossier</b> au dos du chèque.", "Envoyez à : <b>" + adr + "</b>."];
      },
      room_double: "Double", room_individuelle: "Individuelle", room_twin: "Twin (2 lits)", room_type: "Type de chambre",
      org: "Organisé par", dotation: "Dotation", formule_col: "Formule", price_col: "Prix / pers.", night_col: "Nuit sup. / pers.", to_confirm: "à confirmer",
      conditions: "Conditions", c_pay: "Paiement", c_cancel: "Annulation", c_tax: "Taxe de séjour"
    },
    en: {
      nav_home: "Home", nav_sejours: "Holidays", nav_hotel: "Hotel", nav_infos: "Info", nav_contact: "Book",
      tagline: "Holidays • Tournaments • Friendship",
      from: "from", per_person: "/ person", see: "View holiday", full: "Fully booked",
      no_sejour: "No holiday is open for booking at the moment. Check back soon!",
      from_to: function (a, b) { return a + " to " + b; },
      back: "← All holidays", included: "What's included", prices: "Prices", per_person_long: "per person",
      extra_night: "Extra night (early arrival), per person",
      not_found: "This holiday could not be found.",
      f_title: "Book your holiday", f_sub: "Fill in the form and we will get back to you quickly.",
      f_sejour: "Holiday *", f_choose: "— Choose a holiday —", f_formule: "Package *",
      f_early: "Early arrival", f_early_0: "No", f_early_1: "1 day earlier", f_early_2: "2 days earlier",
      f_arrival: "Arrival", f_departure: "Departure", f_nights: "nights",
      f_people: "Number of people *", f_rooms: "Number of rooms *",
      f_participant: "Participant", f_last: "Last name *", f_first: "First name *", f_phone: "Phone *",
      f_email: "Email address *", f_club: "Club / licence (optional)",
      f_msg: "Message (optional)", f_msg_ph: "E.g. one double + one single room, pool-side room, dietary needs…",
      f_consent: "I agree that my details may be used to process my booking request.",
      f_total: "Estimated total", f_stay: "Holiday", f_extra: "Extra nights",
      f_send: "Send my request", f_print: "Print (pay by cheque)", f_copy: "Copy summary",
      f_sending: "Sending…",
      f_ok: function (n) { return "Thank you! Your request no. " + n + " has been sent. We will get back to you very soon. A summary is on its way to your inbox (please check your spam folder)."; },
      f_err: "Sending failed. Please try again or email us at ",
      f_err_fields: "Please fill in all required fields (*).",
      f_copied: "Summary copied!",
      f_dossier: "Booking no.",
      cheque_title: "Pay by cheque",
      cheque_steps: function (ordre, adr) {
        return ["Print the form.", "Enclose a cheque payable to <b>" + ordre + "</b>.",
          "Write the <b>booking number</b> on the back of the cheque.", "Send it to: <b>" + adr + "</b>."];
      },
      room_double: "Double", room_individuelle: "Single", room_twin: "Twin (2 beds)", room_type: "Room type",
      org: "Organised by", dotation: "Prize money", formule_col: "Package", price_col: "Price / person", night_col: "Extra night / person", to_confirm: "to be confirmed",
      conditions: "Terms", c_pay: "Payment", c_cancel: "Cancellation", c_tax: "Tourist tax"
    }
  };

  /* ---------- Langue ---------- */
  var params = new URLSearchParams(location.search);
  var lang = params.get("lang") || localStorage.getItem("vpl_lang") || "fr";
  if (lang !== "en") lang = "fr";
  if (params.get("lang")) localStorage.setItem("vpl_lang", lang);
  function t(k) { return T[lang][k]; }
  function L(obj, field) { return obj[field + "_" + lang] || obj[field + "_fr"] || ""; }
  function setLang(l) { localStorage.setItem("vpl_lang", l); var u = new URL(location.href); u.searchParams.delete("lang"); location.href = u.toString(); }
  document.documentElement.lang = lang;

  function applyStatic() {
    document.querySelectorAll("[data-fr]").forEach(function (el) {
      var v = el.getAttribute("data-" + lang); if (v != null) el.innerHTML = v;
    });
    document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
    document.querySelectorAll(".lang-switch button").forEach(function (b) {
      b.classList.toggle("on", b.dataset.lang === lang);
      b.onclick = function () { setLang(b.dataset.lang); };
    });
    var mt = document.querySelector(".menu-toggle");
    if (mt) mt.onclick = function () { document.querySelector(".nav").classList.toggle("open"); };
  }

  /* ---------- Utilitaires ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmtDate(iso, long) {
    if (!iso) return "";
    var d = new Date(iso + "T12:00:00");
    return d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", long ? { day: "numeric", month: "long", year: "numeric" } : { day: "2-digit", month: "2-digit", year: "numeric" });
  }
  function addDays(iso, n) { var d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  function nights(a, b) { return Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5); }
  function money(n) { return Number(n || 0).toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { style: "currency", currency: "EUR" }); }
  function paras(txt) { return String(txt || "").split(/\n\s*\n/).map(function (p) { return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>"; }).join(""); }
  function minPrice(s) { var p = (s.formules || []).map(function (f) { return Number(f.prix) || 0; }).filter(Boolean); return p.length ? Math.min.apply(null, p) : null; }
  function getJSON(url) { return fetch(url, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); }); }

  function visibleSejours(list) {
    var today = new Date().toISOString().slice(0, 10);
    return (list || []).filter(function (s) { return s.actif !== false && (!s.date_fin || s.date_fin >= today); })
      .sort(function (a, b) { return (a.date_debut || "").localeCompare(b.date_debut || ""); });
  }

  /* ---------- Liste des séjours (accueil) ---------- */
  function renderList(el, sejours) {
    if (!sejours.length) { el.innerHTML = '<div class="empty">' + t("no_sejour") + "</div>"; return; }
    el.innerHTML = sejours.map(function (s) {
      var p = minPrice(s);
      return '<a class="sejour-card" href="/sejour?id=' + encodeURIComponent(s.id) + '">' +
        '<img src="' + esc(s.image || "/assets/img/plage.jpg") + '" alt="" loading="lazy">' +
        '<div class="body">' + (s.complet ? '<span class="badge">' + t("full") + "</span>" : "") +
        (s.organisateur ? '<span class="org">' + t("org") + " " + esc(s.organisateur) + "</span>" : "") +
        "<h3>" + esc(L(s, "titre")) + "</h3>" +
        '<span class="dates">📅 ' + t("from_to")(fmtDate(s.date_debut, true), fmtDate(s.date_fin, true)) + "</span>" +
        "<p>" + esc(L(s, "resume")) + "</p>" +
        (p ? '<div class="price-from">' + t("from") + " <b>" + money(p) + "</b> " + t("per_person") + "</div>" : "") +
        '<span class="btn btn-navy" style="align-self:flex-start;margin-top:8px">' + t("see") + " →</span>" +
        "</div></a>";
    }).join("");
  }

  /* ---------- Détail d'un séjour ---------- */
  function conditionsHTML(cfg) {
    var items = [["c_pay", "paiement"], ["c_cancel", "annulation"], ["c_tax", "taxe"]].filter(function (x) { return cfg[x[1] + "_fr"]; });
    if (!items.length) return "";
    return "<h2>" + t("conditions") + '</h2><ul class="conds">' + items.map(function (x) {
      return "<li><b>" + t(x[0]) + " :</b> " + esc(L(cfg, x[1])) + "</li>";
    }).join("") + "</ul>";
  }

  function renderDetail(el, s, cfg) {
    if (!s) { el.innerHTML = '<div class="empty">' + t("not_found") + ' <a href="/">' + t("back") + "</a></div>"; return; }
    document.title = L(s, "titre") + " | Vacances Pétanque Loisirs";
    var inclus = s["inclus_" + lang] || s.inclus_fr || [];
    var rows = (s.formules || []).map(function (f) {
      return "<tr><td>" + esc(L(f, "libelle")) + "</td><td>" + money(f.prix) + "</td><td>" + (f.prix_nuit_sup ? money(f.prix_nuit_sup) : t("to_confirm")) + "</td></tr>";
    }).join("");
    if (rows) rows = "<thead><tr><th>" + t("formule_col") + "</th><th>" + t("price_col") + "</th><th>" + t("night_col") + "</th></tr></thead><tbody>" + rows + "</tbody>";
    el.innerHTML = '<img src="' + esc(s.image || "/assets/img/plage.jpg") + '" alt="">' +
      '<div class="body">' + (s.complet ? '<span class="badge">' + t("full") + "</span>" : "") +
      "<h1>" + esc(L(s, "titre")) + "</h1>" +
      '<p class="dates">📅 ' + t("from_to")(fmtDate(s.date_debut, true), fmtDate(s.date_fin, true)) + "</p>" +
      '<p class="meta">' + (s.organisateur ? "<span>" + t("org") + " <b>" + esc(s.organisateur) + "</b></span>" : "") +
      (s.dotation ? "<span>🏆 " + t("dotation") + " : <b>" + esc(s.dotation) + "</b></span>" : "") + "</p>" +
      '<div class="desc">' + paras(L(s, "description")) + "</div>" +
      (inclus.length ? "<h2>" + t("included") + '</h2><ul class="checks">' + inclus.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>" : "") +
      (rows ? "<h2>" + t("prices") + '</h2><div class="table-wrap"><table class="tarifs">' + rows + "</table></div>" : "") +
      conditionsHTML(cfg || {}) +
      "</div>";
  }

  /* ---------- Formulaire de réservation ---------- */
  function buildForm(box, sejours, cfg, preselect) {
    var dossier = "VPL-" + new Date().getFullYear() + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    var opts = sejours.filter(function (s) { return !s.complet; }).map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (s.id === preselect ? " selected" : "") + ">" + esc(L(s, "titre")) + "</option>";
    }).join("");

    box.innerHTML =
      '<h2>✉️ <span>' + t("f_title") + "</span></h2>" +
      '<p class="sub">' + t("f_sub") + "</p>" +
      '<form id="resa" novalidate>' +
      '<input type="checkbox" name="botcheck" class="hp" tabindex="-1" autocomplete="off">' +
      "<label>" + t("f_sejour") + '</label><select name="sejour" required><option value="">' + t("f_choose") + "</option>" + opts + "</select>" +
      "<label>" + t("f_formule") + '</label><select name="formule" required></select>' +
      "<label>" + t("f_early") + '</label><div class="choices">' +
      [0, 1, 2].map(function (n) { return '<label><input type="radio" name="anticipee" value="' + n + '"' + (n === 0 ? " checked" : "") + "> " + t("f_early_" + n) + "</label>"; }).join("") +
      "</div>" +
      '<p id="dates-info" style="margin:8px 0 0;color:#dbe4f7"></p>' +
      '<div class="row2"><div><label>' + t("f_people") + '</label><input type="number" name="personnes" min="1" max="40" value="2" required></div>' +
      "<div><label>" + t("f_rooms") + '</label><input type="number" name="chambres" min="1" max="20" value="1" required></div></div>' +
      '<div id="participants"></div>' +
      "<label>" + t("f_email") + '</label><input type="email" name="email" required autocomplete="email">' +
      "<label>" + t("f_club") + '</label><input type="text" name="club">' +
      "<label>" + t("f_msg") + '</label><textarea name="message" placeholder="' + esc(t("f_msg_ph")) + '"></textarea>' +
      '<div id="total" style="background:rgba(255,255,255,.12);border-radius:10px;padding:12px 14px;margin-top:14px"></div>' +
      (cfg["mention_" + lang] ? '<p style="font-size:.92rem;color:#ffe59a">⚠️ ' + esc(cfg["mention_" + lang]) + "</p>" : "") +
      '<label class="consent"><input type="checkbox" name="consentement" required> ' + t("f_consent") + "</label>" +
      '<button type="submit" class="btn btn-yellow">➤ ' + t("f_send") + "</button>" +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
      '<button type="button" id="btn-print" class="btn" style="background:#fff;color:var(--navy);flex:1;margin:0;padding:10px 14px;font-size:.95rem">🖨 ' + t("f_print") + "</button>" +
      '<button type="button" id="btn-copy" class="btn" style="background:#fff;color:var(--navy);margin:0;padding:10px 14px;font-size:.95rem">📋 ' + t("f_copy") + "</button></div>" +
      '<div class="form-msg" id="form-msg"></div>' +
      "</form>" +
      '<div id="cheque-box"></div>';

    var f = box.querySelector("#resa");
    var selS = f.sejour, selF = f.formule;

    function ordre() { var s = cur(); return (s && s.cheque_ordre) || cfg.cheque_ordre || "VPL"; }
    function chequeSteps() { return t("cheque_steps")(esc(ordre()), esc(cfg.cheque_adresse)).map(function (x) { return "<li>" + x + "</li>"; }).join(""); }
    function renderCheque() {
      var cb = box.querySelector("#cheque-box"); if (!cfg.cheque_adresse) { cb.innerHTML = ""; return; }
      cb.innerHTML = '<div style="margin-top:18px;background:rgba(255,255,255,.08);border-radius:10px;padding:12px 16px"><strong>💶 ' + t("cheque_title") + "</strong><ol style='margin:8px 0 0;padding-left:20px'>" + chequeSteps() + "</ol></div>";
    }
    function cur() { return sejours.find(function (s) { return s.id === selS.value; }); }
    function fillFormules() {
      var s = cur();
      selF.innerHTML = s ? (s.formules || []).map(function (fo, i) {
        return '<option value="' + i + '">' + esc(L(fo, "libelle")) + " — " + money(fo.prix) + " " + t("per_person") + "</option>";
      }).join("") : "";
      selF.disabled = !s;
    }
    function syncParticipants() {
      var n = Math.max(1, Math.min(40, parseInt(f.personnes.value, 10) || 1));
      var wrap = box.querySelector("#participants");
      var old = Array.prototype.map.call(wrap.querySelectorAll(".pp"), function (d) {
        return Array.prototype.map.call(d.querySelectorAll("input"), function (i) { return i.value; });
      });
      var h = "";
      for (var i = 0; i < n; i++) {
        var v = old[i] || ["", "", ""];
        h += '<div class="pp" style="border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:4px 12px 12px;margin-top:12px">' +
          "<label>👤 " + t("f_participant") + " " + (i + 1) + "</label>" +
          '<div class="row2"><input name="p' + i + '_nom" placeholder="' + esc(t("f_last")) + '" required value="' + esc(v[0]) + '" autocomplete="' + (i ? "off" : "family-name") + '">' +
          '<input name="p' + i + '_prenom" placeholder="' + esc(t("f_first")) + '" required value="' + esc(v[1]) + '" autocomplete="' + (i ? "off" : "given-name") + '"></div>' +
          '<input name="p' + i + '_tel" type="tel" style="margin-top:8px" placeholder="' + esc(i === 0 ? t("f_phone") : t("f_phone").replace(" *", "")) + '" ' + (i === 0 ? "required" : "") + ' value="' + esc(v[2]) + '" autocomplete="' + (i ? "off" : "tel") + '"></div>';
      }
      wrap.innerHTML = h;
    }
    function compute() {
      var s = cur(); var fo = s && (s.formules || [])[selF.value];
      var early = parseInt((f.querySelector("[name=anticipee]:checked") || {}).value || "0", 10);
      var n = Math.max(1, parseInt(f.personnes.value, 10) || 1);
      var info = box.querySelector("#dates-info"), tot = box.querySelector("#total");
      if (!s || !fo) { info.textContent = ""; tot.innerHTML = "<strong>" + t("f_total") + " : —</strong>"; return null; }
      renderCheque();
      var arr = addDays(s.date_debut, -early), dep = fo.nuits ? addDays(s.date_debut, Number(fo.nuits)) : s.date_fin;
      var nightPrice = Number(fo.prix_nuit_sup) || 0;
      info.textContent = "📅 " + t("f_arrival") + " : " + fmtDate(arr) + " — " + t("f_departure") + " : " + fmtDate(dep) + " (" + nights(arr, dep) + " " + t("f_nights") + ")";
      var base = (Number(fo.prix) || 0) * n, extra = early * nightPrice * n, total = base + extra;
      var extraUnknown = early > 0 && !nightPrice;
      tot.innerHTML = '<strong style="font-size:1.25rem">' + t("f_total") + " : " + money(total) + "</strong><br><small>" +
        t("f_stay") + " : " + money(fo.prix) + " × " + n + " = " + money(base) +
        (extra ? "<br>" + t("f_extra") + " : " + early + " × " + money(nightPrice) + " × " + n + " = " + money(extra) : "") +
        (extraUnknown ? "<br>" + t("f_extra") + " : " + t("to_confirm") : "") +
        "</small><br><small>" + t("f_dossier") + " : <b>" + dossier + "</b></small>";
      return { s: s, fo: fo, early: early, n: n, arr: arr, dep: dep, base: base, extra: extra, total: total, extraUnknown: extraUnknown };
    }
    function recap() {
      var c = compute(); if (!c) return "";
      var lines = [
        t("f_dossier") + " : " + dossier,
        t("f_sejour").replace(" *", "") + " : " + L(c.s, "titre"),
        t("f_formule").replace(" *", "") + " : " + L(c.fo, "libelle") + " (" + money(c.fo.prix) + " " + t("per_person") + ")",
        t("f_early") + " : " + t("f_early_" + c.early),
        t("f_arrival") + " : " + fmtDate(c.arr) + " — " + t("f_departure") + " : " + fmtDate(c.dep) + " (" + nights(c.arr, c.dep) + " " + t("f_nights") + ")",
        t("f_people").replace(" *", "") + " : " + c.n + " — " + t("f_rooms").replace(" *", "") + " : " + f.chambres.value,
        ""
      ];
      for (var i = 0; i < c.n; i++) {
        var nm = f["p" + i + "_nom"], pr = f["p" + i + "_prenom"], te = f["p" + i + "_tel"];
        lines.push(t("f_participant") + " " + (i + 1) + " : " + (pr ? pr.value : "") + " " + (nm ? nm.value.toUpperCase() : "") + (te && te.value ? " — " + te.value : ""));
      }
      lines.push("", "E-mail : " + f.email.value);
      if (f.club.value) lines.push(t("f_club").replace(" (facultatif)", "").replace(" (optional)", "") + " : " + f.club.value);
      if (f.message.value) lines.push("Message : " + f.message.value);
      lines.push("", t("f_total") + " : " + money(c.total) + (c.extra ? " (" + t("f_stay") + " " + money(c.base) + " + " + t("f_extra") + " " + money(c.extra) + ")" : "") + (c.extraUnknown ? " + " + t("f_extra") + " " + t("to_confirm") : ""));
      lines.push(t("org") + " : " + (c.s.organisateur || "VPL") + " — " + t("cheque_title") + " : " + ordre());
      return lines.join("\n");
    }
    function validate() {
      var ok = true;
      f.querySelectorAll("[required]").forEach(function (i) {
        var bad = i.type === "checkbox" ? !i.checked : !String(i.value).trim() || (i.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.value));
        i.style.outline = bad ? "3px solid #ff6b6b" : ""; if (bad) ok = false;
      });
      return ok;
    }
    function msg(cls, html) { var m = box.querySelector("#form-msg"); m.className = "form-msg " + cls; m.innerHTML = html; }

    selS.onchange = function () { fillFormules(); compute(); };
    f.addEventListener("input", function (e) { if (e.target.name === "personnes") syncParticipants(); compute(); });
    f.addEventListener("change", compute);

    box.querySelector("#btn-copy").onclick = function () {
      var txt = recap(); if (!txt) return;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { msg("ok", t("f_copied")); }, function () { window.prompt("", txt); });
    };
    box.querySelector("#btn-print").onclick = function () {
      if (!validate()) { msg("err", t("f_err_fields")); return; }
      var w = window.open("", "_blank");
      w.document.write('<html><head><meta charset="utf-8"><title>' + dossier + "</title>" +
        "<style>body{font-family:Arial,sans-serif;padding:30px;color:#111}h1{color:#0b2a5b}pre{font-size:15px;white-space:pre-wrap;font-family:inherit;line-height:1.6}img{width:90px;float:right}</style></head><body>" +
        '<img src="' + location.origin + '/assets/img/logo.png"><h1>Vacances Pétanque Loisirs</h1><h2>' + t("f_title") + "</h2><pre>" + esc(recap()) + "</pre>" +
        (cfg.cheque_adresse ? "<hr><h3>" + t("cheque_title") + "</h3><ol>" + chequeSteps() + "</ol>" : "") +
        "<p style='margin-top:40px'>Signature :</p><script>window.onload=function(){window.print()}<\/script></body></html>");
      w.document.close();
    };

    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (f.botcheck.checked) return;
      if (!validate()) { msg("err", t("f_err_fields")); return; }
      var c = compute(); var btn = f.querySelector("[type=submit]"); var label = btn.innerHTML;
      btn.disabled = true; btn.innerHTML = t("f_sending");
      var first = f.p0_prenom.value + " " + f.p0_nom.value.toUpperCase();
      var payload = {
        access_key: cfg.web3forms_cle,
        subject: "Nouvelle demande " + dossier + " — " + L(c.s, "titre") + " (" + c.n + " pers.)",
        from_name: "Site Vacances Pétanque Loisirs",
        replyto: f.email.value,
        "N° dossier": dossier,
        "Séjour": c.s.titre_fr + " (" + fmtDate(c.s.date_debut) + ")",
        "Organisateur": c.s.organisateur || "VPL",
        "Chèque à l'ordre de": ordre(),
        "Formule": c.fo.libelle_fr + " — " + c.fo.prix + " € / pers.",
        "Arrivée anticipée": c.early ? c.early + " jour(s)" : "Non",
        "Arrivée": fmtDate(c.arr), "Départ": fmtDate(c.dep),
        "Nombre de personnes": c.n, "Nombre de chambres": f.chambres.value,
        "Contact": first, "Email": f.email.value, "Téléphone": f.p0_tel.value,
        "Total estimé": c.total + " €" + (c.extraUnknown ? " + nuits sup. à confirmer" : ""),
        "Langue du visiteur": lang.toUpperCase(),
        "Récapitulatif complet": recap()
      };
      function fail() {
        var mail = cfg.email_contact || "contact@vacancespetanqueloisirs.com";
        msg("err", t("f_err") + '<a style="color:#fff" href="mailto:' + mail + "?subject=" + encodeURIComponent(dossier) + "&body=" + encodeURIComponent(recap()) + '">' + mail + "</a>");
        btn.disabled = false; btn.innerHTML = label;
      }
      function done(num) { if (num) dossier = num; compute(); msg("ok", t("f_ok")(dossier)); btn.innerHTML = "✔"; }
      function viaWeb3Forms(onFail) { // secours si la base ou l'envoi d'e-mail ne répond pas
        onFail = typeof onFail === "function" ? onFail : fail;
        if (!cfg.web3forms_cle || cfg.web3forms_cle === "A_REMPLACER") return onFail();
        fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) })
          .then(function (r) { return r.json(); })
          .then(function (j) { if (!j.success) throw new Error(j.message); done(); })
          .catch(function () { onFail(); });
      }
      var demande = {
        dossier: dossier, sejour: c.s.id, formule: selF.value, anticipee: c.early, personnes: c.n, chambres: f.chambres.value,
        participants: Array.prototype.map.call(box.querySelectorAll(".pp"), function (d, i) {
          return { nom: f["p" + i + "_nom"].value, prenom: f["p" + i + "_prenom"].value, tel: f["p" + i + "_tel"].value };
        }),
        email: f.email.value, club: f.club.value, message: f.message.value, consentement: f.consentement.checked, langue: lang, botcheck: f.botcheck.checked
      };
      fetch("/api/demande", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(demande) })
        .then(function (r) {
          if (r.status === 503 || r.status === 404 || r.status >= 500) return viaWeb3Forms();
          return r.json().then(function (j) {
            if (j.ok && j.mail === false) { dossier = j.dossier; payload["N° dossier"] = dossier; payload.subject = payload.subject.replace(/VPL-\d{4}-[A-Z0-9]{5}/, dossier); return viaWeb3Forms(function () { done(); }); }
            if (j.ok) return done(j.dossier);
            if (j.error === "champs") { msg("err", t("f_err_fields")); btn.disabled = false; btn.innerHTML = label; return; }
            fail();
          });
        })
        .catch(viaWeb3Forms);
    });

    fillFormules(); syncParticipants(); compute();
  }

  /* ---------- Démarrage ---------- */
  applyStatic();
  var cta = document.querySelector(".mobile-cta"), fb = document.getElementById("form-box");
  if (cta && fb && "IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { cta.style.display = e[0].isIntersecting ? "none" : ""; }).observe(fb);
  }
  var listEl = document.getElementById("sejours-list");
  var detailEl = document.getElementById("sejour-detail");
  var formEl = document.getElementById("form-box");
  if (!listEl && !detailEl && !formEl) return;

  Promise.all([getJSON("/data/sejours.json"), getJSON("/data/reglages.json").catch(function () { return {}; })])
    .then(function (res) {
      var all = visibleSejours(res[0].sejours), cfg = res[1];
      var id = params.get("id");
      if (listEl) renderList(listEl, all);
      if (detailEl) renderDetail(detailEl, all.find(function (s) { return s.id === id; }), cfg);
      var condEl = document.getElementById("conditions");
      if (condEl) condEl.innerHTML = conditionsHTML(cfg);
      if (formEl) buildForm(formEl, all, cfg, id);
    })
    .catch(function (e) { console.error(e); if (listEl) listEl.innerHTML = '<div class="empty">Erreur de chargement.</div>'; });
})();
