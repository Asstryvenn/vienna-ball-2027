// Общее для кабинета и админки: подключение к Supabase, вход, мелкие помощники.
(function () {
  var cfg = window.VB_CONFIG || {};
  var client = null;
  var ready = !!(cfg.supabaseUrl && /^https:\/\//.test(cfg.supabaseUrl) && cfg.supabaseKey && window.supabase);
  if (ready) {
    client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
      auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  }

  // h("p", {class: "x"}, "текст", child) — всё содержимое попадает как текст, не как HTML
  function h(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k.slice(0, 2) === "on" && typeof v === "function") e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, "");
      else e.setAttribute(k, String(v));
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) e.appendChild(typeof x === "string" ? document.createTextNode(x) : x); });
      else e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    }
    return e;
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function safeUrl(u) { return typeof u === "string" && /^https:\/\/[^\s"'<>]+$/.test(u) ? u : null; }
  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d)) return "";
    return d.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }
  function errText(e) {
    var m = (e && (e.message || e.error_description)) || "";
    if (/rate limit|too many/i.test(m)) return "Слишком много попыток. Подождите немного и попробуйте снова.";
    if (/expired|invalid.*(otp|token)|token.*(expired|invalid)/i.test(m)) return "Код неверный или устарел. Запросите новый.";
    if (/network|fetch/i.test(m)) return "Нет связи с сервером. Проверьте интернет.";
    if (/row-level security|permission denied/i.test(m)) return "Нет доступа к этому действию.";
    if (/duplicate key/i.test(m)) return "Вы уже зарегистрированы.";
    return "Что-то пошло не так. Попробуйте ещё раз.";
  }

  // экран входа: Google и/или код на почту
  function login(box, opts) {
    opts = opts || {};
    clear(box);
    var msg = h("p", { class: "acc-msg", role: "status", "aria-live": "polite" });
    var card = h("div", { class: "acc-card acc-login" },
      h("h2", { class: "acc-title", text: opts.title || "Вход в кабинет" }),
      opts.lead ? h("p", { class: "acc-lead", text: opts.lead }) : null
    );
    var redirectTo = location.origin + location.pathname;
    if (cfg.google !== false && !opts.noGoogle) {
      card.appendChild(h("button", { class: "acc-btn acc-google", type: "button", onclick: function () {
        msg.textContent = "";
        client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo } }).then(function (r) {
          if (r.error) msg.textContent = errText(r.error);
        });
      } }, h("span", { class: "g-mark", "aria-hidden": "true", text: "G" }), "Войти через Google"));
    }
    if (opts.password) {
      var pe = h("input", { type: "email", id: "acc-pemail", autocomplete: "username", required: true, maxlength: 120, placeholder: "name@gmail.com" });
      var pp = h("input", { type: "password", id: "acc-pass", autocomplete: "current-password", required: true, maxlength: 72, placeholder: "Ваш пароль" });
      var eye = h("button", { class: "acc-eye", type: "button", "aria-label": "Показать пароль", "aria-pressed": "false", text: "Показать", onclick: function () {
        var show = pp.type === "password"; pp.type = show ? "text" : "password";
        eye.textContent = show ? "Скрыть" : "Показать"; eye.setAttribute("aria-pressed", show ? "true" : "false");
        eye.setAttribute("aria-label", show ? "Скрыть пароль" : "Показать пароль");
      } });
      var pbtn = h("button", { class: "acc-btn solid acc-wide", type: "submit", text: "Войти в админку" });
      card.appendChild(h("form", { class: "acc-form", novalidate: true, onsubmit: function (ev) {
        ev.preventDefault();
        msg.textContent = "";
        if (!pe.value.trim() || !pp.value) { msg.textContent = "Введите почту и пароль."; return; }
        pbtn.disabled = true;
        client.auth.signInWithPassword({ email: pe.value.trim(), password: pp.value }).then(function (r) {
          pbtn.disabled = false;
          if (r.error) msg.textContent = /invalid login/i.test(r.error.message || "") ? "Неверная почта или пароль." : errText(r.error);
        });
      } }, h("label", { for: "acc-pemail", text: "Почта" }), pe, h("label", { for: "acc-pass", text: "Пароль" }), h("div", { class: "acc-pass" }, pp, eye), pbtn));
      card.appendChild(msg);
      box.appendChild(card);
      return;
    }
    if (cfg.emailCode !== false) {
      if (cfg.google !== false && !opts.noGoogle) card.appendChild(h("p", { class: "acc-or", text: "или по коду на почту" }));
      var email = h("input", { type: "email", id: "acc-email", autocomplete: "email", required: true, maxlength: 120, placeholder: "you@example.com" });
      var code = h("input", { type: "text", id: "acc-code", inputmode: "numeric", autocomplete: "one-time-code", maxlength: 10, placeholder: "123456" });
      var step2 = h("div", { class: "acc-step2", hidden: true },
        h("label", { for: "acc-code", text: "Код из письма" }), code,
        h("button", { class: "acc-btn solid", type: "submit", text: "Войти" }));
      var sendBtn = h("button", { class: "acc-btn", type: "submit", text: "Получить код" });
      var sent = false;
      var form = h("form", { class: "acc-form", novalidate: true, onsubmit: function (ev) {
        ev.preventDefault();
        msg.textContent = "";
        var em = email.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { msg.textContent = "Проверьте адрес почты."; email.focus(); return; }
        if (!sent) {
          sendBtn.disabled = true;
          client.auth.signInWithOtp({ email: em, options: { shouldCreateUser: true, emailRedirectTo: redirectTo } }).then(function (r) {
            sendBtn.disabled = false;
            if (r.error) { msg.textContent = errText(r.error); return; }
            sent = true; email.readOnly = true; sendBtn.hidden = true; step2.hidden = false;
            msg.textContent = "Мы отправили код на " + em + ". Проверьте папку «Спам», если письма нет.";
            code.focus();
          });
        } else {
          var t = code.value.replace(/\s/g, "");
          if (!/^\d{6,10}$/.test(t)) { msg.textContent = "Введите код из письма."; code.focus(); return; }
          client.auth.verifyOtp({ email: em, token: t, type: "email" }).then(function (r) {
            if (r.error) msg.textContent = errText(r.error);
          });
        }
      } }, h("label", { for: "acc-email", text: "Почта" }), email, sendBtn, step2);
      card.appendChild(form);
    }
    card.appendChild(msg);
    box.appendChild(card);
  }

  window.VB = { client: client, ready: ready, cfg: cfg, h: h, clear: clear, safeUrl: safeUrl, fmtDate: fmtDate, errText: errText, login: login };
})();
