/* Vacances Pétanque Loisirs — script principal (FR / EN, accueil, séjours, formulaire de réservation) */
(function () {
  "use strict";

  /* ---------- Textes FR / EN ---------- */
  var T = {
    fr: {
      nav_home: "Accueil", nav_sejours: "Séjours", nav_hotel: "Hôtel", nav_infos: "Infos", nav_contact: "Réserver", nav_contactpage: "Contact",
      tagline: "Séjours pétanque • Concours • Convivialité",
      per_pers: "€/pers.", base_double: "base chambre double", see: "Réserver", ended: "Séjour terminé", ended_short: "Terminé", ended_banner: "Ce séjour est terminé : il n'est plus possible de réserver.", ended_next: "Voir nos prochains séjours", see_ended: "Voir le séjour", see_full: "Réserver en liste d'attente", full: "Complet", wl_send: "➤ Réserver en liste d'attente", wl_opt: "complet, liste d'attente", full_banner: "Ce séjour est complet, mais vous pouvez encore réserver en liste d'attente. L'organisation vous contactera si une place se libère.", wl_form: "Séjour complet : votre demande sera enregistrée en liste d'attente. Ce n'est pas une réservation confirmée.", wl_ok: " Vous êtes inscrit en liste d'attente : l'organisation vous contactera si une place se libère.",
      no_sejour: "Aucun séjour pétanque n'est ouvert à la réservation pour le moment. Revenez bientôt !",
      from_to: function (a, b) { return "Du " + a + " au " + b; },
      days_nights: function (n) { return (n + 1) + " jours / " + n + " nuit" + (n > 1 ? "s" : ""); },
      back: "← Tous les séjours", included: "Ce qui est inclus", prices: "Formules et tarifs",
      not_found: "Ce séjour est introuvable.", org: "Organisé par", dotation: "Dotation",
      formule_col: "Formule", price_col: "Prix / pers.", night_col: "Nuit sup. / pers.*", to_confirm: "à confirmer",
      dispo: "*Sous réserve de disponibilité.", famille: "Chambres familiales disponibles sur demande : contactez-nous.",
      conditions: "Conditions", c_pay: "Paiement", c_cancel: "Annulation", c_tax: "Taxe de séjour",
      gallery: "Voir les photos", close: "Fermer ✕", no_photos: "Les photos arrivent bientôt !",
      /* formulaire */
      s_sejour: "Séjour", s_dates: "Dates d'arrivée et de départ", s_prices: "Formules pour ces dates", s_people: "Voyageurs",
      s_rooms: "Chambres", s_teams: "Composition des équipes", s_contact: "Contact et message",
      lock_hint: "Pour choisir un autre séjour, revenez à l'accueil.", choose: "— Choisissez un séjour —", sejour_label: "Séjour souhaité *",
      dates_hint: "Seules les dates possibles pour ce séjour sont proposées.", arrival: "Arrivée *", departure: "Départ *",
      arr_normal: "Arrivée normale", dep_normal: "Départ normal", n_more: function (n) { return n + " nuit" + (n > 1 ? "s" : "") + " en plus*"; },
      formule: "Formule", choose_dur: "Formule (durée du séjour) *", from_pp: "à partir de", no_after: "Pas de nuit supplémentaire possible après ce séjour.",
      prices_hint: "Prix par personne pour les dates choisies, nuits en plus comprises.",
      room_col: "Chambre", forfait: "Forfait", extra_col: "Nuits en plus*", total_pp: "Total / pers.",
      nb_people: "Nombre de voyageurs *", nb_rooms: "Nombre de chambres *", add_person: "+ Ajouter un voyageur", del_person: "Supprimer ce voyageur", del_person_q: function (nm) { return "Supprimer le voyageur « " + nm + " » et ce qui a été saisi pour lui ?"; }, resume_q: function (j, h) { return "Vous aviez commencé à remplir ce bulletin le " + j + " à " + h + ". Voulez-vous reprendre votre saisie ?"; }, resume_yes: "Reprendre ma saisie", resume_no: "Recommencer", room_for: function (c) { return c === 1 ? "Pour 1 personne seule" : "Pour " + c + " personnes"; }, rooms_range: function (a, b) { return a === b ? "" : "Entre " + a + " et " + b + " chambres pour ce nombre de voyageurs."; }, other_player: "✏️ Autre joueur (saisir le nom)", other_ph: "Prénom et nom du joueur", voyageur: "Voyageur", main_contact: "contact principal",
      last: "Nom *", first: "Prénom *", phone: "Téléphone *", mail_opt: "E-mail *", addr_opt: "Adresse postale *", sup_opt: "Option chambre supérieure", sup_full: "complet pour ce type de chambre", sup_only: "seule la chambre supérieure reste disponible pour ce type", err_full: "Un type de chambre choisi vient d'être complet : merci d'en choisir un autre.", sup_res: "sous réserve de disponibilité", sup_pn: " / nuit", sup_line: "option supérieure", early: "Arrivée anticipée", late: "Départ tardif", nb_more: "Nuits en plus :", arr_on: "arrivée le", dep_on: "départ le", r_dates: "Dates :", r_arr: "arrivée", r_dep: "départ", n_before: function (k) { return "+" + k + " nuit" + (k > 1 ? "s" : "") + " avant"; }, n_after: function (k) { return "+" + k + " nuit" + (k > 1 ? "s" : "") + " après"; }, room_total: "Total chambre :", room_nights: function (k) { return k + " nuit" + (k > 1 ? "s" : "") + " en plus"; },
      rooms_hint: "Nous vous proposons des chambres selon le nombre de voyageurs, ainsi que de créer la composition des chambres.",
      room: "Chambre", places: "place(s)", add_room: "+ Ajouter une chambre", del_this_room: "Supprimer cette chambre", del_room: "− Retirer la dernière",
      too_many: "Trop de personnes : 3 maximum par chambre. Décochez un voyageur ou ajoutez une chambre.", empty_room: "Cochez les voyageurs qui dorment dans cette chambre.", greyed: "Les noms grisés sont déjà dans une autre chambre (les cocher ici les déplace dans cette chambre).", unroomed: function (n) { return n + " voyageur" + (n > 1 ? "s" : "") + " sans chambre : cochez les noms dans les chambres ci-dessous."; }, in_room: function (n) { return "Déjà dans la chambre " + n; },
      not_placed: "Pas encore placé(s) : ", all_placed: "✔ Tout le monde a une chambre.",
      teams_hint: "Facultatif. Formez vos équipes avec les voyageurs inscrits, ou choisissez « Autre joueur » pour écrire le nom d'un joueur qui ne voyage pas avec vous. Une équipe incomplète sera complétée par l'organisation.",
      team: "Équipe", player: "Joueur", sub: "Remplaçant (facultatif)", pick: "— Choisir —", add_team: "+ Ajouter une équipe", del_team: "− Retirer",
      t_doublette: "Doublettes", t_triplette: "Triplettes", t_tm: "Triplettes masculines", t_df: "Doublettes féminines",
      email: "Adresse e-mail de contact *", email_hint: "Le récapitulatif et notre réponse seront envoyés à cette adresse.",
      msg: "Message (facultatif)", msg_ph: "Ex : 2 lits séparés ou 1 grand lit, chambre à côté de celle de M. et Mme…, chambre à un étage bas…",
      consent: "J'accepte que ces informations servent à traiter ma demande de réservation, comme expliqué dans la <a href=\"/confidentialite\" target=\"_blank\">politique de confidentialité</a>. *",
      send: "➤ Envoyer ma demande", print: "🖨 Imprimer le bulletin (chèque)", sending: "Envoi en cours…",
      total: "Total estimé", nights: "nuits", n_voy: "voyageur(s)", n_rooms: "chambre(s)", unplaced: "voyageur(s) sans chambre",
      extra_tc: "nuits en plus : prix à confirmer", ch: "ch.",
      ok: function (n) { return "Merci ! Votre demande n° <b>" + n + "</b> a bien été envoyée. Nous revenons vers vous très vite. Un récapitulatif vous est envoyé par e-mail (pensez à vérifier vos spams)."; },
      err: "L'envoi a échoué. Réessayez ou écrivez-nous directement à ",
      err_fields: "Merci de compléter les champs obligatoires (*) et de placer chaque voyageur dans une chambre.", err_req: "Merci de compléter les champs obligatoires (*), entourés en rouge.", err_unplaced: "Merci de placer chaque voyageur dans une chambre.", err_empty: "Une chambre est vide : cochez ses voyageurs ou supprimez-la avec la 🗑️.", err_over: "Une chambre a trop de personnes (3 maximum).",
      dossier: "N° de dossier", cheque_title: "Payer par chèque",
      cheque_steps: function (ordre, adr) {
        return ["Imprimez le bulletin.", "Joignez un chèque à l'ordre de <b>" + ordre + "</b>.",
          "Inscrivez le <b>numéro de dossier</b> au dos du chèque.", "Envoyez à : <b>" + adr + "</b>."];
      },
      full_msg: "Ce séjour est complet. Écrivez-nous pour être sur liste d'attente : ",
      bulletin: "Bulletin de réservation", signature: "Signature :"
    },
    en: {
      nav_home: "Home", nav_sejours: "Holidays", nav_hotel: "Hotel", nav_infos: "Info", nav_contact: "Book", nav_contactpage: "Contact",
      tagline: "Petanque holidays • Tournaments • Friendship",
      per_pers: "€/person", base_double: "based on a double room", see: "Book", ended: "Holiday over", ended_short: "Over", ended_banner: "This holiday is over: booking is closed.", ended_next: "See our upcoming holidays", see_ended: "See the holiday", see_full: "Join the waiting list", full: "Fully booked", wl_send: "➤ Join the waiting list", wl_opt: "fully booked, waiting list", full_banner: "This holiday is fully booked, but you can still book on the waiting list. The organisers will contact you if a place becomes available.", wl_form: "Fully booked: your request will be recorded on the waiting list. It is not a confirmed booking.", wl_ok: " You are on the waiting list: the organisers will contact you if a place becomes available.",
      no_sejour: "No petanque holiday is open for booking at the moment. Check back soon!",
      from_to: function (a, b) { return a + " to " + b; },
      days_nights: function (n) { return (n + 1) + " days / " + n + " night" + (n > 1 ? "s" : ""); },
      back: "← All holidays", included: "What's included", prices: "Packages and prices",
      not_found: "This holiday could not be found.", org: "Organised by", dotation: "Prize money",
      formule_col: "Package", price_col: "Price / person", night_col: "Extra night / person*", to_confirm: "to be confirmed",
      dispo: "*Subject to availability.", famille: "Family rooms available on request: please contact us.",
      conditions: "Terms", c_pay: "Payment", c_cancel: "Cancellation", c_tax: "Tourist tax",
      gallery: "See the photos", close: "Close ✕", no_photos: "Photos coming soon!",
      s_sejour: "Holiday", s_dates: "Arrival and departure dates", s_prices: "Packages for these dates", s_people: "Travellers",
      s_rooms: "Rooms", s_teams: "Teams", s_contact: "Contact and message",
      lock_hint: "To choose another holiday, go back to the home page.", choose: "— Choose a holiday —", sejour_label: "Holiday *",
      dates_hint: "Only the dates available for this holiday are shown.", arrival: "Arrival *", departure: "Departure *",
      arr_normal: "Normal arrival", dep_normal: "Normal departure", n_more: function (n) { return n + " extra night" + (n > 1 ? "s" : "") + "*"; },
      formule: "Package", choose_dur: "Package (length of stay) *", from_pp: "from", no_after: "No extra night is possible after this holiday.",
      prices_hint: "Price per person for the chosen dates, extra nights included.",
      room_col: "Room", forfait: "Package", extra_col: "Extra nights*", total_pp: "Total / person",
      nb_people: "Number of travellers *", nb_rooms: "Number of rooms *", add_person: "+ Add a traveller", del_person: "Delete this traveller", del_person_q: function (nm) { return "Delete traveller \u201c" + nm + "\u201d and everything entered for them?"; }, resume_q: function (j, h) { return "You started filling in this form on " + j + " at " + h + ". Do you want to pick up where you left off?"; }, resume_yes: "Resume", resume_no: "Start again", room_for: function (c) { return c === 1 ? "For 1 person only" : "For " + c + " people"; }, rooms_range: function (a, b) { return a === b ? "" : "Between " + a + " and " + b + " rooms for this number of travellers."; }, other_player: "✏️ Other player (type the name)", other_ph: "Player's first and last name", voyageur: "Traveller", main_contact: "main contact",
      last: "Last name *", first: "First name *", phone: "Phone *", mail_opt: "Email *", addr_opt: "Postal address *", sup_opt: "Superior room option", sup_full: "fully booked for this room type", sup_only: "only the superior room is still available for this type", err_full: "One of the room types you chose is now fully booked: please choose another one.", sup_res: "subject to availability", sup_pn: " / night", sup_line: "superior option", early: "Early arrival", late: "Late departure", nb_more: "Extra nights:", arr_on: "arrival", dep_on: "departure", r_dates: "Dates:", r_arr: "arrival", r_dep: "departure", n_before: function (k) { return "+" + k + " night" + (k > 1 ? "s" : "") + " before"; }, n_after: function (k) { return "+" + k + " night" + (k > 1 ? "s" : "") + " after"; }, room_total: "Room total:", room_nights: function (k) { return k + " extra night" + (k > 1 ? "s" : ""); },
      rooms_hint: "We suggest rooms based on the number of travellers, and let you set up who shares each room.",
      room: "Room", places: "place(s)", add_room: "+ Add a room", del_this_room: "Delete this room", del_room: "− Remove the last one",
      too_many: "Too many people: 3 maximum per room. Untick a traveller or add a room.", empty_room: "Tick the travellers sleeping in this room.", greyed: "Greyed-out names are already in another room (ticking them here moves them to this room).", unroomed: function (n) { return n + " traveller" + (n > 1 ? "s" : "") + " without a room: tick the names in the rooms below."; }, in_room: function (n) { return "Already in room " + n; },
      not_placed: "Not placed yet: ", all_placed: "✔ Everyone has a room.",
      teams_hint: "Optional. Build your teams with the registered travellers, or pick “Other player” to type the name of a player who is not travelling with you. Incomplete teams will be completed by the organisers.",
      team: "Team", player: "Player", sub: "Substitute (optional)", pick: "— Choose —", add_team: "+ Add a team", del_team: "− Remove",
      t_doublette: "Doubles", t_triplette: "Triples", t_tm: "Men's triples", t_df: "Women's doubles",
      email: "Contact email address *", email_hint: "Your summary and our reply will be sent to this address.",
      msg: "Message (optional)", msg_ph: "E.g. 2 single beds or 1 double bed, room next to Mr and Mrs …'s room, room on a low floor…",
      consent: "I agree that these details may be used to process my booking request, as explained in the <a href=\"/confidentialite\" target=\"_blank\">privacy policy</a>. *",
      send: "➤ Send my request", print: "🖨 Print the booking form (cheque)", sending: "Sending…",
      total: "Estimated total", nights: "nights", n_voy: "traveller(s)", n_rooms: "room(s)", unplaced: "traveller(s) without a room",
      extra_tc: "extra nights: price to be confirmed", ch: "rm",
      ok: function (n) { return "Thank you! Your request no. <b>" + n + "</b> has been sent. We will get back to you very soon. A summary is on its way to your inbox (please check your spam folder)."; },
      err: "Sending failed. Please try again or email us at ",
      err_fields: "Please fill in the required fields (*) and put every traveller in a room.", err_req: "Please fill in the required fields (*), outlined in red.", err_unplaced: "Please put every traveller in a room.", err_empty: "A room is empty: tick its travellers or delete it with the 🗑️.", err_over: "A room has too many people (3 maximum).",
      dossier: "Booking no.", cheque_title: "Pay by cheque",
      cheque_steps: function (ordre, adr) {
        return ["Print the booking form.", "Enclose a cheque payable to <b>" + ordre + "</b>.",
          "Write the <b>booking number</b> on the back of the cheque.", "Send it to: <b>" + adr + "</b>."];
      },
      full_msg: "This holiday is fully booked. Email us to join the waiting list: ",
      bulletin: "Booking form", signature: "Signature:"
    }
  };

  /* ---------- Langue ---------- */
  var params = new URLSearchParams(location.search);
  var ADM = window.VPL_ADMIN || null; // formulaire ouvert depuis l'espace admin (saisie ou modification d'une réservation)
  var lang = ADM ? "fr" : params.get("lang") || localStorage.getItem("vpl_lang") || "fr";
  if (lang !== "en") lang = "fr";
  if (params.get("lang")) localStorage.setItem("vpl_lang", lang);
  function t(k) { return T[lang][k]; }
  function L(obj, field) { return (obj && (obj[field + "_" + lang] || obj[field + "_fr"])) || ""; }
  // Changer de langue : on recharge toujours la page (avec une ancre « #… » dans l'adresse, location.href ne rechargeait pas et faisait juste défiler)
  function setLang(l) {
    if (l === lang) return;
    try { localStorage.setItem("vpl_lang", l); } catch (e) {}
    var u = new URL(location.href); u.searchParams.delete("lang"); if (l !== "fr") u.searchParams.set("lang", l);
    try { if (history.scrollRestoration) history.scrollRestoration = "manual"; } catch (e) {}
    location.replace(u.pathname + u.search);
  }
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
    document.querySelectorAll(".nav a").forEach(function (a) { a.addEventListener("click", function () {
      if (window.innerWidth <= 860 && a.parentNode.classList.contains("has-dd")) return; // « Séjours » ouvre/ferme sa liste dans le menu mobile
      document.querySelector(".nav").classList.remove("open");
    }); });
  }

  /* ---------- Utilitaires ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var LOC = function () { return lang === "en" ? "en-GB" : "fr-FR"; };
  function dt(iso) { return new Date(iso + "T12:00:00"); }
  function fmtDate(iso) { return iso ? dt(iso).toLocaleDateString(LOC(), { day: "2-digit", month: "2-digit", year: "numeric" }) : ""; }
  // « lundi 14 mai » / « lundi 14 mai 2027 »
  function dayLabel(iso, year) { return iso ? String(dt(iso).toLocaleDateString(LOC(), year ? { weekday: "long", day: "numeric", month: "long", year: "numeric" } : { weekday: "long", day: "numeric", month: "long" })).replace(",", "") : ""; }
  function cap1(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  // Dates d'un séjour : une ligne par formule quand il y en a plusieurs (ex. 5 j / 4 n et 4 j / 3 n)
  function rangesOf(s) {
    var ds = durees(s);
    if (ds.length < 2) return [range(s.date_debut, s.date_fin)];
    return ds.slice().reverse().map(function (n) { var r = range(s.date_debut, addDays(s.date_debut, n)); return t("days_nights")(n) + " : " + r.charAt(0).toLowerCase() + r.slice(1); });
  }
  function rangesHTML(s, sep) { return rangesOf(s).map(esc).join(sep || "<br>"); }
  function range(a, b) { var sameYear = a && b && a.slice(0, 4) === b.slice(0, 4); return t("from_to")(dayLabel(a, !sameYear), dayLabel(b, true)); }
  function addDays(iso, n) { var d = dt(iso); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function nights(a, b) { return Math.round((dt(b) - dt(a)) / 864e5); }
  function money(n) { return Number(n || 0).toLocaleString(LOC(), { style: "currency", currency: "EUR", minimumFractionDigits: Number(n) % 1 ? 2 : 0 }); }
  // Aperçu admin (?apercu=1) : les données viennent des brouillons non publiés quand il y en a
  var APERCU = params.get("apercu") === "1";
  function getJSON(url) {
    var u = APERCU && /^\/data\//.test(url) ? "/api/apercu?p=" + encodeURIComponent(url.split("?")[0]) : url;
    return fetch(u, { cache: "no-cache", credentials: "same-origin" }).then(function (r) {
      if (!r.ok && u !== url) return fetch(url, { cache: "no-cache" }).then(function (r2) { if (!r2.ok) throw new Error(url); return r2.json(); });
      if (!r.ok) throw new Error(url); return r.json();
    });
  }
  if (APERCU) {
    var bar = document.createElement("div");
    bar.className = "apercu-bar";
    bar.innerHTML = "<span>👁 <b>Aperçu</b> : modifications non publiées. Les visiteurs voient encore l'ancienne version.</span><button type=\"button\">Fermer l'aperçu</button>";
    document.body.appendChild(bar);
    bar.querySelector("button").onclick = function () { var u = new URL(location.href); u.searchParams.delete("apercu"); location.href = u.pathname + u.search + u.hash; };
    // Les liens internes restent en aperçu
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]"); if (!a || a.target === "_blank") return;
      var u = new URL(a.href, location.href); if (u.origin !== location.origin || /^\/(admin|api)\//.test(u.pathname) || u.searchParams.get("apercu")) return;
      if (u.pathname === location.pathname && u.search === location.search && u.hash) return;
      u.searchParams.set("apercu", "1"); a.href = u.pathname + u.search + u.hash;
    }, true);
  }
  function safeUrl(u) { u = String(u || ""); return /^(https?:\/\/|\/|mailto:|tel:)/i.test(u) ? u : "#"; }

  // Met en valeur le mot « pétanque » dans un texte HTML (hors balises)
  function pet(html) {
    return String(html).replace(/(^|>)([^<]+)/g, function (m, a, txt) {
      return a + txt.replace(/(p[ée]tanque)/gi, '<span class="pet">$1</span>');
    });
  }
  // Petit Markdown : paragraphes, sauts de ligne, **gras**, *italique*, listes, titres, liens
  function inline(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/__(.+?)__/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, "$1<em>$2</em>").replace(/(^|\W)_(?!\s)(.+?)_(?=\W|$)/g, "$1<em>$2</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>").replace(/~~(.+?)~~/g, "<del>$1</del>")
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (m, alt, url) { return '<img class="md-img" loading="lazy" alt="' + alt + '" src="' + esc(safeUrl(url.replace(/&amp;/g, "&"))) + '">'; })
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, txt, url) { return '<a href="' + esc(safeUrl(url.replace(/&amp;/g, "&"))) + '">' + txt + "</a>"; });
  }
  function md(src) {
    var lines = String(src || "").replace(/\r/g, "").replace(/\\\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\\$/gm, "").split("\n");
    var out = [], para = [], list = null;
    function flushP() { if (para.length) { out.push("<p>" + para.map(inline).join("<br>") + "</p>"); para = []; } }
    function flushL() { if (list) { out.push("<" + list.tag + ">" + list.items.map(function (i) { return "<li>" + inline(i) + "</li>"; }).join("") + "</" + list.tag + ">"); list = null; } }
    var table = null;
    function cells(ln) { return ln.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(function (c) { return c.trim(); }); }
    function flushT() {
      if (!table) return;
      var t = table; table = null;
      if (t.rows.length < 2 || !/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(t.rows[1])) { t.rows.forEach(function (r) { para.push(r.trim()); }); flushP(); return; }
      var head = cells(t.rows[0]), al = cells(t.rows[1]).map(function (c) { return /:$/.test(c) ? (/^:/.test(c) ? "center" : "right") : ""; });
      // data-label : intitulé de colonne, affiché devant chaque valeur quand le tableau passe en fiches sur téléphone
      var lab = head.map(function (h) { return inline(h).replace(/<[^>]*>/g, "").trim(); });
      var td = function (tag, c, i) { return "<" + tag + (tag === "td" && lab[i] ? ' data-label="' + lab[i] + '"' : "") + (al[i] ? ' style="text-align:' + al[i] + '"' : "") + ">" + inline(c) + "</" + tag + ">"; };
      var body = t.rows.slice(2).map(function (r) {
        var c = cells(r);
        if (c[0] && c.slice(1).every(function (x) { return !x; })) return '<tr class="md-sec"><th colspan="' + head.length + '">' + inline(c[0]) + "</th></tr>";
        return "<tr>" + head.map(function (_, i) { return td("td", c[i] || "", i); }).join("") + "</tr>";
      }).join("");
      out.push('<div class="md-table"><table><thead><tr>' + head.map(function (h, i) { return td("th", h, i); }).join("") + "</tr></thead><tbody>" + body + "</tbody></table></div>");
    }
    var quoteOpen = false;
    lines.forEach(function (ln) {
      var m;
      if (!/^\s*>/.test(ln)) quoteOpen = false;
      if (/^\s*\|.*\|\s*$/.test(ln)) { flushP(); flushL(); (table = table || { rows: [] }).rows.push(ln); return; }
      flushT();
      if (!ln.trim()) { flushP(); flushL(); return; }
      if ((m = ln.match(/^\s*[-*+•]\s+(.*)$/))) { flushP(); if (!list || list.tag !== "ul") { flushL(); list = { tag: "ul", items: [] }; } list.items.push(m[1]); return; }
      if ((m = ln.match(/^\s*\d+[.)]\s+(.*)$/))) { flushP(); if (!list || list.tag !== "ol") { flushL(); list = { tag: "ol", items: [] }; } list.items.push(m[1]); return; }
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(ln)) { flushP(); flushL(); out.push("<hr>"); return; }
      if ((m = ln.match(/^\s*>\s?(.*)$/))) { flushP(); flushL(); var q = out[out.length - 1]; if (q && /^<blockquote>/.test(q) && quoteOpen) { out[out.length - 1] = q.replace(/<\/blockquote>$/, "<br>" + inline(m[1]) + "</blockquote>"); } else out.push("<blockquote>" + inline(m[1]) + "</blockquote>"); quoteOpen = true; return; }
      if ((m = ln.match(/^(#{1,6})\s+(.*)$/))) { flushP(); flushL(); out.push("<h" + (m[1].length < 3 ? 3 : 4) + ">" + inline(m[2]) + "</h" + (m[1].length < 3 ? 3 : 4) + ">"); return; }
      flushL(); para.push(ln.trim());
    });
    flushT(); flushP(); flushL();
    return pet(out.join(""));
  }

  // Séjours affichés : tous ceux « Visible sur le site » ; un séjour terminé reste affiché (sans réservation) jusqu'à ce que l'admin le retire ou l'archive
  function fini(s) { var today = new Date().toISOString().slice(0, 10); return !!(s && s.date_fin && s.date_fin < today); }
  function visibleSejours(list) {
    var v = (list || []).filter(function (s) { return s.actif !== false; });
    var aVenir = v.filter(function (s) { return !fini(s); }).sort(function (a, b) { return (a.date_debut || "").localeCompare(b.date_debut || ""); });
    var passes = v.filter(fini).sort(function (a, b) { return (b.date_debut || "").localeCompare(a.date_debut || ""); });
    return aVenir.concat(passes);
  }

  /* ---------- Règles de prix (identiques côté serveur) ---------- */
  function durees(s) { var d = []; (s.formules || []).forEach(function (f) { var n = Number(f.nuits); if (n > 0 && d.indexOf(n) < 0) d.push(n); }); return d.sort(function (a, b) { return a - b; }); }
  // Prix « base chambre double » pour chaque durée (de la plus longue à la plus courte)
  function prixBase(s) {
    return durees(s).reverse().map(function (n) {
      var fs = (s.formules || []).filter(function (f) { return Number(f.nuits) === n && Number(f.prix) > 0; });
      var f = fs.find(function (x) { return x.chambre === "double"; });
      return f ? { n: n, prix: Number(f.prix), base: true } : fs.length ? { n: n, prix: Math.min.apply(null, fs.map(function (x) { return Number(x.prix); })), base: false } : null;
    }).filter(Boolean);
  }
  function prixBaseHTML(s, cls) {
    var p = prixBase(s); if (!p.length) return "";
    var allDouble = p.every(function (x) { return x.base; });
    var txt = p.length === 1
      ? "<b>" + money(p[0].prix).replace(/\s?€/, "") + " " + t("per_pers") + "</b>"
      : p.map(function (x) { return t("days_nights")(x.n) + " : <b>" + money(x.prix).replace(/\s?€/, "") + " " + t("per_pers") + "</b>"; }).join("<br>");
    return '<div class="' + cls + '">' + txt + (allDouble ? "<small>" + t("base_double") + "</small>" : "") + "</div>";
  }

  /* ---------- Diaporama du bandeau ---------- */
  function heroSlides(list, duree) {
    var box = $("#hero-slides"), first = $("#hero-img");
    if (!box || !first || !list.length) return;
    first.src = list[0];
    if (list.length < 2) return;
    var imgs = [first], i = 0, timer = null, ms = Math.max(2, Math.min(30, +duree || 5)) * 1000;
    var dots = document.createElement("div"); dots.className = "hero-dots";
    list.forEach(function (src, k) {
      if (k) { var im = document.createElement("img"); im.className = "hero-img"; im.alt = first.alt; im.loading = "lazy"; im.decoding = "async"; im.dataset.src = src; box.appendChild(im); imgs.push(im); }
      var d = document.createElement("button"); d.type = "button"; d.setAttribute("aria-label", "Photo " + (k + 1)); if (!k) d.className = "on";
      d.onclick = function () { show(k); restart(); }; dots.appendChild(d);
    });
    box.appendChild(dots);
    function load(k) { var im = imgs[k]; if (im && im.dataset.src) { im.src = im.dataset.src; im.removeAttribute("data-src"); } }
    function show(k) {
      k = (k + imgs.length) % imgs.length; load(k); load((k + 1) % imgs.length);
      imgs[i].classList.remove("on"); dots.children[i].classList.remove("on");
      i = k; imgs[i].classList.add("on"); dots.children[i].classList.add("on");
    }
    function restart() { clearInterval(timer); if (!document.hidden) timer = setInterval(function () { show(i + 1); }, ms); }
    document.addEventListener("visibilitychange", restart);
    var x0 = null;
    box.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) { show(i + (dx < 0 ? 1 : -1)); restart(); } });
    setTimeout(function () { load(1); }, 1500);
    restart();
  }

  /* ---------- Accueil ---------- */
  function renderHome(acc, rub, inf) {
    if (acc && acc.bandeau) {
      var b = acc.bandeau;
      heroSlides((b.photos && b.photos.length ? b.photos : b.image ? [b.image] : []).filter(Boolean), b.duree);
      if (L(b, "titre")) $("#hero-t1").innerHTML = pet(esc(L(b, "titre")));
      if (L(b, "titre_script")) $("#hero-t2").textContent = L(b, "titre_script");
      if (L(b, "texte")) $("#hero-text").innerHTML = md(L(b, "texte"));
      if (L(b, "bouton")) $("#hero-btn").textContent = L(b, "bouton");
    }
    if (acc && acc.association) {
      var a = acc.association;
      $("#asso-chiffre").textContent = a.chiffre || "";
      $("#asso-label").textContent = L(a, "chiffre");
      $("#asso-titre").innerHTML = pet(esc(L(a, "titre")));
      $("#asso-texte").innerHTML = md(L(a, "texte"));
      if (!a.chiffre && !L(a, "titre")) $("#association").style.display = "none";
    }
    if (acc) {
      if (L(acc, "titre_sejours")) $("#titre-sejours").textContent = L(acc, "titre_sejours");
      $("#points").innerHTML = (acc.points || []).map(function (p) { return "<li>" + pet(esc(p[lang] || p.fr || "")) + "</li>"; }).join("");
    }
    var rubs = (rub && rub.rubriques) || [];
    $("#rubriques").innerHTML = rubs.map(function (r, i) {
      return '<button type="button" class="photo-card" data-g="' + i + '" aria-label="' + esc(L(r, "titre") + " : " + t("gallery")) + '">' +
        '<img src="' + esc(r.image || "/assets/img/plage.jpg") + '" alt="" loading="lazy">' +
        '<div class="label"><strong>' + esc((r.icone ? r.icone + " " : "") + L(r, "titre")) + "</strong><span>" + esc(L(r, "sous_titre")) + '</span><br><span class="more">📷 ' + t("gallery") + " ›</span></div></button>";
    }).join("");
    $("#rubriques").onclick = function (e) { var c = e.target.closest(".photo-card"); if (c) openGallery(rubs[+c.dataset.g]); };
    if (inf) {
      if (L(inf, "titre")) $("#infos-titre").textContent = L(inf, "titre");
      $("#infos-grid").innerHTML = (inf.infos || []).map(function (x) { return '<div class="info-card"><h3>' + esc(L(x, "titre")) + '</h3><div class="md">' + md(L(x, "texte")) + "</div></div>"; }).join("");
    }
  }

  /* ---------- Galerie photos ---------- */
  var gal, big, galPhotos = [], galIdx = 0;
  function openGallery(r) {
    if (!r) return;
    if (!gal) {
      gal = document.createElement("div"); gal.className = "gal"; gal.setAttribute("role", "dialog"); gal.setAttribute("aria-modal", "true");
      big = document.createElement("div"); big.className = "gal-big";
      big.innerHTML = '<img alt=""><div class="cap"></div><button class="prev" aria-label="Précédente">‹</button><button class="next" aria-label="Suivante">›</button><button class="close" aria-label="Fermer">✕</button>';
      document.body.appendChild(gal); document.body.appendChild(big);
      gal.addEventListener("click", function (e) {
        if (e.target === gal || e.target.closest(".gal-x")) return closeGallery();
        var b = e.target.closest("[data-i]"); if (b) showBig(+b.dataset.i);
      });
      big.addEventListener("click", function (e) {
        if (e.target.closest(".prev")) showBig(galIdx - 1); else if (e.target.closest(".next")) showBig(galIdx + 1);
        else if (e.target.closest(".close") || e.target === big) big.classList.remove("open");
      });
      document.addEventListener("keydown", function (e) {
        if (big.classList.contains("open")) { if (e.key === "Escape") big.classList.remove("open"); if (e.key === "ArrowLeft") showBig(galIdx - 1); if (e.key === "ArrowRight") showBig(galIdx + 1); }
        else if (gal.classList.contains("open") && e.key === "Escape") closeGallery();
      });
    }
    galPhotos = (r.photos || []).filter(function (p) { return p && p.image; });
    gal.innerHTML = '<div class="gal-in"><div class="gal-top"><div><h2>' + esc((r.icone ? r.icone + " " : "") + L(r, "titre")) + "</h2>" + (L(r, "texte") ? '<div class="md">' + md(L(r, "texte")) + "</div>" : "") + "</div>" +
      '<button class="gal-x" type="button">' + t("close") + "</button></div>" +
      (galPhotos.length ? '<div class="gal-grid">' + galPhotos.map(function (p, i) { return '<button type="button" data-i="' + i + '"><img src="' + esc(p.image) + '" alt="' + esc(L(p, "legende")) + '" loading="lazy">' + (L(p, "legende") ? "<span>" + esc(L(p, "legende")) + "</span>" : "") + "</button>"; }).join("") + "</div>"
        : '<div class="gal-empty">📷 ' + t("no_photos") + "</div>") + "</div>";
    gal.classList.add("open"); document.body.style.overflow = "hidden"; $(".gal-x", gal).focus();
  }
  function closeGallery() { gal.classList.remove("open"); document.body.style.overflow = ""; }
  function showBig(i) {
    if (!galPhotos.length) return;
    galIdx = (i + galPhotos.length) % galPhotos.length; var p = galPhotos[galIdx];
    $("img", big).src = p.image; $("img", big).alt = L(p, "legende"); $(".cap", big).textContent = (L(p, "legende") ? L(p, "legende") + "  " : "") + "(" + (galIdx + 1) + "/" + galPhotos.length + ")";
    big.classList.add("open");
  }

  /* ---------- Liste des séjours (accueil) ---------- */
  function renderList(el, sejours) {
    if (!sejours.length) { el.innerHTML = '<div class="empty">' + t("no_sejour") + "</div>"; return; }
    el.innerHTML = sejours.map(function (s) {
      var f = fini(s);
      return '<a class="sejour-card' + (f ? " termine" : "") + '" href="/sejour?id=' + encodeURIComponent(s.id) + '">' +
        (f ? '<span class="ruban-complet ruban-fini">' + esc(t("ended_short")) + "</span>" : s.complet ? '<span class="ruban-complet">' + esc(t("full")) + "</span>" : "") +
        '<img src="' + esc(s.image || "/assets/img/plage.jpg") + '" alt="" loading="lazy">' +
        '<div class="body">' +
        (s.organisateur ? '<span class="org">' + t("org") + " " + esc(s.organisateur) + "</span>" : "") +
        "<h3>" + pet(esc(L(s, "titre"))) + "</h3>" +
        '<span class="dates">📅 ' + rangesHTML(s, "<br>📅 ") + "</span>" +
        '<div class="md">' + md(L(s, "resume")) + "</div>" +
        prixBaseHTML(s, "price-from") +
        '<span class="btn ' + (f ? "btn-outline" : "btn-yellow") + '" style="align-self:flex-start;margin-top:8px">' + t(f ? "see_ended" : s.complet ? "see_full" : "see") + " →</span>" +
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
    if (!s) { el.innerHTML = '<div class="body"><div class="empty">' + t("not_found") + ' <a href="/">' + t("back") + "</a></div></div>"; return; }
    document.title = L(s, "titre") + " | Séjour pétanque | Vacances Pétanque Loisirs";
    var inclus = s["inclus_" + lang] || s.inclus_fr || [];
    var rows = (s.formules || []).map(function (f) {
      return "<tr><td>" + esc(L(f, "libelle")) + '</td><td data-label="' + esc(t("price_col")) + '">' + money(f.prix) + '</td><td data-label="' + esc(t("night_col")) + '">' + (f.prix_nuit_sup ? money(f.prix_nuit_sup) + "*" : t("to_confirm")) + "</td></tr>";
    }).join("");
    if (rows) rows = "<thead><tr><th>" + t("formule_col") + "</th><th>" + t("price_col") + "</th><th>" + t("night_col") + "</th></tr></thead><tbody>" + rows + "</tbody>";
    var rubs = (s.rubriques || []).filter(function (r) { return L(r, "titre") || L(r, "texte"); }).map(function (r) {
      return '<div class="rubrique">' + (L(r, "titre") ? "<h2>" + pet(esc(L(r, "titre"))) + "</h2>" : "") + '<div class="md">' + md(L(r, "texte")) + "</div></div>";
    }).join("");
    var f = fini(s);
    el.innerHTML = (f ? '<span class="ruban-complet ruban-fini grand">' + esc(t("ended_short")) + "</span>" : s.complet ? '<span class="ruban-complet grand">' + esc(t("full")) + "</span>" : "") +
      '<img class="cover" src="' + esc(s.image || "/assets/img/plage.jpg") + '" alt="">' +
      '<div class="body">' +
      (f ? '<div class="complet-banner fini-banner">✅ ' + esc(t("ended_banner")) + ' <a href="/#sejours">' + esc(t("ended_next")) + " ›</a></div>" : "") +
      (!f && s.complet ? '<div class="complet-banner">⏳ ' + esc(L(s, "complet_texte") || t("full_banner")) + ' <a href="#reserver">' + esc(t("see_full")) + " ›</a></div>" : "") +
      "<h1>" + pet(esc(L(s, "titre"))) + "</h1>" +
      '<p class="dates">📅 ' + rangesHTML(s, "<br>📅 ") + "</p>" +
      '<p class="meta">' + (s.organisateur ? "<span>" + t("org") + " <b>" + esc(s.organisateur) + "</b></span>" : "") +
      (s.dotation ? "<span>🏆 " + t("dotation") + " : <b>" + esc(s.dotation) + "</b></span>" : "") + "</p>" +
      prixBaseHTML(s, "prix-base") +
      (L(s, "alerte") ? '<p class="alerte">⚠️ ' + esc(L(s, "alerte")) + "</p>" : "") +
      '<div class="detail-cols"><div>' +
      '<div class="desc md">' + md(L(s, "description")) + "</div>" +
      (inclus.length ? "<h2>" + t("included") + '</h2><ul class="checks">' + inclus.map(function (i) { return "<li>" + pet(esc(i)) + "</li>"; }).join("") + "</ul>" : "") +
      rubs + "</div><div>" +
      (rows ? "<h2>" + t("prices") + '</h2><div class="table-wrap"><table class="tarifs">' + rows + '</table></div><p class="tarif-note">' + t("dispo") + "</p>" : "") +
      conditionsHTML(cfg || {}) +
      "</div></div></div>";
    if (f) {
      // Séjour terminé : plus de bulletin de réservation
      var sec = document.getElementById("reserver"); if (sec) sec.hidden = true;
      var cta0 = document.querySelector(".mobile-cta"); if (cta0) cta0.remove();
      document.querySelectorAll('.nav a[href^="/reserver"]').forEach(function (a) { a.href = "/reserver"; });
    } else if (s.complet) {
      var cta = document.querySelector(".mobile-cta"); if (cta) cta.textContent = t("see_full");
      var h2 = document.querySelector("#reserver .section-title span"); if (h2) h2.textContent = t("see_full");
    }
  }

  /* ---------- Formulaire de réservation ---------- */
  function buildForm(box, sejours, cfg, chambres, preselect) {
    var dossier = "VPL-" + new Date().getFullYear() + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    var mailContact = cfg.email_contact || "contact@vacancespetanqueloisirs.com";
    var TYPES = (chambres && chambres.types && chambres.types.length) ? chambres.types : [
      { code: "individuelle", nom_fr: "Individuelle", nom_en: "Single", capacite: 1 }, { code: "double", nom_fr: "Double", nom_en: "Double", capacite: 2 },
      { code: "twin", nom_fr: "Twin (2 lits)", nom_en: "Twin (2 beds)", capacite: 2 }, { code: "triple", nom_fr: "Triple", nom_en: "Triple", capacite: 3 }];
    function tinfo(code) { return TYPES.find(function (x) { return x.code === code; }) || { code: code, nom_fr: code, capacite: 2 }; }
    function tname(code) { return L(tinfo(code), "nom") || code; }
    function capa(code) { return Number(tinfo(code).capacite) || 2; }

    // Les séjours complets restent réservables, en liste d'attente
    var open = sejours.slice();
    var locked = preselect ? sejours.find(function (s) { return s.id === preselect; }) : null;
    if (preselect && !locked) { box.innerHTML = ""; return; }
    if (!open.length) { box.innerHTML = '<div class="empty">' + t("no_sejour") + "</div>"; return; }

    var st = { s: null, arr: "", dep: "", people: [], rooms: [], teams: {} };
    function n() { return st.people.length; }

    box.innerHTML = '<div class="resa"><form id="resa" novalidate>' +
      '<input type="checkbox" name="botcheck" class="hp" tabindex="-1" autocomplete="off">' +
      '<section class="step"><h3><span class="n">1</span>' + t("s_sejour") + "</h3>" +
      (locked ? '<div class="lock"><div>' + esc(L(locked, "titre")) + "<small>" + rangesHTML(locked) + "</small></div></div>"
        : '<label class="l" for="r-sej">' + t("sejour_label") + '</label><select id="r-sej"><option value="">' + t("choose") + "</option>" +
          open.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(L(s, "titre")) + " (" + fmtDate(s.date_debut) + ")" + (s.complet ? " — " + t("wl_opt") : "") + "</option>"; }).join("") + "</select>") +
      "</section>" +
      '<div id="r-steps" hidden>' +
      '<section class="step"><h3><span class="n">2</span>' + t("s_dates") + '</h3><p class="hint">' + t("dates_hint") + "</p>" +
      '<div id="r-durw"><label class="l">' + t("choose_dur") + '</label><div class="opts" id="r-dur"></div></div>' +
      '<label class="l">' + t("arrival") + '</label><div class="opts" id="r-arr"></div>' +
      '<label class="l">' + t("departure") + '</label><div class="opts" id="r-dep"></div><div id="r-dnote"></div></section>' +
      '<section class="step"><h3><span class="n">3</span>' + t("s_prices") + '</h3><p class="hint">' + t("prices_hint") + "</p>" +
      '<div class="table-wrap"><table><thead><tr><th>' + t("room_col") + '</th><th class="r">' + t("forfait") + '</th><th class="r">' + t("extra_col") + '</th><th class="r">' + t("total_pp") + '</th></tr></thead><tbody id="r-prices"></tbody></table></div><p class="hint" style="margin-top:6px">' + t("famille") + '<br>' + t("dispo") + "</p></section>" +
      '<section class="step"><h3><span class="n">4</span>' + t("s_people") + "</h3>" +
      '<div class="cpts"><div class="cpt"><label class="l" for="r-nb">👥 ' + t("nb_people") + '</label><div class="cpt-r"><button type="button" class="cpt-b" data-pas="r-nb" data-d="-1" aria-label="−1">−</button><input id="r-nb" type="number" min="1" max="20" value="2" inputmode="numeric"><button type="button" class="cpt-b" data-pas="r-nb" data-d="1" aria-label="+1">+</button></div></div>' +
      '<div class="cpt"><label class="l" for="r-nbch">🛏️ ' + t("nb_rooms") + '</label><div class="cpt-r"><button type="button" class="cpt-b" data-pas="r-nbch" data-d="-1" aria-label="−1">−</button><input id="r-nbch" type="number" min="1" max="20" value="1" inputmode="numeric"><button type="button" class="cpt-b" data-pas="r-nbch" data-d="1" aria-label="+1">+</button></div></div></div><p class="hint" id="r-nbch-h"></p><div id="r-people"></div>' +
      '<div class="btns"><button type="button" class="b2" id="r-addp">' + t("add_person") + '</button></div></section>' +
      '<section class="step"><h3><span class="n">5</span>' + t("s_rooms") + '</h3><p class="hint">' + t("rooms_hint") + '</p><div id="r-rcount"></div><div id="r-rooms"></div>' +
      '<div class="btns"><button type="button" class="b2" id="r-add">' + t("add_room") + '</button></div><div id="r-rmsg"></div></section>' +
      '<section class="step" id="r-tstep"><h3><span class="n">6</span>' + t("s_teams") + '</h3><p class="hint">' + t("teams_hint") + '</p><div id="r-teams"></div></section>' +
      '<section class="step"><h3><span class="n" id="r-lastn">7</span>' + t("s_contact") + "</h3>" +
      '<label class="l" for="r-mail">' + (ADM ? "Adresse e-mail de contact (facultatif)" : t("email")) + '</label><input id="r-mail" type="email" autocomplete="email" placeholder="exemple@mail.fr"><p class="hint">' + t("email_hint") + "</p>" +
      '<label class="l" for="r-msg">' + t("msg") + '</label><textarea id="r-msg" rows="3" placeholder="' + esc(t("msg_ph")) + '"></textarea>' +
      (ADM ? '<div class="adm-box"><h4>🔒 Réservé à l\'admin</h4><div class="grid2"><div><label class="l" for="r-statut">Statut</label><select id="r-statut">' +
          [["nouvelle", "🟡 Nouvelle"], ["contactee", "🔵 Contactée"], ["payee", "🟢 Payée"], ["offerte", "🎁 Offerte (0 €)"], ["annulee", "⚪ Annulée"]].map(function (x) { return '<option value="' + x[0] + '">' + x[1] + "</option>"; }).join("") + "</select></div>" +
          '<div><label class="l" for="r-orig">Origine de la réservation</label><select id="r-orig">' + (ADM.edit && !ADM.edit.origine ? ["Site internet"] : []).concat(["Téléphone", "Bulletin papier", "Sur place", "E-mail", "Autre"]).map(function (x) { return "<option>" + x + "</option>"; }).join("") + "</select></div></div>" +
          // Geste commercial : remise en € ou en %, avec un motif (le statut « Offerte » met tout le séjour à 0 €)
          '<div class="grid2"><div><label class="l" for="r-rem">Remise (facultatif)</label><div style="display:flex;gap:8px"><input id="r-rem" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0" style="flex:1"><select id="r-remu" style="width:auto"><option value="eur">€</option><option value="pct">%</option></select></div></div>' +
          '<div><label class="l" for="r-remm">Motif de la remise</label><input id="r-remm" maxlength="120" placeholder="Ex : gagnant du concours, partenaire…"></div></div>' +
          '<label class="l" for="r-note">Note interne (non visible par le client)</label><textarea id="r-note" rows="2" placeholder="Ex : chèque reçu le…"></textarea>' +
          '<label class="l consent"><input type="checkbox" id="r-sendmail"> Envoyer le récapitulatif par e-mail au client</label><input type="checkbox" id="r-ok" checked hidden></div>'
        : '<label class="l consent"><input type="checkbox" id="r-ok"> ' + t("consent") + "</label>") +
      '<div class="btns"><button class="b1" type="submit">' + (ADM ? "💾 Enregistrer la réservation" : t("send")) + '</button><button class="b2" type="button" id="r-print">' + t("print") + "</button></div>" +
      '<div class="form-msg" id="r-fmsg"></div><div id="r-cheque"></div></section>' +
      "</div></form>" +
      '<aside class="ticket" aria-live="polite"><h3>' + t("total") + '</h3><div class="tot" id="r-tot">—</div><div class="sum" id="r-sum"></div><ul id="r-lines"></ul>' +
      (L(cfg, "mention") ? '<p class="mention">⚠️ ' + esc(L(cfg, "mention")) + "</p>" : "") + "</aside></div>";

    var f = $("#resa", box);
    // Sur téléphone, l'encart « Total estimé » se place juste avant la dernière étape (contact et envoi) pour contrôler avant d'envoyer
    (function () {
      var aside = $(".ticket", box), contact = $("#r-mail", box).closest("section"), resaEl = $(".resa", box);
      if (!aside || !contact || !window.matchMedia) return;
      var mq = window.matchMedia("(max-width:900px)");
      function place() { if (mq.matches) { if (aside.nextElementSibling !== contact) contact.parentNode.insertBefore(aside, contact); } else if (aside.parentNode !== resaEl) resaEl.appendChild(aside); }
      place(); if (mq.addEventListener) mq.addEventListener("change", place); else if (mq.addListener) mq.addListener(place);
    })();

    /* --- calculs --- */
    function durs() { return durees(st.s); }
    function maxN() { var d = durs(); return d[d.length - 1] || 0; }
    function endDate() { return addDays(st.s.date_debut, maxN()); }
    function calc() {
      var s = st.s, d1 = s.date_debut, end = endDate();
      var before = Math.max(0, nights(st.arr, d1)), dur, after = 0;
      if (st.dep <= end) dur = nights(d1, st.dep); else { dur = maxN(); after = nights(end, st.dep); }
      return { before: before, after: after, extra: before + after, dur: dur };
    }
    function fo(type) { var c = calc(); return (st.s.formules || []).find(function (x) { return Number(x.nuits) === c.dur && x.chambre === type; }); }
    function types() {
      var c = calc(), codes = [];
      (st.s.formules || []).forEach(function (x) { if (Number(x.nuits) === c.dur && codes.indexOf(x.chambre) < 0) codes.push(x.chambre); });
      var order = TYPES.map(function (x) { return x.code; });
      return codes.sort(function (a, b) { return (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99; });
    }
    function perPerson(type) { var x = fo(type), c = calc(); if (!x) return null; return Number(x.prix) + c.extra * (Number(x.prix_nuit_sup) || 0); }
    function extraUnknown(type) { var x = fo(type); return calc().extra > 0 && x && !Number(x.prix_nuit_sup); }

    function autoRooms(cnt) {
      var A = types(), has = function (x) { return A.indexOf(x) >= 0; }, rooms = [], rem = cnt || n(), idx = 0;
      // Le nombre et le type de chambres sont proposés ; les voyageurs ne sont pas cochés d'avance (le client les place lui-même)
      function push(ty, k) { idx += k; rooms.push({ t: ty, occ: [] }); rem -= k; }
      if (!A.length) return [];
      if (rem === 1) push(has("individuelle") ? "individuelle" : A[0], 1);
      while (rem > 0) {
        if (rem === 3 && has("triple")) push("triple", 3);
        else if (rem >= 2 && has("double")) push("double", 2);
        else if (rem >= 2 && has("twin")) push("twin", 2);
        else if (rem >= 3 && has("triple")) push("triple", 3);
        else if (has("individuelle")) push("individuelle", 1);
        else push(A[0], Math.min(rem, capa(A[0])));
      }
      return rooms;
    }
    // Nombre de chambres choisi par le client : on répartit les voyageurs le plus équitablement possible
    function roomRange() {
      var A = types(), mc = 1; A.forEach(function (x) { mc = Math.max(mc, capa(x)); });
      return [Math.max(1, Math.ceil(n() / mc)), Math.max(1, n())];
    }
    function autoRoomsK(k) {
      var A = types(), has = function (x) { return A.indexOf(x) >= 0; }, rg = roomRange(), rooms = [], idx = 0;
      if (!A.length) return [];
      k = Math.max(rg[0], Math.min(rg[1], k));
      var base = Math.floor(n() / k), extra = n() % k;
      for (var r = 0; r < k; r++) {
        var size = base + (r < extra ? 1 : 0), occ = [];
        idx += size;
        var ty = size === 1 ? (has("individuelle") ? "individuelle" : A[0]) : size === 2 ? (has("double") ? "double" : has("twin") ? "twin" : A[0]) : (has("triple") ? "triple" : A[0]);
        rooms.push({ t: ty, occ: occ });
      }
      return rooms;
    }
    function syncNbch() {
      var el = $("#r-nbch", box), rg = roomRange();
      el.min = rg[0]; el.max = Math.max(rg[1], st.rooms.length); if (document.activeElement !== el) el.value = st.rooms.length || rg[0];
      var h = t("rooms_range")(rg[0], rg[1]); $("#r-nbch-h", box).textContent = h; $("#r-nbch-h", box).hidden = !h;
    }
    // Types proposés pour une chambre : une personne seule → individuelle uniquement ; sinon assez de places
    // Stock de chambres (admin) : variante pleine = réservations payées ≥ chambres disponibles
    function plein(ty, sup) { return !ADM && !(st.s && st.s.complet) && (st.s && st.s.pleins || []).indexOf(ty + "|" + (sup ? 1 : 0)) >= 0; }
    function typePlein(ty) { return plein(ty, 0) && plein(ty, 1); }
    function allowed(r) {
      var A = types().filter(function (x) { return !typePlein(x); }), k = r.occ.length;
      if (k === 1 && A.indexOf("individuelle") >= 0) return ["individuelle"];
      // Type adapté au nombre de personnes cochées : 2 → double/twin (pas de triple), 3 → triple…
      if (k === 0) return A;
      var mx = 0; A.forEach(function (x) { mx = Math.max(mx, capa(x)); });
      if (k > mx) return []; // trop de monde pour n'importe quelle chambre : tout est grisé
      var exact = A.filter(function (x) { return capa(x) === k; });
      if (k >= 2 && exact.length) return exact;
      var ok = A.filter(function (x) { return capa(x) >= Math.max(k, 2) || (k === 0 && x !== "individuelle"); });
      return ok.length ? ok : A;
    }
    function fixRoomTypes() {
      st.rooms.forEach(function (r) { var a = allowed(r); if (a.length && a.indexOf(r.t) < 0) r.t = a[0]; });
    }
    function names() { return st.people.map(function (p, i) { return (p.prenom || p.nom) ? (p.prenom + " " + p.nom).trim() : t("voyageur") + " " + (i + 1); }); }

    /* --- séjour --- */
    function setSejour(s) {
      st.s = s; $("#r-steps", box).hidden = !s; if (!s) { renderTicket(); return; }
      st.dur = maxN(); st.arr = s.date_debut; st.dep = endDate(); st.teams = {};
      majAttente();
      renderDates(); syncPeople(); st.rooms = autoRooms(); render(); proposerReprise();
    }

    // Séjour complet : bandeau dans le formulaire et bouton « Réserver en liste d'attente »
    function majAttente() {
      var wl = !!(st.s && st.s.complet && !ADM), old = $(".wl-note", box); if (old) old.remove();
      var btn = $("#resa [type=submit]", box); if (btn && !ADM) btn.innerHTML = wl ? t("wl_send") : t("send");
      if (wl) { var nt = document.createElement("div"); nt.className = "wl-note"; nt.textContent = "⏳ " + t("wl_form"); var sp = $("#r-steps", box); sp.parentNode.insertBefore(nt, sp); }
    }
    /* --- sauvegarde du bulletin dans le navigateur du client (7 jours, effacée à l'envoi) --- */
    var SAUV_JOURS = 7, enAttente = false, tSauv = null;
    function cleSauv() { return "vpl_bulletin_" + (st.s ? st.s.id : ""); }
    function lireSauv() {
      if (ADM || !st.s) return null;
      try { var d = JSON.parse(localStorage.getItem(cleSauv()) || "null"); if (!d || Date.now() - d.t > SAUV_JOURS * 864e5) { localStorage.removeItem(cleSauv()); return null; } return d; } catch (e) { return null; }
    }
    function sauver() {
      if (ADM || !st.s || enAttente) return;
      clearTimeout(tSauv);
      tSauv = setTimeout(ecrireSauv, 300);
    }
    // Si le client quitte la page ou actualise juste après une modification, on enregistre tout de suite
    window.addEventListener("pagehide", function () { if (tSauv) { clearTimeout(tSauv); ecrireSauv(); } });
    function ecrireSauv() {
        tSauv = null; if (ADM || !st.s) return;
        if (enAttente) return; // une saisie précédente attend « Reprendre / Recommencer » : on n'y touche pas
        var rempli = st.people.some(function (p) { return p.nom || p.prenom || p.tel || p.email; }) || st.rooms.some(function (r) { return r.occ.length; }) || $("#r-mail", box).value.trim() || $("#r-msg", box).value.trim();
        try {
          if (!rempli) { localStorage.removeItem(cleSauv()); return; }
          localStorage.setItem(cleSauv(), JSON.stringify({ t: Date.now(), dur: st.dur, arr: st.arr, dep: st.dep, people: st.people, rooms: st.rooms, teams: st.teams, mail: $("#r-mail", box).value, msg: $("#r-msg", box).value }));
        } catch (e) {}
    }
    function effacerSauv() { clearTimeout(tSauv); tSauv = null; try { localStorage.removeItem(cleSauv()); } catch (e) {} }
    function proposerReprise() {
      var d = lireSauv(), old = $(".reprise", box); if (old) old.remove();
      if (!d) return;
      enAttente = true; clearTimeout(tSauv);
      var bar = document.createElement("div"); bar.className = "reprise";
      var quand = new Date(d.t), jour = quand.toLocaleDateString(LOC(), { day: "numeric", month: "long" }), h = quand.toLocaleTimeString(LOC(), { hour: "2-digit", minute: "2-digit" });
      bar.innerHTML = "<span>📝 " + esc(t("resume_q")(jour, h)) + '</span><span class="btns"><button type="button" class="b1" data-rep="1">' + t("resume_yes") + '</button><button type="button" class="b2" data-rep="0">' + t("resume_no") + "</button></span>";
      var first = $("#resa .step", box); first.parentNode.insertBefore(bar, first);
      bar.onclick = function (e) {
        var b = e.target.closest("[data-rep]"); if (!b) return;
        bar.remove(); enAttente = false;
        if (b.dataset.rep === "1") reprendre(d); else { effacerSauv(); }
      };
    }
    function reprendre(d) {
      var ds = durs();
      if (d.dur && ds.indexOf(d.dur) >= 0) st.dur = d.dur;
      if (d.arr) st.arr = d.arr; if (d.dep) st.dep = d.dep;
      renderDates();
      if (d.people && d.people.length) { $("#r-nb", box).value = d.people.length; st.people = d.people; syncPeople(); }
      if (d.rooms && d.rooms.length) st.rooms = d.rooms.map(function (r) { return { t: r.t, sup: !!r.sup, av: r.avOn === false ? 0 : r.av || 0, ap: r.apOn === false ? 0 : r.ap || 0, occ: (r.occ || []).filter(function (i) { return i < n(); }) }; });
      st.teams = d.teams || {};
      $("#r-mail", box).value = d.mail || ""; $("#r-msg", box).value = d.msg || "";
      render();
    }
    // Si le client commence à remplir sans répondre, on considère qu'il recommence
    function finAttente(e) { if (!enAttente || (e.target.closest && e.target.closest(".reprise"))) return; var b = $(".reprise", box); if (b) b.remove(); enAttente = false; }
    function renderDates() {
      var s = st.s, d1 = s.date_debut, end = endDate(), arr = [], dep = [];
      var avant = Math.max(0, Math.min(4, Number(s.nuits_avant) || 0)), apres = Math.max(0, Math.min(4, Number(s.nuits_apres) || 0));
      for (var i = avant; i >= 0; i--) arr.push([addDays(d1, -i), i ? t("n_more")(i) : t("arr_normal")]);
      // Plusieurs durées : le client choisit sa formule, puis son départ
      var ds = durs(); $("#r-durw", box).hidden = ds.length < 2;
      $("#r-dur", box).innerHTML = ds.slice().reverse().map(function (nn) {
        var pb = prixBase(st.s).find(function (x) { return x.n === nn; });
        return '<label class="opt"><input type="radio" name="r-dur" value="' + nn + '"' + (st.dur === nn ? " checked" : "") + "><b>" + esc(t("days_nights")(nn)) + "</b><span>" + (pb ? t("from_pp") + " " + money(pb.prix) + " / pers." : "") + "</span></label>";
      }).join("");
      dep.push([addDays(d1, st.dur), t("dep_normal")]);
      if (st.dur === maxN()) for (var j = 1; j <= apres; j++) dep.push([addDays(end, j), t("n_more")(j)]);
      function radios(el, list, key) {
        el.innerHTML = list.map(function (o) { return '<label class="opt"><input type="radio" name="r-' + key + '" value="' + o[0] + '"' + (st[key] === o[0] ? " checked" : "") + "><b>" + esc(cap1(dayLabel(o[0]))) + "</b><span>" + esc(o[1]) + "</span></label>"; }).join("");
      }
      radios($("#r-arr", box), arr, "arr"); radios($("#r-dep", box), dep, "dep");
      var notes = []; if (!apres || st.dur !== maxN()) notes.push(t("no_after")); if (L(s, "alerte")) notes.push(L(s, "alerte"));
      $("#r-dnote", box).innerHTML = notes.map(function (x) { return '<p class="hint" style="margin-top:10px">ℹ️ ' + esc(x) + "</p>"; }).join("");
    }

    /* --- voyageurs --- */
    // Adresse découpée en n° et rue, code postal, ville, pays (tous obligatoires, sans vérification de format)
    var ADR4 = true, ADR_K = ["rue", "cp", "ville", "pays"];
    function adr4HTML(p, i, ac) {
      var en = lang === "en", f = function (k, lab, a) { return '<label class="l">' + lab + ' *</label><input data-k="' + k + '"' + (i ? ' name="vpl-' + k + i + '"' : "") + ' value="' + esc(p[k] || "") + '" autocomplete="' + ac(a) + '">'; };
      return f("rue", en ? "No. and street" : "N° et rue", "address-line1") +
        '<div class="grid2"><div>' + f("cp", en ? "Postcode" : "Code postal", "postal-code") + "</div><div>" + f("ville", en ? "City" : "Ville", "address-level2") + "</div></div>" +
        paysHTML(p.pays, i, ac);
    }
    // Pays : liste déroulante, France présélectionnée, pays voisins en tête puis tous les pays (noms enregistrés en français)
    var PAYS_TOP = ["FR", "BE", "CH", "LU", "ES", "MC", "IT", "DE", "NL", "GB"], PAYS_ALL = "AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FR GA GB GD GE GF GH GM GN GP GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KM KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MQ MR MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NZ OM PA PE PF PG PH PK PL PT PY QA RE RO RS RU RW SA SC SD SE SG SI SK SL SM SN SO SR SV SY TD TG TH TJ TN TR TT TW TZ UA UG US UY UZ VA VE VN YT ZA ZM ZW".split(" ");
    function nomPays(c, lg) { try { return new Intl.DisplayNames([lg], { type: "region" }).of(c); } catch (e) { return c; } }
    function paysHTML(v, i, ac) {
      var en = lang === "en", opt = function (c) { var fr = nomPays(c, "fr"); return '<option value="' + esc(fr) + '"' + (fr === v ? " selected" : "") + ">" + esc(en ? nomPays(c, "en") : fr) + "</option>"; };
      var reste = PAYS_ALL.filter(function (c) { return PAYS_TOP.indexOf(c) < 0; }).sort(function (a, b) { return nomPays(a, en ? "en" : "fr").localeCompare(nomPays(b, en ? "en" : "fr"), en ? "en" : "fr"); });
      var connu = PAYS_ALL.some(function (c) { return nomPays(c, "fr") === v; });
      return '<label class="l">' + (en ? "Country" : "Pays") + ' *</label><select data-k="pays"' + (i ? ' name="vpl-pays' + i + '"' : "") + ' autocomplete="' + ac("country-name") + '">' +
        (v && !connu ? '<option selected value="' + esc(v) + '">' + esc(v) + "</option>" : "") +
        PAYS_TOP.map(opt).join("") + '<option disabled>──────────</option>' + reste.map(opt).join("") + "</select>";
    }
    function joinAdr(p) {
      var pays = String(p.pays || "").trim(), l2 = (String(p.cp || "").trim() + " " + String(p.ville || "").trim()).trim();
      return [String(p.rue || "").trim(), l2, /^france$/i.test(pays) ? "" : pays].filter(Boolean).join(", ");
    }
    function syncPeople() {
      var k = Math.max(1, Math.min(20, parseInt($("#r-nb", box).value, 10) || 1));
      // En plus : voyageurs vides ajoutés à la fin ; en moins : on retire les derniers de la liste (les autres gardent leurs données)
      while (st.people.length < k) st.people.push(ADR4 ? { nom: "", prenom: "", tel: "", email: "", adresse: "", rue: "", cp: "", ville: "", pays: "France" } : { nom: "", prenom: "", tel: "", email: "", adresse: "" });
      st.people.length = k;
      $("#r-people", box).innerHTML = st.people.map(function (p, i) {
        // Voyageurs 2+ : pas de saisie automatique du navigateur (« off » est ignoré par Chrome) ; un mot inconnu la coupe pour laisser la place à notre liste
        var ac = function (v) { return i ? "vpl-" + v : v; };
        return '<div class="box" data-i="' + i + '"><h4>👤 ' + t("voyageur") + " " + (i + 1) + (i === 0 ? " <em>" + t("main_contact") + "</em>" : "") +  (st.people.length > 1 ? '<button type="button" class="r-trash" data-delp="' + i + '" title="' + esc(t("del_person")) + '" aria-label="' + esc(t("del_person")) + '">🗑️</button>' : "") + "</h4>" +
          '<div class="grid2"><div><label class="l">' + t("last") + '</label><input data-k="nom" value="' + esc(p.nom) + '" autocomplete="' + ac("family-name") + '"></div>' +
          '<div><label class="l">' + t("first") + '</label><input data-k="prenom" value="' + esc(p.prenom) + '" autocomplete="' + ac("given-name") + '"></div></div>' +
          '<div class="grid2"><div><label class="l">' + t("phone") + '</label><input data-k="tel" type="tel" value="' + esc(p.tel) + '" autocomplete="' + ac("tel") + '"></div>' +
          '<div><label class="l">' + t("mail_opt") + '</label><input data-k="email" type="' + (i ? 'text" inputmode="email" name="vpl-m' + i + '" spellcheck="false" autocapitalize="off' : "email") + '" value="' + esc(p.email) + '" autocomplete="' + ac("email") + '"></div></div>' +
          (ADR4 ? adr4HTML(p, i, ac) : '<label class="l">' + t("addr_opt") + '</label><input data-k="adresse"' + (i ? ' name="vpl-a' + i + '"' : "") + ' value="' + esc(p.adresse) + '" autocomplete="' + ac("street-address") + '">') + "</div>";
      }).join("");
    }

    /* --- chambres --- */
    function renderRooms() {
      var N = names(), placed = {}, A = types();
      st.rooms.forEach(function (r, ri) { r.occ.forEach(function (i) { placed[i] = ri; }); });
      $("#r-rooms", box).innerHTML = st.rooms.map(function (r, ri) {
        var over = r.occ.length > capa(r.t);
        return '<div class="box" data-r="' + ri + '"><h4>🛏️ ' + t("room") + " " + (ri + 1) + " <em>" + r.occ.length + "/" + capa(r.t) + " " + t("places") + "</em>" +
          (st.rooms.length > 1 ? '<button type="button" class="r-trash" data-delr="' + ri + '" title="' + esc(t("del_this_room")) + '" aria-label="' + esc(t("del_this_room")) + '">🗑️</button>' : "") + "</h4>" +
          '<div class="opts">' + (function () { var ok = allowed(r); return A.map(function (ty) {
            var p = perPerson(ty), dis = ok.indexOf(ty) < 0, tp = typePlein(ty);
            // Toutes les chambres sont affichées ; celles qui ne conviennent pas au nombre de personnes cochées sont grisées avec la raison
            return '<label class="opt' + (dis ? " off" : "") + '"><input type="radio" name="r-rt' + ri + '" value="' + esc(ty) + '"' + (r.t === ty ? " checked" : "") + (dis ? " disabled" : "") + "><b>" + esc(tname(ty)) + "</b><span>" + (p != null ? money(p) + " / pers." : "") + "</span>" +
              '<small class="why">' + (tp ? "🚫 " + esc(t("full")) : (dis ? "🚫 " : "👥 ") + esc(t("room_for")(capa(ty)))) + "</small></label>";
          }).join(""); })() + "</div>" +
          (function () { if (plein(r.t, 0) && !plein(r.t, 1)) r.sup = true; if (plein(r.t, 1) && !plein(r.t, 0)) r.sup = false; return ""; })() +
          '<label class="sup-opt' + (plein(r.t, 0) || plein(r.t, 1) ? " lock" : "") + '"><input type="checkbox" data-sup="1"' + (r.sup ? " checked" : "") + (plein(r.t, 0) || plein(r.t, 1) ? " disabled" : "") + '> <span><b>⭐ ' + esc(t("sup_opt")) + " +" + money(supPrix()) + t("sup_pn") + "</b><small>" + esc(plein(r.t, 1) ? t("sup_full") : plein(r.t, 0) ? t("sup_only") : t("sup_res")) + "</small></span></label>" +
          (function () {
            var x = rExtra(r), xp = 0, fx = fo(r.t); if (x) xp = (perPersonR(r) - (perPerson(r.t) || 0)) * r.occ.length + (r.sup ? supPrix() * x : 0);
            return '<div class="r-dates"><span class="rd-l">📅 ' + esc(t("r_dates")) + '</span><label>' + esc(t("r_arr")) + ' <input type="date" data-rd="av" value="' + rArr(r) + '" max="' + st.arr + '"></label><label>' + esc(t("r_dep")) + ' <input type="date" data-rd="ap" value="' + rDep(r) + '" min="' + st.dep + '"></label></div>' +
              (x ? '<p class="rd-x">🕐 ' + [rAv(r) ? t("n_before")(rAv(r)) : "", rAp(r) ? t("n_after")(rAp(r)) : ""].filter(Boolean).join(", ") + (r.occ.length ? " · +" + money(xp) + (extraUnknownR(r) && !(fx && Number(fx.prix_nuit_sup)) ? " + " + t("extra_tc") : "") : "") + " <small>(" + esc(t("sup_res")) + ")</small></p>" : "");
          })() +
          '<div class="who">' + N.map(function (nm, i) {
            var ail = placed[i] !== undefined && placed[i] !== ri;
            return '<label class="chip' + (ail ? " ailleurs" : "") + '"' + (ail ? ' title="' + esc(t("in_room")(placed[i] + 1)) + '"' : "") + '><input type="checkbox" value="' + i + '"' + (r.occ.indexOf(i) >= 0 ? " checked" : "") + "> " + esc(nm) + (ail ? " <small>(" + t("ch") + " " + (placed[i] + 1) + ")</small>" : "") + "</label>";
          }).join("") + "</div>" +
          (N.some(function (_, i) { return placed[i] !== undefined && placed[i] !== ri; }) ? '<p class="hint grey-note">' + t("greyed") + "</p>" : "") +
          (over ? '<div class="warn">' + t("too_many") + "</div>" : "") + (!r.occ.length ? '<p class="hint">' + t("empty_room") + "</p>" : "") +
          (r.occ.length && perPersonR(r) != null ? '<div class="r-total">' + esc(t("room_total")) + " <b>" + money(perPersonR(r) * r.occ.length + supRoom(r)) + (extraUnknownR(r) ? " +" : "") + "</b></div>" : "") + "</div>";
      }).join("");
      var free = N.filter(function (_, i) { return placed[i] === undefined; });
      $("#r-rcount", box).innerHTML = free.length ? '<div class="rcount">⚠️ ' + t("unroomed")(free.length) + "</div>" : '<div class="rcount ok">' + t("all_placed") + "</div>";
      $("#r-rmsg", box).innerHTML = free.length ? '<div class="warn">' + t("not_placed") + free.map(esc).join(", ") + "</div>" : '<div class="okm">' + t("all_placed") + "</div>";
    }

    /* --- équipes --- */
    function tables() {
      var e = st.s.equipes;
      if (e === "doublette") return [{ k: "d", label: t("t_doublette"), size: 2 }];
      if (e === "triplette") return [{ k: "t", label: t("t_triplette"), size: 3 }];
      if (e === "veterans") return [{ k: "tm", label: t("t_tm"), size: 3 }, { k: "df", label: t("t_df"), size: 2 }];
      return [];
    }
    function renderTeams() {
      var tbs = tables(), sub = !!st.s.remplacant, N = names();
      $("#r-tstep", box).hidden = !tbs.length;
      $("#r-lastn", box).textContent = tbs.length ? "7" : "6";
      if (!tbs.length) { st.teams = {}; return; }
      tbs.forEach(function (tb) {
        if (!st.teams[tb.k]) { st.teams[tb.k] = []; var k = tbs.length > 1 ? 1 : Math.max(1, Math.ceil(n() / tb.size)); for (var i = 0; i < k; i++) st.teams[tb.k].push({ j: [], r: "" }); }
        st.teams[tb.k].forEach(function (row) {
          row.j = row.j.slice(0, tb.size); while (row.j.length < tb.size) row.j.push("");
          var keep = function (v) { return v !== "" && (v.charAt(0) === "~" || +v < n()) ? v : ""; };
          row.j = row.j.map(keep); row.r = keep(row.r);
        });
      });
      var used = []; Object.keys(st.teams).forEach(function (k) { st.teams[k].forEach(function (row) { row.j.concat([row.r]).forEach(function (v) { if (v !== "" && v.charAt(0) !== "~") used.push(v); }); }); });
      function sel(tk, ri, slot, v) {
        var manual = v.charAt(0) === "~", at = ' data-t="' + tk + '" data-row="' + ri + '" data-slot="' + slot + '"';
        return "<select" + at + '><option value="">' + t("pick") + "</option>" + N.map(function (nm, i) {
          var si = String(i); return '<option value="' + i + '"' + (si === v ? " selected" : "") + (used.indexOf(si) >= 0 && si !== v ? " disabled" : "") + ">" + esc(nm) + "</option>";
        }).join("") + '<option value="~"' + (manual ? " selected" : "") + ">" + t("other_player") + "</option></select>" +
          (manual ? '<input type="text" class="t-name"' + at + ' maxlength="60" placeholder="' + esc(t("other_ph")) + '" value="' + esc(v.slice(1)) + '" style="margin-top:6px">' : "");
      }
      $("#r-teams", box).innerHTML = tbs.map(function (tb) {
        var head = "<tr><th>" + t("team") + "</th>" + Array.apply(null, { length: tb.size }).map(function (_, k) { return "<th>" + t("player") + " " + (k + 1) + "</th>"; }).join("") + (sub ? "<th>" + t("sub") + "</th>" : "") + "</tr>";
        return (tbs.length > 1 ? "<h4 style=\"margin:14px 0 0;font-family:'Barlow Condensed';font-size:1.25rem;color:var(--navy)\">" + esc(tb.label) + "</h4>" : "") +
          '<div class="table-wrap teams-wrap"><table class="teams-t" style="margin-top:8px"><thead>' + head + "</thead><tbody>" +
          st.teams[tb.k].map(function (row, ri) {
            return '<tr><td class="tm-n"><b>' + t("team") + " " + (ri + 1) + "</b></td>" + row.j.map(function (v, k) { return '<td data-l="' + esc(t("player") + " " + (k + 1)) + '">' + sel(tb.k, ri, k, v) + "</td>"; }).join("") + (sub ? '<td data-l="' + esc(t("sub")) + '">' + sel(tb.k, ri, "r", row.r) + "</td>" : "") + "</tr>";
          }).join("") + "</tbody></table></div>" +
          '<div class="btns"><button type="button" class="b2" data-addt="' + tb.k + '">' + t("add_team") + "</button>" + (st.teams[tb.k].length > 1 ? '<button type="button" class="b2" data-delt="' + tb.k + '">' + t("del_team") + "</button>" : "") + "</div>";
      }).join("");
    }

    /* --- tarifs + ticket --- */
    function renderPrices() {
      var c = calc();
      $("#r-prices", box).innerHTML = types().map(function (ty) {
        var x = fo(ty), unk = extraUnknown(ty);
        return "<tr><td>" + esc(tname(ty)) + '</td><td class="r">' + money(x.prix) + '</td><td class="r">' + (c.extra ? c.extra + " × " + (unk ? t("to_confirm") : money(x.prix_nuit_sup)) : Number(x.prix_nuit_sup) ? money(x.prix_nuit_sup) + (lang === "en" ? " / night" : " / nuit") : "—") + '</td><td class="r"><b>' + money(perPerson(ty)) + (unk ? " +" : "") + "</b></td></tr>";
      }).join("");
    }
    // Option chambre supérieure : supplément par chambre et par nuit, réglable dans Admin › Réglages (40 € par défaut)
    function supPrix() { var v = Number(cfg.sup_prix); return isNaN(v) || cfg.sup_prix === "" || cfg.sup_prix == null ? 40 : v; }
    function supNuits() { return st.arr && st.dep ? nights(st.arr, st.dep) : 0; }
    // Dates propres à une chambre (arrivée plus tôt / départ plus tard que le groupe), au tarif « nuit en plus » de l'admin
    function rAv(r) { return Math.max(0, Math.min(60, +r.av || 0)); }
    function rAp(r) { return Math.max(0, Math.min(60, +r.ap || 0)); }
    function rExtra(r) { return rAv(r) + rAp(r); }
    function rArr(r) { return addDays(st.arr, -rAv(r)); }
    function rDep(r) { return addDays(st.dep, rAp(r)); }
    function perPersonR(r) { var p = perPerson(r.t), x = fo(r.t); return p == null ? null : p + rExtra(r) * (Number(x && x.prix_nuit_sup) || 0); }
    function extraUnknownR(r) { var x = fo(r.t); return extraUnknown(r.t) || (rExtra(r) > 0 && !!x && !Number(x.prix_nuit_sup)); }
    function rDates(r) { return (rAv(r) ? t("arr_on") + " " + dayLabel(rArr(r)) : "") + (rAv(r) && rAp(r) ? ", " : "") + (rAp(r) ? t("dep_on") + " " + dayLabel(rDep(r)) : ""); }
    function supRoom(r) { return r.sup && r.occ.length ? supPrix() * (supNuits() + rExtra(r)) : 0; }
    function totals() {
      var N = names(), total = 0, lines = [], unk = false;
      st.rooms.forEach(function (r, ri) { total += supRoom(r); r.occ.forEach(function (i) { var p = perPersonR(r) || 0; total += p; if (extraUnknownR(r)) unk = true; lines.push({ name: N[i], room: ri + 1, type: r.t, prix: p }); }); });
      return { total: total, lines: lines, unk: unk };
    }
    function renderTicket() {
      if (!st.s) { $("#r-tot", box).textContent = "—"; $("#r-sum", box).innerHTML = ""; $("#r-lines", box).innerHTML = ""; return; }
      var c = calc(), tt = totals(), unplaced = n() - tt.lines.length;
      var rm = remise(tt.total);
      $("#r-tot", box).textContent = rm.offert ? money(0) : money(tt.total - rm.montant);
      var remTxt = rm.offert ? "🎁 Séjour offert (prix normal " + money(tt.total) + ")" : rm.montant ? "🏷️ Remise" + (rm.motif ? " (" + rm.motif + ")" : "") + " : −" + money(rm.montant) + " sur " + money(tt.total) : "";
      $("#r-sum", box).innerHTML = esc(L(st.s, "titre")) + "<br>" + esc(cap1(dayLabel(st.arr))) + " → " + esc(dayLabel(st.dep)) + "<br>" +
        t("days_nights")(c.dur) + (c.extra ? " + " + t("n_more")(c.extra).replace("*", "") + " (" + nights(st.arr, st.dep) + " " + t("nights") + ")" : "") + "<br>" +
        n() + " " + t("n_voy") + " · " + st.rooms.length + " " + t("n_rooms") +
        (unplaced ? '<br><span style="color:var(--yellow)">' + unplaced + " " + t("unplaced") + "</span>" : "") +
        (tt.unk ? '<br><span style="color:var(--yellow)">+ ' + t("extra_tc") + "</span>" : "") +
        (remTxt ? '<br><span style="color:var(--yellow)">' + esc(remTxt) + "</span>" : "") +
        "<br><small>" + t("dossier") + " : <b>" + dossier + "</b></small>";
      // Une ligne par chambre : occupants, nombre de personnes × prix par personne = total de la chambre
      var N = names();
      $("#r-lines", box).innerHTML = st.rooms.map(function (r, ri) {
        if (!r.occ.length) return "";
        var pp = perPersonR(r) || 0;
        return '<li class="room-line"><span><b class="rl-t">' + t("ch").replace(/^./, function (c) { return c.toUpperCase(); }) + " " + (ri + 1) + " " + esc(tname(r.t).toLowerCase()) + "</b>" +
          '<small>' + r.occ.map(function (i) { return esc(N[i]); }).join(", ") + "</small>" +
          (rExtra(r) ? "<small>🕐 " + esc(rDates(r)) + "</small>" : "") +
          '<small class="rl-calc">' + r.occ.length + " × " + money(pp) + (extraUnknownR(r) ? " +" : "") + (supRoom(r) ? " + " + (supNuits() + rExtra(r)) + " × " + money(supPrix()) + " (" + t("sup_line") + ")" : "") + "</small></span><b>" + money(pp * r.occ.length + supRoom(r)) + "</b></li>";
      }).join("");
    }
    // Admin : remise (en € ou %) et statut « Offerte » ; même calcul que sur le serveur
    function remise(brut) {
      if (!ADM) return { offert: false, montant: 0 };
      var v = Math.max(0, parseFloat(String($("#r-rem", box).value).replace(",", ".")) || 0), u = $("#r-remu", box).value;
      var m = u === "pct" ? Math.round(brut * Math.min(v, 100)) / 100 : Math.min(v, brut);
      return { offert: $("#r-statut", box).value === "offerte", montant: m, valeur: v, unite: u, motif: $("#r-remm", box).value.trim() };
    }
    function renderCheque() {
      var cb = $("#r-cheque", box); if (ADM || !cfg.cheque_adresse || !st.s) { cb.innerHTML = ""; return; }
      cb.innerHTML = '<div class="cheque"><strong>💶 ' + t("cheque_title") + '</strong><ol style="margin:8px 0 0;padding-left:20px">' + chequeSteps() + "</ol></div>";
    }
    function ordre() { return (st.s && st.s.cheque_ordre) || cfg.cheque_ordre || "VPL"; }
    function chequeSteps() { return t("cheque_steps")(esc(ordre()), esc(cfg.cheque_adresse)).map(function (x) { return "<li>" + x + "</li>"; }).join(""); }
    function render() { fixRoomTypes(); syncNbch(); sauver(); renderPrices(); renderRooms(); renderTeams(); renderTicket(); renderCheque(); }

    /* --- événements --- */
    if (!locked) $("#r-sej", box).onchange = function (e) { setSejour(open.find(function (s) { return s.id === e.target.value; }) || null); };
    $("#r-arr", box).onchange = function (e) { st.arr = e.target.value; render(); };
    $("#r-dur", box).onchange = function (e) { st.dur = Number(e.target.value); st.dep = addDays(st.s.date_debut, st.dur); renderDates(); render(); };
    $("#r-dep", box).onchange = function (e) { st.dep = e.target.value; render(); };
    // Changer le nombre de voyageurs garde tout ce qui est saisi : en moins, on retire les derniers voyageurs ; en plus, on ajoute des voyageurs vides
    function majVoyageurs() {
      var v = parseInt($("#r-nb", box).value, 10); if (!v || v < 1) return; // saisie en cours (champ vidé) : on ne touche à rien
      var avant = n(); syncPeople(); var apres = n();
      if (apres !== avant) {
        var place = st.rooms.some(function (r) { return r.occ.length; });
        if (!place) st.rooms = autoRooms();
        else if (apres < avant) {
          st.rooms = st.rooms.filter(function (r) { var had = r.occ.length; r.occ = r.occ.filter(function (i) { return i < apres; }); return !had || r.occ.length; });
          // Chambres vides en trop à la fin : retirées s'il reste assez de places pour tout le monde
          var cap = function (L) { return L.reduce(function (s0, r) { return s0 + capa(r.t); }, 0); };
          while (st.rooms.length > 1 && !st.rooms[st.rooms.length - 1].occ.length && cap(st.rooms.slice(0, -1)) >= apres) st.rooms.pop();
          if (!st.rooms.length) st.rooms = autoRooms();
        } else {
          var occ = 0, libre = 0; st.rooms.forEach(function (r) { occ += r.occ.length; libre += Math.max(0, capa(r.t) - r.occ.length); });
          var manque = apres - occ - libre; if (manque > 0) st.rooms = st.rooms.concat(autoRooms(manque));
        }
      }
      render();
    }
    $("#r-nb", box).oninput = majVoyageurs;
    $("#r-nb", box).onchange = function () { if (!(parseInt(this.value, 10) >= 1)) this.value = n(); };
    // Boutons − / + des compteurs
    box.querySelectorAll("[data-pas]").forEach(function (b) {
      b.onclick = function () {
        var el = $("#" + b.dataset.pas, box), v = (parseInt(el.value, 10) || 0) + Number(b.dataset.d);
        v = Math.max(Number(el.min) || 1, Math.min(Number(el.max) || 20, v)); if (String(v) === el.value) return;
        el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
      };
    });
    // 🗑️ d'un voyageur : on retire ce voyageur précis ; les suivants remontent d'un rang, chambres et équipes suivent
    $("#r-people", box).addEventListener("click", function (e) {
      var d = e.target.closest("[data-delp]"); if (!d || n() < 2) return;
      var x = +d.dataset.delp, p = st.people[x], nm = names()[x];
      var rempli = ["nom", "prenom", "tel", "email", "rue", "cp", "ville", "adresse"].some(function (k) { return String(p[k] || "").trim(); });
      if (rempli && !window.confirm(t("del_person_q")(nm))) return;
      st.people.splice(x, 1);
      var sh = function (i) { return i > x ? i - 1 : i; };
      st.rooms = st.rooms.filter(function (r) { var had = r.occ.length; r.occ = r.occ.filter(function (i) { return i !== x; }).map(sh); return !had || r.occ.length || st.rooms.length < 2; });
      Object.keys(st.teams || {}).forEach(function (k) { st.teams[k].forEach(function (row) {
        var f = function (v) { return v === "" || v.charAt(0) === "~" ? v : +v === x ? "" : String(sh(+v)); };
        row.j = row.j.map(f); row.r = f(row.r || "");
      }); });
      if (!st.rooms.length) st.rooms = autoRooms();
      $("#r-nb", box).value = n(); syncPeople(); render();
    });
    $("#r-addp", box).onclick = function () {
      var el = $("#r-nb", box); if (n() >= 20) return; el.value = n() + 1; majVoyageurs();
      var nb = box.querySelector('#r-people .box[data-i="' + (n() - 1) + '"]'); if (nb) { nb.scrollIntoView({ behavior: "smooth", block: "center" }); var i0 = nb.querySelector("input"); if (i0) i0.focus({ preventScroll: true }); }
    };
    $("#r-mail", box).oninput = function () { delete this.dataset.auto; sauver(); };
    $("#r-msg", box).addEventListener("input", sauver);
    if (ADM) ["#r-rem", "#r-remu", "#r-remm", "#r-statut"].forEach(function (q) { $(q, box).addEventListener("input", renderTicket); $(q, box).addEventListener("change", renderTicket); });
    ["input", "change"].forEach(function (ev) { f.addEventListener(ev, finAttente, true); });
    f.addEventListener("click", function (e) { if (e.target.closest("button") && !e.target.closest(".reprise")) finAttente(e); }, true);
    $("#r-people", box).oninput = function (e) {
      var b = e.target.closest(".box"); if (!b) return; var pe = st.people[+b.dataset.i]; pe[e.target.dataset.k] = e.target.value; e.target.classList.remove("bad");
      if (ADR4 && ADR_K.indexOf(e.target.dataset.k) >= 0) pe.adresse = joinAdr(pe);
      if (b.dataset.i === "0" && e.target.dataset.k === "email") { var cm = $("#r-mail", box); if (!cm.value || cm.dataset.auto) { cm.value = e.target.value; cm.dataset.auto = "1"; } }
      renderRooms(); renderTeams(); renderTicket(); sauver();
    };
    // Suggestions : dans l'e-mail ou l'adresse d'un voyageur, propose ce qui a déjà été saisi pour les autres voyageurs ; un clic remplit le champ
    (function () {
      var pp = $("#r-people", box), dd = null, cible = null;
      function fermer() { if (dd) dd.remove(); dd = null; cible = null; }
      function ouvrir(inp, tape) {
        fermer();
        var b = inp.closest(".box"), k = inp.dataset.k, i = +b.dataset.i, vu = {}, q = tape ? inp.value.trim().toLowerCase() : "", items = [];
        st.people.forEach(function (p, j) {
          var v = String(p[k] || "").trim(), cle = v.toLowerCase();
          if (k === "rue") { v = String(p.adresse || "").trim(); cle = v.toLowerCase(); if (!String(p.rue || "").trim()) return; }
          if (j === i || !v || vu[cle] || cle === String(st.people[i][k === "rue" ? "adresse" : k] || "").trim().toLowerCase() || (q && cle.indexOf(q) < 0)) return;
          vu[cle] = 1; items.push({ v: v, qui: (p.prenom + " " + p.nom).trim(), j: j });
        });
        if (!items.length) return;
        var tactile = window.matchMedia && matchMedia("(hover: none)").matches;
        dd = document.createElement("div"); dd.className = "sugg";
        dd.innerHTML = '<div class="sugg-hd">' + (lang === "en" ? "Already entered · " + (tactile ? "tap" : "click") + " to fill" : "Déjà saisi · " + (tactile ? "touchez" : "cliquez") + " pour remplir") + "</div>" +
          items.map(function (x, n) { return '<button type="button" class="sugg-it" data-n="' + n + '"><b>' + esc(x.v) + "</b><small>" + esc(x.qui ? x.qui + " (" + t("voyageur").toLowerCase() + " " + (x.j + 1) + ")" : t("voyageur") + " " + (x.j + 1)) + "</small></button>"; }).join("");
        dd.style.top = (inp.offsetTop + inp.offsetHeight + 4) + "px"; dd.style.left = inp.offsetLeft + "px"; dd.style.width = inp.offsetWidth + "px";
        dd.addEventListener("mousedown", function (e) { e.preventDefault(); }); // garde le curseur dans le champ
        dd.addEventListener("click", function (e) {
          var it = e.target.closest(".sugg-it"); if (!it) return;
          var x = items[+it.dataset.n]; fermer();
          if (inp.dataset.k === "rue") { // un clic remplit n° et rue, code postal, ville et pays
            var src = st.people[x.j], dst = st.people[+b.dataset.i];
            ADR_K.forEach(function (kk) { dst[kk] = src[kk] || ""; var el = b.querySelector('[data-k="' + kk + '"]'); if (el) { el.value = dst[kk]; el.classList.remove("bad"); } });
            dst.adresse = joinAdr(dst); sauver(); return;
          }
          inp.value = x.v;
          inp.dispatchEvent(new Event("input", { bubbles: true }));
        });
        inp.after(dd); cible = inp;
      }
      function champ(e) { var x = e.target; return x && x.matches && x.matches('input[data-k="email"],input[data-k="adresse"],input[data-k="rue"]') ? x : null; }
      pp.addEventListener("focusin", function (e) { var x = champ(e); if (x) ouvrir(x, false); });
      pp.addEventListener("click", function (e) { var x = champ(e); if (x && !dd) ouvrir(x, false); }); // champ déjà actif : un nouveau clic rouvre la liste
      pp.addEventListener("input", function (e) { var x = champ(e); if (x && document.activeElement === x) ouvrir(x, true); });
      pp.addEventListener("focusout", function (e) { if (champ(e) === cible) setTimeout(function () { if (cible && document.activeElement !== cible) fermer(); }, 200); });
      pp.addEventListener("keydown", function (e) { if (e.key === "Escape") fermer(); });
    })();
    $("#r-rooms", box).onchange = function (e) {
      var b = e.target.closest(".box"); var r = st.rooms[+b.dataset.r];
      if (e.target.dataset.sup) { r.sup = e.target.checked; renderRooms(); renderTicket(); sauver(); return; }
      if (e.target.dataset.rd) {
        var v = e.target.value, k = e.target.dataset.rd;
        r[k] = !v ? 0 : k === "av" ? Math.max(0, nights(v, st.arr)) : Math.max(0, nights(st.dep, v));
        renderRooms(); renderTicket(); sauver(); return;
      }
      if (e.target.type === "radio") r.t = e.target.value;
      else {
        var i = +e.target.value;
        if (e.target.checked) { st.rooms.forEach(function (o) { if (o !== r) o.occ = o.occ.filter(function (x) { return x !== i; }); }); r.occ = r.occ.concat([i]); }
        else r.occ = r.occ.filter(function (x) { return x !== i; });
      }
      render();
    };
    $("#r-nbch", box).oninput = function () {
      var k = parseInt(this.value, 10); if (!k) return;
      // Voyageurs déjà placés : on garde les chambres et on ajoute / retire seulement les dernières
      if (st.rooms.some(function (r) { return r.occ.length; })) {
        var rg = roomRange(), A = types(); k = Math.max(rg[0], Math.min(Math.max(rg[1], st.rooms.length), k));
        while (st.rooms.length < k) st.rooms.push({ t: A.indexOf("double") >= 0 ? "double" : A[0], occ: [] });
        if (st.rooms.length > k) st.rooms.length = k;
      } else st.rooms = autoRoomsK(k);
      render();
    };
    $("#r-nbch", box).onchange = function () { this.value = st.rooms.length; };
    $("#r-add", box).onclick = function () { if (st.rooms.length >= 20) return; var A = types(); st.rooms.push({ t: A.indexOf("double") >= 0 ? "double" : A[0], occ: [] }); render(); };
    $("#r-rooms", box).onclick = function (e) { var d = e.target.closest("[data-delr]"); if (!d || st.rooms.length < 2) return; st.rooms.splice(+d.dataset.delr, 1); render(); };
    $("#r-teams", box).onchange = function (e) {
      var s = e.target; if (!s.dataset.t || s.tagName !== "SELECT") return; var row = st.teams[s.dataset.t][+s.dataset.row];
      if (s.dataset.slot === "r") row.r = s.value; else row.j[+s.dataset.slot] = s.value; renderTeams();
      if (s.value === "~") { var inp = box.querySelector('.t-name[data-t="' + s.dataset.t + '"][data-row="' + s.dataset.row + '"][data-slot="' + s.dataset.slot + '"]'); if (inp) inp.focus(); }
    };
    $("#r-teams", box).oninput = function (e) {
      var s = e.target; if (!s.classList.contains("t-name")) return; var row = st.teams[s.dataset.t][+s.dataset.row], v = "~" + s.value;
      if (s.dataset.slot === "r") row.r = v; else row.j[+s.dataset.slot] = v; sauver();
    };
    $("#r-teams", box).onclick = function (e) {
      var a = e.target.closest("[data-addt]"), d = e.target.closest("[data-delt]");
      if (a) { st.teams[a.dataset.addt].push({ j: [], r: "" }); renderTeams(); }
      if (d) { st.teams[d.dataset.delt].pop(); renderTeams(); }
    };

    /* --- validation, récap, envoi --- */
    function teamsOut() {
      var out = [];
      tables().forEach(function (tb) {
        (st.teams[tb.k] || []).forEach(function (row) {
          var val = function (v) { return v.charAt(0) === "~" ? v.slice(1).trim() : Number(v); };
          var j = row.j.filter(function (v) { return v !== "" && v.replace("~", "").trim() !== ""; }).map(val);
          var r = row.r === "" || row.r.replace("~", "").trim() === "" ? null : val(row.r);
          if (j.length || r != null) out.push({ tableau: tb.k, joueurs: j, remplacant: r });
        });
      });
      return out;
    }
    function validate() {
      var ok = true;
      box.querySelectorAll("#r-people input").forEach(function (i) {
        var k = i.dataset.k, v = i.value.trim();
        var bad = ((ADM ? ["nom", "prenom"] : ["nom", "prenom", "tel", "email", "adresse"].concat(ADR4 ? ADR_K : [])).indexOf(k) >= 0 && !v) || (k === "email" && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v));
        i.classList.toggle("bad", !!bad); if (bad) ok = false;
      });
      var m = $("#r-mail", box), badM = !(ADM && !m.value.trim()) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m.value.trim());
      if (ADM && $("#r-sendmail", box).checked && !m.value.trim()) badM = true; m.classList.toggle("bad", badM); if (badM) ok = false;
      var c = $("#r-ok", box); c.parentNode.classList.toggle("bad", !c.checked); if (!c.checked) ok = false;
      // Message adapté à ce qui manque vraiment, champs entourés en rouge et défilement jusqu'au premier problème
      var errs = ok ? [] : [t("err_req")];
      var tt = totals(); if (tt.lines.length !== n()) errs.push(t("err_unplaced"));
      var vide = false, trop = false;
      box.querySelectorAll("#r-rooms .box").forEach(function (b, ri) {
        var r = st.rooms[ri]; if (!r) return;
        var e = !r.occ.length, o = r.occ.length > capa(r.t); if (e) vide = true; if (o) trop = true;
        b.classList.toggle("bad", e || o);
      });
      if (vide) errs.push(t("err_empty")); if (trop) errs.push(t("err_over"));
      if (tt.lines.length !== n()) { var rc = $("#r-rcount .rcount", box); if (rc) rc.classList.add("bad"); }
      lastErrs = errs;
      if (errs.length) {
        var first = box.querySelector("#resa .bad, #r-rcount .bad");
        if (first) { first.scrollIntoView({ behavior: "smooth", block: "center" }); if (first.focus && first.tagName === "INPUT") setTimeout(function () { first.focus({ preventScroll: true }); }, 400); }
      }
      return !errs.length;
    }
    var lastErrs = [];
    function errMsg() { return lastErrs.map(esc).join("<br>") || t("err_fields"); }
    function recap() {
      var c = calc(), tt = totals(), N = names(), lines = [
        t("dossier") + " : " + dossier,
        t("s_sejour") + " : " + L(st.s, "titre") + " (" + (st.s.organisateur || "VPL") + ")",
        t("arrival").replace(" *", "") + " : " + cap1(dayLabel(st.arr, true)) + " — " + t("departure").replace(" *", "") + " : " + dayLabel(st.dep, true) + " (" + nights(st.arr, st.dep) + " " + t("nights") + ")",
        t("formule") + " : " + t("days_nights")(c.dur) + (c.extra ? " + " + t("n_more")(c.extra).replace("*", "") : ""), ""];
      st.people.forEach(function (p, i) {
        lines.push(t("voyageur") + " " + (i + 1) + " : " + p.prenom + " " + p.nom.toUpperCase() + " — " + p.tel + (p.email ? " — " + p.email : "") + (p.adresse ? " — " + p.adresse : ""));
      });
      lines.push("");
      st.rooms.forEach(function (r, ri) { lines.push(t("room") + " " + (ri + 1) + " (" + tname(r.t) + ", " + money(perPersonR(r)) + " / pers." + (rExtra(r) ? ", " + rDates(r) + " (" + t("room_nights")(rExtra(r)) + ")" : "") + (r.sup ? ", " + t("sup_opt").toLowerCase() + " +" + (supNuits() + rExtra(r)) + " × " + money(supPrix()) + " = " + money(supRoom(r)) + " " + t("sup_res") : "") + ") : " + r.occ.map(function (i) { return N[i]; }).join(", ")); });
      var te = teamsOut();
      if (te.length) {
        lines.push("");
        var lbl = {}; tables().forEach(function (tb) { lbl[tb.k] = tb.label; });
        var cnt = {};
        te.forEach(function (x) { cnt[x.tableau] = (cnt[x.tableau] || 0) + 1; lines.push(lbl[x.tableau] + " — " + t("team") + " " + cnt[x.tableau] + " : " + x.joueurs.map(function (i) { return typeof i === "string" ? i : N[i]; }).join(", ") + (x.remplacant != null ? " (" + t("sub").replace(/ \(.*\)/, "") + " : " + (typeof x.remplacant === "string" ? x.remplacant : N[x.remplacant]) + ")" : "")); });
      }
      lines.push("", "E-mail : " + $("#r-mail", box).value.trim());
      if ($("#r-msg", box).value.trim()) lines.push("Message : " + $("#r-msg", box).value.trim());
      lines.push("", t("total") + " : " + money(tt.total) + (tt.unk ? " + " + t("extra_tc") : ""));
      lines.push(t("cheque_title") + " : " + ordre());
      return lines.join("\n");
    }
    function msg(cls, html) { var m = $("#r-fmsg", box); m.className = "form-msg " + cls; m.innerHTML = html; }

    $("#r-print", box).onclick = function () {
      if (!st.s) return;
      if (!validate()) { msg("err", errMsg()); return; }
      var w = window.open("", "_blank"); if (!w) return;
      w.document.write('<html><head><meta charset="utf-8"><title>' + dossier + "</title>" +
        "<style>body{font-family:Arial,sans-serif;padding:30px;color:#111}h1{color:#0b2a5b}pre{font-size:14px;white-space:pre-wrap;font-family:inherit;line-height:1.6}img{width:90px;float:right}</style></head><body>" +
        '<img src="' + location.origin + '/assets/img/logo.png"><h1>Vacances Pétanque Loisirs</h1><h2>' + t("bulletin") + "</h2><pre>" + esc(recap()) + "</pre>" +
        (cfg.cheque_adresse ? "<hr><h3>" + t("cheque_title") + "</h3><ol>" + chequeSteps() + "</ol>" : "") +
        "<p style='margin-top:40px'>" + t("signature") + "</p><script>window.onload=function(){window.print()}<\/script></body></html>");
      w.document.close();
    };

    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!st.s) { $("#r-sej", box) && $("#r-sej", box).classList.add("bad"); return; }
      if (f.botcheck.checked) return;
      if (!validate()) { msg("err", errMsg()); return; }
      var btn = $("[type=submit]", f), label = btn.innerHTML;
      btn.disabled = true; btn.innerHTML = t("sending");
      var tt = totals(), p0 = st.people[0], mail = $("#r-mail", box).value.trim();
      function fail() {
        msg("err", t("err") + '<a style="color:#fff" href="mailto:' + esc(mailContact) + "?subject=" + encodeURIComponent(dossier) + "&body=" + encodeURIComponent(recap()) + '">' + esc(mailContact) + "</a>");
        btn.disabled = false; btn.innerHTML = label;
      }
      function done(num) { effacerSauv(); if (num) dossier = num; renderTicket(); msg("ok", t("ok")(dossier) + (st.s && st.s.complet && !ADM ? esc(t("wl_ok")) : "")); btn.innerHTML = "✔"; }
      var demande = {
        dossier: dossier, sejour: st.s.id, arrivee: st.arr, depart: st.dep,
        voyageurs: st.people.map(function (p) { var o = { nom: p.nom.trim(), prenom: p.prenom.trim(), tel: p.tel.trim(), email: p.email.trim(), adresse: p.adresse.trim() }; if (ADR4 && (p.rue || p.cp || p.ville)) ADR_K.forEach(function (k) { o[k] = String(p[k] || "").trim(); }); return o; }),
        chambres: st.rooms.map(function (r) { return { type: r.t, occ: r.occ.slice().sort(function (a, b) { return a - b; }), sup: !!r.sup, av: rAv(r), ap: rAp(r) }; }),
        equipes: teamsOut(), email: mail, message: $("#r-msg", box).value, consentement: $("#r-ok", box).checked, langue: lang, botcheck: f.botcheck.checked,
        total_affiche: tt.total
      };
      if (ADM) {
        demande.admin = true; demande.id = ADM.edit ? ADM.edit.id : null; demande.statut = $("#r-statut", box).value; demande.origine = $("#r-orig", box).value;
        var rmx = remise(0); demande.remise = rmx.valeur ? { valeur: rmx.valeur, unite: rmx.unite, motif: rmx.motif } : null;
        demande.note = $("#r-note", box).value; demande.envoyer_mail = $("#r-sendmail", box).checked;
      }
      fetch("/api/demande", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(demande) })
        .then(function (r) {
          if (r.status >= 500 || r.status === 404) return fail();
          return r.json().then(function (j) {
            if (j.ok && ADM) { location.href = "/admin/demandes?ok=" + encodeURIComponent(j.dossier) + "#s-" + encodeURIComponent(st.s.id); return; }
            if (j.ok) return done(j.dossier);
            if (j.error === "champs") { msg("err", t("err_fields")); btn.disabled = false; btn.innerHTML = label; return; }
            if (j.error === "plein") { msg("err", t("err_full")); btn.disabled = false; btn.innerHTML = label; return; }
            fail();
          });
        })
        .catch(fail);
    });

    if (locked) setSejour(locked); else {
      renderTicket();
      // Page « Réserver » : /reserver?sejour=ID présélectionne le séjour (il reste modifiable)
      var pre = params.get("sejour"), ps = pre && open.find(function (s) { return s.id === pre; });
      if (ps && $("#r-sej", box)) { $("#r-sej", box).value = ps.id; setSejour(ps); }
    }
    if (ADM && ADM.edit && locked) prefill(ADM.edit);
    function prefill(E) {
      dossier = E.dossier || dossier;
      var d1 = st.s.date_debut, ds = durs();
      if (E.depart && E.arrivee) {
        st.arr = E.arrivee; st.dep = E.depart;
        var nn = nights(d1, E.depart); st.dur = ds.indexOf(nn) >= 0 ? nn : maxN();
      }
      renderDates();
      // Ancienne réservation (adresse sur une ligne) : l'adresse s'affiche dans « N° et rue », à répartir à la main si besoin
      var P = (E.voyageurs || []).map(function (p) { var parts = p.rue || p.cp || p.ville; return { nom: p.nom || "", prenom: p.prenom || "", tel: p.tel || "", email: p.email || "", adresse: p.adresse || "", rue: parts ? p.rue || "" : p.adresse || "", cp: p.cp || "", ville: p.ville || "", pays: parts ? p.pays || "" : "France" }; });
      if (P.length) { $("#r-nb", box).value = P.length; st.people = P; syncPeople(); }
      if (E.chambres && E.chambres.length) st.rooms = E.chambres.map(function (r) { return { t: r.type, occ: (r.occ || []).slice(), sup: !!r.sup, av: +r.av || 0, ap: +r.ap || 0 }; });
      st.teams = {};
      (E.equipes || []).forEach(function (e) {
        var v = function (x) { return x == null || x === "" ? "" : typeof x === "string" ? "~" + x : String(x); };
        (st.teams[e.tableau] = st.teams[e.tableau] || []).push({ j: (e.joueurs || []).map(v), r: v(e.remplacant) });
      });
      $("#r-mail", box).value = E.email || ""; $("#r-msg", box).value = E.message || "";
      $("#r-statut", box).value = E.statut || "nouvelle"; if (E.origine) $("#r-orig", box).value = E.origine; $("#r-note", box).value = E.note || "";
      if (E.remise) { $("#r-rem", box).value = E.remise.valeur || ""; $("#r-remu", box).value = E.remise.unite === "pct" ? "pct" : "eur"; $("#r-remm", box).value = E.remise.motif || ""; }
      render();
    }
  }

  /* ---------- Réseaux sociaux (liens saisis dans Admin > Pages > Contact) ---------- */
  var SOCIAL = [
    ["facebook", "Facebook", '<path fill="#fff" d="M15.2 8.4h-1.7c-.6 0-.9.4-.9.9V11h2.5l-.4 2.6h-2.1V20H9.9v-6.4H7.8V11h2.1V9c0-2.1 1.2-3.2 3.1-3.2.9 0 1.7.1 2.2.1z"/>'],
    ["instagram", "Instagram", '<rect x="6" y="6" width="12" height="12" rx="3.6" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="2.9" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="15.6" cy="8.4" r=".95" fill="#fff"/>'],
    ["tiktok", "TikTok", '<path fill="#fff" d="M15.3 5h-2.4v9.3a2.1 2.1 0 1 1-2.1-2.1c.2 0 .4 0 .6.1V9.8a4.6 4.6 0 1 0 3.9 4.5V9.6a5.2 5.2 0 0 0 2.9.9V8.1a2.9 2.9 0 0 1-2.9-3.1z"/>']
  ];
  function socialHTML(d) {
    var h = SOCIAL.map(function (x) {
      var u = String((d && d[x[0]]) || "").trim(); if (!u) return "";
      if (!/^https?:\/\//i.test(u)) u = "https://" + u.replace(/^\/+/, "");
      return '<a class="soc soc-' + x[0] + '" href="' + esc(u) + '" target="_blank" rel="noopener" aria-label="' + x[1] + '" title="' + x[1] + '"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' + x[2] + "</svg></a>";
    }).join("");
    return h ? '<div class="socials">' + h + "</div>" : "";
  }
  function footerSocials() {
    var col = document.querySelector(".site-footer .slogan"); if (!col) return;
    getJSON("/data/pages/contact.json").then(function (d) { var h = socialHTML(d); if (h) col.parentNode.insertAdjacentHTML("beforeend", h); }).catch(function () {});
  }

  /* ---------- Page Hôtel Don Angel (Admin > Pages > Hôtel) ---------- */
  // Vidéos : lien YouTube (lecteur intégré, sans cookie) ou fichier MP4 envoyé dans l'admin
  function ytId(u) {
    u = String(u || "").trim(); if (!u) return "";
    var m = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/);
    return m ? m[1] : /^[A-Za-z0-9_-]{11}$/.test(u) ? u : "";
  }
  function vidsHTML(list) {
    if (!list.length) return "";
    return '<div class="container h-vids n' + Math.min(list.length, 2) + '">' + list.map(function (v) {
      var id = ytId(v.youtube), cap = L(v, "legende"), vert = /shorts\//.test(v.youtube || "");
      var media = id
        ? '<div class="h-vid' + (vert ? " vert" : "") + '"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '?rel=0" title="' + esc(cap || "Vidéo") + '" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>'
        : '<div class="h-vid file"><video controls playsinline preload="metadata" src="' + esc(v.fichier) + '"></video></div>';
      return "<figure>" + media + (cap ? "<figcaption>" + esc(cap) + "</figcaption>" : "") + "</figure>";
    }).join("") + "</div>";
  }
  function renderHotel(root) {
    getJSON("/data/pages/hotel.json").then(function (d) {
      if (!d) return;
      var titre = L(d, "titre");
      if (d.bandeau) { $("#h-hero").src = d.bandeau; $("#h-hero").style.objectPosition = d.bandeau_position || "center"; }
      $("#h-titre").innerHTML = pet(esc(titre)); $("#h-sous").textContent = L(d, "sous_titre");
      var vids = function (x) { return (x.videos || []).filter(function (v) { return v && (ytId(v.youtube) || v.fichier); }); };
      var secs = (d.sections || []).filter(function (x) { return L(x, "titre") || L(x, "texte") || vids(x).length; });
      $("#h-sections").innerHTML = secs.map(function (x, i) {
        var ph = (x.photos || []).filter(function (p) { return p && p.image; });
        return '<section class="h-sec' + (i % 2 ? " alt" : "") + '"><div class="container h-row n' + Math.min(ph.length, 3) + '">' +
          '<div class="h-txt">' + (L(x, "titre") && L(x, "titre") !== titre ? "<h2>" + pet(esc(L(x, "titre"))) + "</h2>" : "") + '<div class="md">' + md(L(x, "texte")) + "</div></div>" +
          (ph.length ? '<div class="h-ph">' + ph.map(function (p, k) { return '<button type="button" data-s="' + i + '" data-k="' + k + '"><img src="' + esc(p.image) + '" alt="' + esc(L(p, "alt")) + '" loading="' + (i ? "lazy" : "eager") + '"></button>'; }).join("") + "</div>" : "") +
          "</div>" + vidsHTML(vids(x)) + "</section>";
      }).join("") +
        '<section class="h-cta"><div class="container"><h2>' + pet(esc(L(d, "cta_titre") || "")) + "</h2>" + (L(d, "cta_texte") ? '<p class="script">' + esc(L(d, "cta_texte")) + "</p>" : "") +
        '<a class="btn btn-yellow" href="/#sejours">' + esc(L(d, "bouton") || t("nav_sejours")) + " ›</a></div></section>";
      $("#h-sections").onclick = function (e) {
        var b = e.target.closest("[data-s]"); if (!b) return;
        var list = (secs[+b.dataset.s].photos || []).filter(function (p) { return p && p.image; }).map(function (p) { return { image: p.image, legende_fr: p.alt_fr, legende_en: p.alt_en }; });
        openGallery({ photos: list }); closeGallery(); showBig(+b.dataset.k);
      };
    }).catch(function () {});
  }

  /* ---------- Page Informations pratiques ---------- */
  function renderInfos() {
    getJSON("/data/pages/infos-pratiques.json").then(function (d) {
      if (!d) return;
      if (L(d, "titre")) { $("#ip-titre").innerHTML = pet(esc(L(d, "titre"))); document.title = L(d, "titre") + " | Vacances Pétanque Loisirs"; }
      $("#ip-sous").textContent = L(d, "sous_titre") || ""; $("#ip-chapeau").innerHTML = md(L(d, "chapeau"));
      var secs = (d.sections || []).filter(function (x) { return L(x, "titre") || L(x, "texte"); }), k = 0;
      var phHTML = function (ph, i) { return ph.length ? '<div class="h-ph">' + ph.map(function (p, n) { return '<button type="button" data-s="' + i + '" data-k="' + n + '"><img src="' + esc(p.image) + '" alt="' + esc(L(p, "alt")) + '" loading="lazy"></button>'; }).join("") + "</div>" : ""; };
      var html = secs.map(function (x, i) {
        var ph = (x.photos || []).filter(function (p) { return p && p.image; });
        return '<section class="h-sec' + (k++ % 2 ? " alt" : "") + '"><div class="container h-row n' + Math.min(ph.length, 3) + (ph.length ? "" : " solo") + '">' +
          '<div class="h-txt">' + (L(x, "titre") ? "<h2>" + pet(esc(L(x, "titre"))) + "</h2>" : "") + '<div class="md">' + md(L(x, "texte")) + "</div></div>" + phHTML(ph, i) + "</div></section>";
      }).join("");
      var faq = (d.faq || []).filter(function (q) { return L(q, "question"); });
      if (faq.length) html += '<section class="h-sec' + (k++ % 2 ? " alt" : "") + '"><div class="container h-row ' + (d.faq_photo ? "n1 ip-faqrow" : "solo") + '"><div class="h-txt"><h2>' + pet(esc(L(d, "faq_titre") || "FAQ")) + '</h2><div class="ip-faq">' +
        faq.map(function (q) { return "<details><summary>" + esc(L(q, "question")) + '</summary><div class="md">' + md(L(q, "reponse")) + "</div></details>"; }).join("") + "</div></div>" +
        (d.faq_photo ? '<div class="h-ph"><button type="button" data-faq="1"><img src="' + esc(d.faq_photo) + '" alt="' + esc(L(d, "faq_photo_alt")) + '" loading="lazy"></button></div>' : "") + "</div></section>";
      var liens = (d.liens || []).filter(function (l) { return l && l.url; });
      if (liens.length) html += '<section class="h-sec' + (k++ % 2 ? " alt" : "") + '"><div class="container"><h2 class="ip-h2">' + esc(L(d, "liens_titre") || "") + '</h2><ul class="ip-liens">' +
        liens.map(function (l) { return '<li><a href="' + esc(l.url) + '" target="_blank" rel="noopener">🔗 ' + esc(L(l, "texte") || l.url) + "</a></li>"; }).join("") + "</ul></div></section>";
      html += '<section class="h-cta"><div class="container"><h2>' + pet(esc(L(d, "cta_titre") || "")) + "</h2>" + (L(d, "cta_texte") ? '<p class="ip-ctatxt">' + esc(L(d, "cta_texte")) + "</p>" : "") +
        (L(d, "slogan") ? '<p class="script">' + esc(L(d, "slogan")) + "</p>" : "") +
        '<div class="ip-btns center"><a class="btn btn-yellow" href="/#sejours">' + esc(t("nav_sejours")) + ' ›</a><a class="btn btn-ghost" href="/contact">' + esc(t("nav_contactpage")) + "</a></div></div></section>";
      $("#ip-sections").innerHTML = html;
      $("#ip-sections").onclick = function (e) {
        var b = e.target.closest("[data-s],[data-faq]"); if (!b) return;
        var list = b.dataset.faq ? [{ image: d.faq_photo, legende_fr: d.faq_photo_alt_fr, legende_en: d.faq_photo_alt_en }]
          : (secs[+b.dataset.s].photos || []).filter(function (p) { return p && p.image; }).map(function (p) { return { image: p.image, legende_fr: p.alt_fr, legende_en: p.alt_en }; });
        openGallery({ photos: list }); closeGallery(); showBig(b.dataset.faq ? 0 : +b.dataset.k);
      };
    }).catch(function () {});
  }

  /* ---------- Pages modifiables (contact, mentions légales, confidentialité) ---------- */
  function renderPage(box) {
    var name = box.getAttribute("data-page");
    getJSON("/data/pages/" + name + ".json").then(function (d) {
      if (!d) return;
      var h = "<h1>" + pet(esc(L(d, "titre") || "")) + "</h1>" + md(L(d, "texte") || "");
      if (name === "contact") {
        var tel = String(d.telephone || "").trim(), mail = String(d.email || "").trim(), adr = String(d.adresse || "").trim();
        var btns = (mail ? '<a class="btn btn-yellow" href="mailto:' + esc(mail) + '">✉️ ' + esc(mail) + "</a>" : "") +
          (tel ? '<a class="btn btn-blue" href="tel:' + esc(tel.replace(/[^+0-9]/g, "")) + '">📞 ' + esc(tel) + "</a>" : "");
        if (btns) h += '<div class="contact-btns">' + btns + "</div>";
        if (adr) h += '<p class="contact-adr">📍 ' + esc(adr).replace(/\n/g, "<br>") + "</p>";
        var so = socialHTML(d); if (so) h += '<p class="contact-follow">' + (lang === "en" ? "Follow us" : "Suivez-nous") + "</p>" + so;
      }
      box.innerHTML = h;
      if (L(d, "titre")) document.title = L(d, "titre") + " | Vacances Pétanque Loisirs";
    }).catch(function () {});
  }

  /* ---------- Démarrage ---------- */
  applyStatic();
  var pageBox = document.getElementById("page-content");
  if (pageBox) renderPage(pageBox);
  footerSocials();
  if (document.getElementById("hotel-page")) renderHotel();
  if (document.getElementById("infos-page")) renderInfos();
  document.querySelectorAll('.nav a[href="' + location.pathname + '"]').forEach(function (a) { if (location.pathname !== "/") a.classList.add("active"); });
  // Statistiques anonymes : un signal quand la page est restée affichée 2 secondes (les robots ne le font pas)
  (function () {
    if (ADM || APERCU || navigator.webdriver || !navigator.sendBeacon) return;
    var sent = false, timer = null;
    function go() { if (sent) return; sent = true; try { navigator.sendBeacon("/api/v", JSON.stringify({ p: location.pathname + location.search, r: document.referrer })); } catch (e) {} }
    function check() { clearTimeout(timer); if (document.visibilityState === "visible") timer = setTimeout(go, 2000); }
    document.addEventListener("visibilitychange", check); check();
  })();
  var cta = document.querySelector(".mobile-cta"), fb = document.getElementById("reserver");
  if (cta && fb && "IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { cta.style.display = e[0].isIntersecting ? "none" : ""; }).observe(fb);
  }
  /* Menu déroulant « Séjours » dans la barre du haut (toutes les pages) */
  (function () {
    var dd = document.getElementById("nav-sejours"); if (!dd) return;
    var wrap = dd.parentNode, top = wrap.querySelector("a");
    getJSON("/data/sejours.json").then(function (d) {
      var list = visibleSejours(d.sejours);
      if (!list.length) return;
      dd.innerHTML = list.map(function (s) {
        return '<a href="/sejour?id=' + encodeURIComponent(s.id) + '">' + esc(L(s, "titre")) + "<small>" + rangesHTML(s) + (fini(s) ? " · " + t("ended") : s.complet ? " · " + t("full") : "") + "</small></a>";
      }).join("");
      dd.hidden = false; wrap.classList.add("has-dd");
      dd.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { var nv = document.querySelector(".nav"); if (nv) nv.classList.remove("open"); }); });
    }).catch(function () {});
    // Écran tactile en version large : 1er appui = ouvre la liste, 2e appui = suit le lien
    top.setAttribute("aria-expanded", "false");
    top.addEventListener("click", function (e) {
      if (!wrap.classList.contains("has-dd")) return;
      // Menu mobile : un appui sur « Séjours » déplie la liste, un autre la replie
      if (window.innerWidth <= 860) { e.preventDefault(); top.setAttribute("aria-expanded", String(wrap.classList.toggle("open"))); return; }
      if (!window.matchMedia("(hover: none)").matches) return;
      if (!wrap.classList.contains("open")) { e.preventDefault(); e.stopImmediatePropagation(); wrap.classList.add("open"); }
    }, true);
    document.addEventListener("click", function (e) { if (!wrap.contains(e.target)) wrap.classList.remove("open"); });
  })();

  var listEl = document.getElementById("sejours-list");
  var detailEl = document.getElementById("sejour-detail");
  var formEl = document.getElementById("form-box");
  var isHome = !!document.getElementById("rubriques");
  if (!listEl && !detailEl && !formEl) return;
  function opt(u) { return getJSON(u).catch(function () { return null; }); }

  Promise.all([getJSON("/data/sejours.json"), opt("/data/reglages.json"), opt("/data/chambres.json"),
    isHome ? opt("/data/accueil.json") : null, isHome ? opt("/data/rubriques.json") : null, isHome ? opt("/data/infos.json") : null])
    .then(function (res) {
      // Formules décochées « Afficher sur le site » (ex : chambre familiale sur demande) : seulement dans la saisie admin
      if (!ADM) (res[0].sejours || []).forEach(function (s) { s.formules = (s.formules || []).filter(function (f) { return f.visible_site !== false && f.masquer_site !== true; }); });
      var all = visibleSejours(res[0].sejours), cfg = res[1] || {};
      var id = params.get("id");
      // Sur la page d'un séjour, le bouton « Réserver » du menu ouvre le bulletin avec ce séjour déjà choisi
      if (detailEl && id) document.querySelectorAll('.nav a[href="/reserver"]').forEach(function (a) { a.href = "/reserver?sejour=" + encodeURIComponent(id); });
      if (isHome) renderHome(res[3], res[4], res[5]);
      // Accueil en anglais : titre et description de l'onglet traduits
      if (isHome && lang === "en") {
        document.title = "Vacances Pétanque Loisirs · Petanque holidays in Spain";
        var md_ = document.querySelector('meta[name="description"]'); if (md_) md_.content = "For 18 years we have been organising friendly petanque holidays in Spain: hotel, tournaments and good spirits. Set up your teams and book online.";
      }
      // Le contenu de l'accueil arrive après le premier saut vers l'ancre : on se recale dessus
      if (isHome && location.hash.length > 1) { var cible = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (cible) setTimeout(function () { cible.scrollIntoView(); }, 60); }
      if (listEl) renderList(listEl, all);
      if (detailEl) renderDetail(detailEl, all.find(function (s) { return s.id === id; }), cfg);
      var condEl = document.getElementById("conditions");
      if (condEl) { condEl.innerHTML = conditionsHTML(cfg); if (!condEl.innerHTML) condEl.style.display = "none"; }
      if (formEl) buildForm(formEl, ADM ? res[0].sejours || [] : all.filter(function (s) { return !fini(s); }), cfg, res[2], ADM ? ADM.sejour : detailEl ? (id || "__none__") : null);
    })
    .catch(function (e) { console.error(e); if (listEl) listEl.innerHTML = '<div class="empty">Erreur de chargement.</div>'; });
})();
