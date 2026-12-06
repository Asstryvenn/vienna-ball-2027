// Личный кабинет ученика: вход, регистрация на бал, электронный билет с QR-кодом,
// где и когда, дресс-код.
(function () {
  var app = document.getElementById("acc-app");
  if (!app) return;
  var V = window.VB, h = V.h, sb = V.client;

  if (!V.ready) {
    app.appendChild(h("div", { class: "acc-card" },
      h("h2", { class: "acc-title", text: "Кабинет скоро откроется" }),
      h("p", { class: "acc-lead", text: "Регистрация на бал появится здесь. Анонс будет в Instagram студсовета." })));
    return;
  }

  var settings = {};
  function loadSettings() {
    return sb.from("settings").select("data").eq("id", 1).maybeSingle().then(function (r) {
      settings = (r.data && r.data.data) || {};
    });
  }

  function qrImg(text, label) {
    var q = window.qrcode(0, "M");
    q.addData(text); q.make();
    var url = q.createDataURL(8, 16);
    return h("img", { class: "qr", src: url, alt: label, width: 240, height: 240 });
  }

  function topbar(session) {
    return h("div", { class: "acc-top" },
      h("p", { class: "acc-who" }, "Вы вошли как ", h("b", { text: session.user.email || "" })),
      h("button", { class: "acc-link", type: "button", text: "Выйти", onclick: function () { sb.auth.signOut(); } }));
  }

  function infoBlock() {
    var s = settings, rows = [];
    function row(k, v) { if (v) rows.push(h("div", null, h("dt", { text: k }), h("dd", { text: String(v) }))); }
    row("Дата", s.date_text); row("Время", s.time_text); row("Место", s.venue); row("Адрес", s.address);
    var map = V.safeUrl(s.map_url);
    return h("section", { class: "acc-card", id: "where" },
      h("h3", { class: "acc-h", text: "Где и когда" }),
      rows.length ? h("dl", { class: "acc-dl" }, rows) : h("p", { text: "Дату и площадку объявим скоро." }),
      map ? h("p", null, h("a", { class: "acc-btn", href: map, target: "_blank", rel: "noopener noreferrer", text: "Открыть на карте" })) : null,
      s.schedule ? h("div", null, h("h4", { class: "acc-sub", text: "Программа вечера" }), h("p", { class: "pre", text: s.schedule })) : null);
  }

  function dressBlock() {
    return h("section", { class: "acc-card", id: "dress" },
      h("h3", { class: "acc-h", text: "Дресс-код" }),
      h("p", { class: "pre", text: settings.dress_code || "Вечерний. Подробности появятся здесь." }));
  }

  function ticketBlock(reg) {
    var card = h("section", { class: "acc-card acc-ticket", id: "ticket" }, h("h3", { class: "acc-h", text: "Мой билет" }));
    if (reg.status === "cancelled") {
      card.appendChild(h("p", { class: "badge bad", text: "Регистрация отменена" }));
      card.appendChild(h("p", { text: "Если это ошибка, напишите в Instagram студсовета." }));
      return card;
    }
    if (reg.status !== "paid") {
      card.appendChild(h("p", { class: "badge wait", text: "Ожидает оплаты" }));
      if (settings.price) card.appendChild(h("p", { class: "acc-price" }, "Стоимость: ", h("b", { text: String(settings.price) })));
      if (settings.payment_info) card.appendChild(h("p", { class: "pre", text: settings.payment_info }));
      card.appendChild(h("p", { class: "acc-note", text: "После оплаты министр подтвердит её, и здесь появится билет с QR-кодом." }));
      return card;
    }
    card.appendChild(h("p", { class: "badge ok", text: reg.checked_in_at ? "Вы прошли на бал" : "Оплачено" }));
    var name = reg.first_name + " " + reg.last_name;
    var tickets = h("div", { class: "qr-row" },
      h("figure", { class: "qr-card" }, qrImg("VB1:" + reg.ticket_code, "QR-код билета: " + name),
        h("figcaption", null, h("b", { text: name }), h("span", { text: "Класс " + reg.grade }))));
    if (reg.has_pair) {
      tickets.appendChild(h("figure", { class: "qr-card" }, qrImg("VB1:" + reg.pair_ticket_code, "QR-код билета пары: " + reg.pair_name),
        h("figcaption", null, h("b", { text: reg.pair_name }), h("span", { text: "Пара, " + reg.pair_school }),
          h("span", { class: "acc-note", text: reg.pair_checked_in_at ? "Пара прошла на бал" : "Отправьте этот код вашей паре" }))));
    }
    card.appendChild(tickets);
    card.appendChild(h("p", { class: "acc-note", text: settings.ticket_note || "Покажите QR-код на входе." }));
    return card;
  }

  function mineBlock(reg) {
    var rows = [
      ["Имя", reg.first_name + " " + reg.last_name], ["Класс", reg.grade], ["Телефон", reg.phone],
      ["Пара", reg.has_pair ? reg.pair_name + " (" + reg.pair_school + ")" : "Без пары из другой школы"],
      ["Дата регистрации", V.fmtDate(reg.created_at)]
    ];
    return h("section", { class: "acc-card", id: "me" },
      h("h3", { class: "acc-h", text: "Мои данные" }),
      h("dl", { class: "acc-dl" }, rows.map(function (r) { return h("div", null, h("dt", { text: r[0] }), h("dd", { text: r[1] })); })),
      h("p", { class: "acc-note", text: "Чтобы изменить данные, напишите в Instagram студсовета." }));
  }

  function field(id, label, attrs, hint) {
    var a = Object.assign({ id: id, name: id }, attrs || {});
    return h("div", { class: "acc-field" }, h("label", { for: id, text: label }), h("input", a), hint ? h("p", { class: "acc-hint", text: hint }) : null);
  }

  function regForm(session, done) {
    var msg = h("p", { class: "acc-msg", role: "status", "aria-live": "polite" });
    var pairBox = h("div", { class: "acc-pair", hidden: true },
      field("pair_name", "Имя и фамилия пары", { maxlength: 120, autocomplete: "off" }),
      field("pair_school", "Школа пары", { maxlength: 120, autocomplete: "off" }),
      field("pair_phone", "Телефон пары (по желанию)", { type: "tel", maxlength: 20, autocomplete: "off", placeholder: "+7 7__ ___ __ __" }));
    var hasPair = h("input", { type: "checkbox", id: "has_pair", onchange: function () { pairBox.hidden = !hasPair.checked; } });
    var consent = h("input", { type: "checkbox", id: "consent", required: true });
    var btn = h("button", { class: "acc-btn solid", type: "submit", text: "Зарегистрироваться" });
    var form = h("form", { class: "acc-card acc-form acc-reg", novalidate: true },
      h("h2", { class: "acc-title", text: "Регистрация на бал" }),
      h("p", { class: "acc-lead", text: "После регистрации здесь откроются билет, место и время бала и дресс-код." }),
      h("div", { class: "acc-grid" },
        field("first_name", "Имя", { required: true, maxlength: 60, autocomplete: "given-name" }),
        field("last_name", "Фамилия", { required: true, maxlength: 60, autocomplete: "family-name" }),
        field("grade", "Класс", { required: true, maxlength: 6, placeholder: "11 B", autocomplete: "off" }),
        field("phone", "Телефон (WhatsApp)", { type: "tel", required: true, maxlength: 20, autocomplete: "tel", placeholder: "+7 7__ ___ __ __" })),
      h("label", { class: "acc-check" }, hasPair, h("span", { text: "Иду с парой из другой школы" })),
      h("p", { class: "acc-hint", text: "Гости из других школ приходят только в паре с учеником НИШ ЕМН Астана-Нура. Пара из нашей школы регистрируется сама в своём кабинете." }),
      pairBox,
      h("label", { class: "acc-check" }, consent, h("span", null, "Родитель или законный представитель знает о регистрации и согласен на обработку этих данных для бала. ",
        h("a", { href: "privacy.html", text: "Политика конфиденциальности" }))),
      btn, msg);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      msg.textContent = "";
      var v = function (id) { return (form.querySelector("#" + id).value || "").trim(); };
      var data = { first_name: v("first_name"), last_name: v("last_name"), grade: v("grade"), phone: v("phone"),
        has_pair: hasPair.checked, parent_consent: consent.checked };
      var bad = null;
      if (!data.first_name) bad = "first_name"; else if (!data.last_name) bad = "last_name"; else if (!data.grade) bad = "grade";
      else if (!/^\+?[0-9 ()-]{10,20}$/.test(data.phone)) bad = "phone";
      if (data.has_pair) {
        data.pair_name = v("pair_name"); data.pair_school = v("pair_school"); data.pair_phone = v("pair_phone") || null;
        if (!bad && !data.pair_name) bad = "pair_name"; else if (!bad && !data.pair_school) bad = "pair_school";
        else if (!bad && data.pair_phone && !/^\+?[0-9 ()-]{10,20}$/.test(data.pair_phone)) bad = "pair_phone";
      }
      if (bad) { msg.textContent = bad === "phone" || bad === "pair_phone" ? "Проверьте номер телефона." : "Заполните все обязательные поля."; form.querySelector("#" + bad).focus(); return; }
      if (!data.parent_consent) { msg.textContent = "Нужно согласие родителя или законного представителя."; consent.focus(); return; }
      btn.disabled = true;
      sb.from("registrations").insert(data).then(function (r) {
        btn.disabled = false;
        if (r.error) { msg.textContent = /row-level security/i.test(r.error.message || "") ? "Регистрация сейчас закрыта." : V.errText(r.error); return; }
        done();
      });
    });
    return form;
  }

  var gen = 0;
  function render(session) {
    var my = ++gen;
    V.clear(app);
    app.appendChild(h("p", { class: "acc-loading", text: "Загружаем кабинет…" }));
    if (!session) { V.clear(app); V.login(app, { title: "Вход в кабинет", lead: "Войдите, чтобы зарегистрироваться на бал и получить электронный билет." }); return; }
    Promise.all([loadSettings(), sb.from("registrations").select("*").eq("user_id", session.user.id).maybeSingle()]).then(function (res) {
      if (my !== gen) return;
      var r = res[1];
      V.clear(app);
      app.appendChild(topbar(session));
      if (r.error) { app.appendChild(h("p", { class: "acc-msg", text: V.errText(r.error) })); return; }
      var reg = r.data;
      if (!reg) {
        if (settings.registration_open) app.appendChild(regForm(session, function () { render(session); }));
        else app.appendChild(h("div", { class: "acc-card" },
          h("h2", { class: "acc-title", text: "Регистрация скоро откроется" }),
          h("p", { class: "acc-lead", text: "Как только она начнётся, здесь появится форма. Анонс будет в Instagram студсовета." })));
        return;
      }
      app.appendChild(h("nav", { class: "acc-tabs", "aria-label": "Разделы кабинета" },
        h("a", { href: "#ticket", text: "Билет" }), h("a", { href: "#where", text: "Где и когда" }),
        h("a", { href: "#dress", text: "Дресс-код" }), h("a", { href: "#me", text: "Мои данные" })));
      app.appendChild(ticketBlock(reg));
      app.appendChild(infoBlock());
      app.appendChild(dressBlock());
      app.appendChild(mineBlock(reg));
    }).catch(function (e) { if (my !== gen) return; V.clear(app); app.appendChild(h("p", { class: "acc-msg", text: V.errText(e) })); });
  }

  var last = "none";
  sb.auth.onAuthStateChange(function (ev, session) {
    var key = session ? session.user.id : "";
    if (ev === "TOKEN_REFRESHED" || key === last) return;
    last = key;
    setTimeout(function () { render(session); }, 0);
  });
})();
