// Админка: кто зарегистрировался, подтверждение оплаты, правка данных, проверка билетов на входе, настройки бала.
(function () {
  var app = document.getElementById("adm-app");
  if (!app) return;
  var V = window.VB, h = V.h, sb = V.client;
  var STATUS = { pending: "Ожидает оплаты", paid: "Оплачено", cancelled: "Отменена" };

  if (!V.ready) {
    app.appendChild(h("div", { class: "acc-card" }, h("h2", { class: "acc-title", text: "База не подключена" }),
      h("p", { text: "Впишите адрес и ключ Supabase в config.js." })));
    return;
  }

  var regs = [], settings = {}, alumni = [], alumniErr = null, view = "alumni", filter = { q: "", status: "all" }, afilter = { q: "", status: "all" };
  var stream = null, scanTimer = 0;

  function stopScan() {
    if (scanTimer) cancelAnimationFrame(scanTimer); scanTimer = 0;
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
  }

  function loadAll() {
    return Promise.all([
      sb.from("registrations").select("*").order("created_at", { ascending: false }),
      sb.from("settings").select("data").eq("id", 1).maybeSingle()
    ]).then(function (res) {
      if (res[0].error) throw res[0].error;
      regs = res[0].data || [];
      settings = (res[1].data && res[1].data.data) || {};
      return loadAlumni();
    });
  }

  function loadAlumni() {
    return sb.from("alumni_requests").select("*").order("created_at", { ascending: false }).then(function (r) {
      alumniErr = r.error || null;
      alumni = r.data || [];
    });
  }

  function intro(title, lines) {
    return h("div", { class: "adm-intro" }, h("h2", { text: title }), lines.map(function (t) { return typeof t === "string" ? h("p", { text: t }) : t; }));
  }

  function badge(st) { return h("span", { class: "badge " + (st === "paid" ? "ok" : st === "cancelled" ? "bad" : "wait"), text: STATUS[st] || st }); }

  function update(id, patch) {
    return sb.from("registrations").update(patch).eq("id", id).select().maybeSingle().then(function (r) {
      if (r.error) { alert(V.errText(r.error)); return null; }
      if (!r.data) { alert("Не удалось сохранить: нет доступа."); return null; }
      regs = regs.map(function (x) { return x.id === id ? r.data : x; });
      return r.data;
    });
  }

  /* ---------- сводка ---------- */
  function stats() {
    var c = { all: regs.length, pending: 0, paid: 0, cancelled: 0, pairs: 0, inside: 0, people: 0 };
    regs.forEach(function (r) {
      c[r.status]++;
      if (r.status !== "cancelled") { c.people += r.has_pair ? 2 : 1; if (r.has_pair) c.pairs++; }
      if (r.checked_in_at) c.inside++; if (r.pair_checked_in_at) c.inside++;
    });
    function s(n, l) { return h("div", { class: "stat" }, h("b", { text: String(n) }), h("span", { text: l })); }
    return h("div", { class: "adm-stats" }, s(c.all, "регистраций"), s(c.paid, "оплачено"), s(c.pending, "ждут оплаты"),
      s(c.pairs, "с парой"), s(c.people, "гостей всего"), s(c.inside, "уже на балу"));
  }

  /* ---------- список ---------- */
  function editForm(r, done) {
    function f(k, label, type) {
      return h("label", { class: "acc-field" }, h("span", { text: label }),
        h("input", { name: k, type: type || "text", value: r[k] == null ? "" : r[k], maxlength: k === "admin_note" ? 500 : 120 }));
    }
    var form = h("form", { class: "adm-edit" },
      f("first_name", "Имя"), f("last_name", "Фамилия"), f("grade", "Класс"), f("phone", "Телефон", "tel"),
      h("label", { class: "acc-check" }, h("input", { type: "checkbox", name: "has_pair", checked: !!r.has_pair }), h("span", { text: "С парой из другой школы" })),
      f("pair_name", "Пара: имя и фамилия"), f("pair_school", "Пара: школа"), f("pair_phone", "Пара: телефон", "tel"),
      f("admin_note", "Заметка (видите только вы)"),
      h("div", { class: "adm-actions" }, h("button", { class: "acc-btn solid", type: "submit", text: "Сохранить" }),
        h("button", { class: "acc-btn", type: "button", text: "Отмена", onclick: function () { done(null); } })));
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var g = function (n) { return form.elements[n].value.trim(); };
      var patch = { first_name: g("first_name"), last_name: g("last_name"), grade: g("grade"), phone: g("phone"),
        has_pair: form.elements.has_pair.checked, pair_name: g("pair_name") || null, pair_school: g("pair_school") || null,
        pair_phone: g("pair_phone") || null, admin_note: g("admin_note") || null };
      update(r.id, patch).then(function (x) { if (x) done(x); });
    });
    return form;
  }

  function row(r) {
    var li = h("li", { class: "adm-row" });
    function paint() {
      V.clear(li);
      var name = r.first_name + " " + r.last_name;
      li.appendChild(h("div", { class: "adm-main" },
        h("p", { class: "adm-name" }, h("b", { text: name }), " ", h("span", { class: "muted", text: r.grade + " класс" }), " ", badge(r.status)),
        h("p", { class: "muted" }, h("a", { href: "tel:" + r.phone.replace(/[^\d+]/g, ""), text: r.phone }), " · ", r.email || ""),
        r.has_pair ? h("p", { text: "Пара: " + (r.pair_name || "") + ", " + (r.pair_school || "") + (r.pair_phone ? ", " + r.pair_phone : "") }) : null,
        h("p", { class: "muted", text: "Зарегистрирован " + V.fmtDate(r.created_at) +
          (r.checked_in_at ? " · пришёл " + V.fmtDate(r.checked_in_at) : "") + (r.pair_checked_in_at ? " · пара пришла " + V.fmtDate(r.pair_checked_in_at) : "") }),
        r.admin_note ? h("p", { class: "adm-note", text: "Заметка: " + r.admin_note }) : null));
      var act = h("div", { class: "adm-actions" });
      function b(label, cls, fn) { act.appendChild(h("button", { class: "acc-btn " + (cls || ""), type: "button", text: label, onclick: fn })); }
      if (r.status !== "paid") b("Оплачено", "solid", function () { set({ status: "paid" }); });
      if (r.status !== "pending") b("Ожидает оплаты", "", function () { set({ status: "pending" }); });
      if (r.status !== "cancelled") b("Отменить", "", function () { if (confirm("Отменить регистрацию " + name + "?")) set({ status: "cancelled" }); });
      b("Изменить", "", function () { V.clear(li); li.appendChild(editForm(r, function (x) { if (x) r = x; paint(); refreshStats(); })); });
      b("Удалить", "danger", function () {
        if (!confirm("Удалить регистрацию " + name + " навсегда? Это нельзя отменить.")) return;
        sb.from("registrations").delete().eq("id", r.id).then(function (res) {
          if (res.error) { alert(V.errText(res.error)); return; }
          regs = regs.filter(function (x) { return x.id !== r.id; }); li.remove(); refreshStats();
        });
      });
      li.appendChild(act);
    }
    function set(p) { update(r.id, p).then(function (x) { if (x) { r = x; paint(); refreshStats(); } }); }
    paint();
    return li;
  }

  var statsBox, listBox;
  function refreshStats() { if (statsBox) { var n = stats(); statsBox.replaceWith(n); statsBox = n; } }
  function paintList() {
    V.clear(listBox);
    var q = filter.q.toLowerCase();
    var shown = regs.filter(function (r) {
      if (filter.status !== "all" && r.status !== filter.status) return false;
      if (!q) return true;
      return [r.first_name, r.last_name, r.grade, r.phone, r.email, r.pair_name, r.pair_school].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    if (!shown.length) listBox.appendChild(h("li", { class: "muted", text: regs.length ? "Никого не нашли." : "Пока никто не зарегистрировался." }));
    shown.forEach(function (r) { listBox.appendChild(row(r)); });
  }

  function csv() {
    var cols = [["first_name", "Имя"], ["last_name", "Фамилия"], ["grade", "Класс"], ["phone", "Телефон"], ["email", "Почта"],
      ["status", "Статус"], ["has_pair", "С парой"], ["pair_name", "Пара"], ["pair_school", "Школа пары"], ["pair_phone", "Телефон пары"],
      ["created_at", "Регистрация"], ["checked_in_at", "Пришёл"], ["pair_checked_in_at", "Пара пришла"], ["admin_note", "Заметка"]];
    function cell(v) {
      var s = v === null || v === undefined ? "" : v === true ? "да" : v === false ? "нет" : String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // защита от формул в Excel
      return '"' + s.replace(/"/g, '""') + '"';
    }
    var lines = [cols.map(function (c) { return cell(c[1]); }).join(";")];
    regs.forEach(function (r) { lines.push(cols.map(function (c) { return cell(c[0] === "status" ? STATUS[r.status] : r[c[0]]); }).join(";")); });
    var blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var a = h("a", { href: URL.createObjectURL(blob), download: "vienna-ball-registrations.csv" });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function listView() {
    statsBox = stats();
    listBox = h("ul", { class: "adm-list" });
    var search = h("input", { type: "search", placeholder: "Поиск: имя, класс, телефон, пара", "aria-label": "Поиск", value: filter.q,
      oninput: function () { filter.q = search.value; paintList(); } });
    var sel = h("select", { "aria-label": "Статус", onchange: function () { filter.status = sel.value; paintList(); } },
      [["all", "Все"], ["pending", "Ожидают оплаты"], ["paid", "Оплачено"], ["cancelled", "Отменённые"]].map(function (o) {
        return h("option", { value: o[0], selected: filter.status === o[0], text: o[1] });
      }));
    var open = !!settings.registration_open;
    var wrap = h("div", null,
      intro("Регистрации учеников на бал", [
        "Здесь ученики, которые зарегистрировались на бал в личном кабинете. Когда ученик оплатил билет, нажмите «Оплачено», и его QR-билет начнёт работать на входе.",
        h("p", { class: "adm-flag " + (open ? "ok" : "wait"), text: open ? "Регистрация открыта: ученики могут записываться." : "Регистрация сейчас закрыта. Откройте её во вкладке «Настройки», когда начнётся продажа билетов." })
      ]),
      statsBox,
      h("div", { class: "adm-tools" }, search, sel,
        h("button", { class: "acc-btn", type: "button", text: "Обновить", onclick: function () { loadAll().then(paint); } }),
        h("button", { class: "acc-btn", type: "button", text: "Скачать Excel (CSV)", onclick: csv })),
      listBox);
    paintList();
    return wrap;
  }

  /* ---------- проверка билетов ---------- */
  function scanView() {
    var out = h("div", { class: "scan-out", "aria-live": "polite" });
    var video = h("video", { class: "scan-video", playsinline: true, muted: true, hidden: true });
    var canvas = document.createElement("canvas");
    var lastCode = "", lastAt = 0;
    function show(code) {
      V.clear(out);
      var m = /^VB1:([0-9a-f-]{36})$/i.exec(code.trim()) || /^([0-9a-f-]{36})$/i.exec(code.trim());
      if (!m) { out.appendChild(h("p", { class: "badge bad", text: "Это не билет Vienna Ball" })); return; }
      var id = m[1].toLowerCase();
      out.appendChild(h("p", { class: "muted", text: "Проверяем…" }));
      sb.from("registrations").select("*").or("ticket_code.eq." + id + ",pair_ticket_code.eq." + id).maybeSingle().then(function (res) {
        V.clear(out);
        if (res.error) { out.appendChild(h("p", { class: "badge bad", text: V.errText(res.error) })); return; }
        verdict(id, res.data);
      });
    }
    function verdict(id, r) {
      if (!r) { out.appendChild(h("p", { class: "badge bad", text: "Билет не найден" })); return; }
      regs = regs.map(function (x) { return x.id === r.id ? r : x; });
      var isPair = r.pair_ticket_code === id;
      if (isPair && !r.has_pair) { out.appendChild(h("p", { class: "badge bad", text: "Билет пары не действует" })); return; }
      var who = isPair ? r.pair_name + " (пара " + r.first_name + " " + r.last_name + ", " + r.pair_school + ")" : r.first_name + " " + r.last_name + ", " + r.grade + " класс";
      var inAt = isPair ? r.pair_checked_in_at : r.checked_in_at;
      out.appendChild(h("p", { class: "scan-name", text: who }));
      if (r.status !== "paid") { out.appendChild(h("p", { class: "badge bad", text: "Не пускать: " + STATUS[r.status] })); return; }
      if (inAt) { out.appendChild(h("p", { class: "badge bad", text: "Уже прошёл в " + V.fmtDate(inAt) })); return; }
      out.appendChild(h("p", { class: "badge ok", text: "Билет действует" }));
      out.appendChild(h("button", { class: "acc-btn solid", type: "button", text: "Отметить вход", onclick: function (ev) {
        ev.target.disabled = true;
        var p = {}; p[isPair ? "pair_checked_in_at" : "checked_in_at"] = new Date().toISOString();
        update(r.id, p).then(function (x) { if (x) { V.clear(out); out.appendChild(h("p", { class: "badge ok", text: "Вход отмечен: " + who })); } });
      } }));
    }
    function tick() {
      if (!stream) return;
      if (video.readyState >= 2) {
        var w = video.videoWidth, hh = video.videoHeight, k = Math.min(1, 640 / w);
        canvas.width = w * k; canvas.height = hh * k;
        var cx = canvas.getContext("2d", { willReadFrequently: true });
        cx.drawImage(video, 0, 0, canvas.width, canvas.height);
        var img = cx.getImageData(0, 0, canvas.width, canvas.height);
        var res = window.jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
        if (res && res.data && (res.data !== lastCode || Date.now() - lastAt > 4000)) {
          lastCode = res.data; lastAt = Date.now();
          if (navigator.vibrate) navigator.vibrate(60);
          show(res.data);
        }
      }
      scanTimer = requestAnimationFrame(tick);
    }
    var camBtn = h("button", { class: "acc-btn solid", type: "button", text: "Включить камеру", onclick: function () {
      if (stream) { stopScan(); video.hidden = true; camBtn.textContent = "Включить камеру"; return; }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { alert("Камера недоступна в этом браузере. Введите код вручную."); return; }
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }).then(function (s) {
        stream = s; video.srcObject = s; video.hidden = false; video.play(); camBtn.textContent = "Выключить камеру"; tick();
      }).catch(function () { alert("Нет доступа к камере. Разрешите камеру в настройках браузера."); });
    } });
    var manual = h("input", { type: "text", placeholder: "Код билета вручную", "aria-label": "Код билета" });
    return h("div", { class: "acc-card" },
      h("h2", { class: "acc-title", text: "Проверка билетов на входе" }),
      h("p", { class: "acc-lead", text: "Наведите камеру на QR-код гостя. Перед балом нажмите «Обновить» во вкладке «Регистрации», чтобы список был свежим." }),
      camBtn, video,
      h("form", { class: "adm-tools", onsubmit: function (e) { e.preventDefault(); show(manual.value); } }, manual,
        h("button", { class: "acc-btn", type: "submit", text: "Проверить" })),
      out);
  }

  /* ---------- выпускники ---------- */
  var HELP = { money: "Деньгами", organization: "С организацией", company: "Связями с компанией" };
  var ASTATUS = { "new": "Новая", contacted: "Связались", helped: "Помог(ла)", declined: "Отказ" };
  function alumniView() {
    if (alumniErr) {
      return h("div", { class: "acc-card" }, h("h2", { class: "acc-title", text: "Заявки выпускников" }),
        h("p", { text: "Таблица заявок ещё не создана в базе. Запустите обновлённый backend/schema.sql в Supabase → SQL Editor." }));
    }
    var box = h("ul", { class: "adm-list" });
    var c = { all: alumni.length, "new": 0, contacted: 0, helped: 0, declined: 0, money: 0 };
    alumni.forEach(function (a) { c[a.status]++; if ((a.help || []).indexOf("money") >= 0) c.money++; });
    function s(n, l) { return h("div", { class: "stat" }, h("b", { text: String(n) }), h("span", { text: l })); }
    var statsEl = h("div", { class: "adm-stats" }, s(c.all, "заявок"), s(c["new"], "новых"), s(c.contacted, "связались"),
      s(c.helped, "помогли"), s(c.money, "готовы деньгами"));
    function waLink(phone) { var d = String(phone || "").replace(/\D/g, ""); if (d.length === 11 && d[0] === "8") d = "7" + d.slice(1); return d.length >= 10 ? "https://wa.me/" + d : null; }
    function patch(a, p) {
      return sb.from("alumni_requests").update(p).eq("id", a.id).select().maybeSingle().then(function (r) {
        if (r.error || !r.data) { alert(r.error ? V.errText(r.error) : "Не удалось сохранить: нет доступа."); return null; }
        alumni = alumni.map(function (x) { return x.id === a.id ? r.data : x; });
        return r.data;
      });
    }
    function item(a) {
      var sel = h("select", { class: "adm-status", "aria-label": "Статус заявки", onchange: function () { patch(a, { status: sel.value }).then(function (x) { if (x) paint(); }); } },
        Object.keys(ASTATUS).map(function (k) { return h("option", { value: k, selected: a.status === k, text: ASTATUS[k] }); }));
      var note = h("input", { type: "text", maxlength: 500, value: a.admin_note || "", placeholder: "Например: ведёт Медина, обещал 50 000 тнг", "aria-label": "Заметка" });
      var saved = h("span", { class: "adm-saved", role: "status" });
      var wa = waLink(a.phone);
      var tel = "tel:" + String(a.phone).replace(/[^\d+]/g, "");
      return h("li", { class: "adm-row al-row" },
        h("div", { class: "al-head" },
          h("div", null,
            h("p", { class: "al-name", text: a.name }),
            h("p", { class: "muted", text: "Заявка от " + V.fmtDate(a.created_at) })),
          h("span", { class: "badge " + (a.status === "helped" ? "ok" : a.status === "declined" ? "bad" : "wait"), text: ASTATUS[a.status] || a.status })),
        h("p", { class: "al-chips" }, (a.help || []).map(function (x) { return h("span", { class: "chip", text: HELP[x] || x }); })),
        h("div", { class: "al-contact" },
          h("a", { class: "acc-btn solid", href: tel, text: "Позвонить " + a.phone }),
          wa ? h("a", { class: "acc-btn", href: wa, target: "_blank", rel: "noopener noreferrer", text: "Написать в WhatsApp" }) : null),
        h("div", { class: "al-manage" },
          h("label", { class: "acc-field" }, h("span", { text: "Статус" }), sel),
          h("label", { class: "acc-field al-note" }, h("span", { text: "Заметка для команды" }), note),
          h("button", { class: "acc-btn", type: "button", text: "Сохранить заметку", onclick: function () {
            patch(a, { admin_note: note.value.trim() || null }).then(function (x) { if (x) { saved.textContent = "Сохранено"; setTimeout(function () { saved.textContent = ""; }, 2500); } });
          } }), saved));
    }
    function paintAl() {
      V.clear(box);
      var q = afilter.q.toLowerCase();
      var list = alumni.filter(function (a) {
        if (afilter.status !== "all" && a.status !== afilter.status) return false;
        return !q || (a.name + " " + a.phone + " " + (a.admin_note || "")).toLowerCase().indexOf(q) >= 0;
      });
      if (!list.length) box.appendChild(h("li", { class: "adm-empty" }, alumni.length ? "Ничего не найдено. Измените поиск или статус." :
        "Заявок пока нет. Отправьте выпускникам ссылку на форму: vienna-ball.xyz/zayavka/"));
      list.forEach(function (a) { box.appendChild(item(a)); });
    }
    function csvAl() {
      var rows = [["Имя", "Телефон", "Чем поможет", "Статус", "Заметка", "Дата"]].concat(alumni.map(function (a) {
        return [a.name, a.phone, (a.help || []).map(function (x) { return HELP[x] || x; }).join(", "), ASTATUS[a.status] || a.status, a.admin_note || "", V.fmtDate(a.created_at)];
      }));
      var text = "\ufeff" + rows.map(function (r) { return r.map(function (v) { v = String(v == null ? "" : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(";"); }).join("\r\n");
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" })); a.download = "vienna-ball-alumni.csv";
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }
    var search = h("input", { type: "search", placeholder: "Поиск: имя, телефон, заметка", "aria-label": "Поиск", value: afilter.q,
      oninput: function () { afilter.q = search.value; paintAl(); } });
    var fsel = h("select", { "aria-label": "Статус", onchange: function () { afilter.status = fsel.value; paintAl(); } },
      [["all", "Все"]].concat(Object.keys(ASTATUS).map(function (k) { return [k, ASTATUS[k]]; })).map(function (o) {
        return h("option", { value: o[0], selected: afilter.status === o[0], text: o[1] });
      }));
    paintAl();
    var link = "https://vienna-ball.xyz/zayavka/";
    var copied = h("span", { class: "adm-saved", role: "status" });
    return h("div", null,
      intro("Заявки выпускников", [
        "Сюда приходят заявки с формы на сайте. Позвоните или напишите человеку, потом поменяйте статус и оставьте заметку, кто ведёт и о чём договорились.",
        h("p", { class: "adm-link" }, "Ссылка на форму: ", h("b", { text: link }), " ",
          h("button", { class: "acc-link", type: "button", text: "Скопировать", onclick: function () {
            (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { copied.textContent = "Скопировано"; }, function () { copied.textContent = "Скопируйте вручную"; });
          } }), " ", copied)
      ]),
      statsEl,
      h("div", { class: "adm-tools" }, search, fsel,
        h("button", { class: "acc-btn", type: "button", text: "Обновить", onclick: function () { loadAlumni().then(paint); } }),
        h("button", { class: "acc-btn", type: "button", text: "Скачать Excel (CSV)", onclick: csvAl })),
      box);
  }

  /* ---------- настройки ---------- */
  var FIELDS = [
    ["registration_open", "Регистрация открыта", "bool"],
    ["date_text", "Дата (как показывать)", "text", "Например: 23 января 2027, суббота"],
    ["ball_date", "Дата и время для таймера", "datetime"],
    ["time_text", "Время", "text", "Например: сбор гостей в 17:30, начало в 18:00"],
    ["venue", "Место", "text"], ["address", "Адрес", "text"],
    ["map_url", "Ссылка на карту (2ГИС или Google Maps)", "url"],
    ["schedule", "Программа вечера", "area"], ["dress_code", "Дресс-код", "area"],
    ["price", "Цена билета", "text", "Например: 15 000 ₸"],
    ["payment_info", "Как оплатить (видят зарегистрированные)", "area"],
    ["ticket_note", "Подпись под билетом", "area"],
    ["fund_goal", "Цель сбора, ₸", "number"], ["fund_raised", "Собрано, ₸", "number"],
    ["fund_updated", "Дата обновления сбора", "date"]
  ];
  function settingsView() {
    var msg = h("p", { class: "acc-msg", role: "status", "aria-live": "polite" });
    var form = h("form", { class: "acc-card adm-settings" }, h("h2", { class: "acc-title", text: "Настройки бала" }),
      h("p", { class: "acc-lead", text: "Всё, что здесь сохраните, сразу появится в кабинетах учеников и на главной странице (сбор и дата)." }));
    FIELDS.forEach(function (f) {
      var k = f[0], v = settings[k], input;
      if (f[2] === "bool") { form.appendChild(h("label", { class: "acc-check" }, h("input", { type: "checkbox", name: k, checked: !!v }), h("span", { text: f[1] }))); return; }
      if (f[2] === "area") input = h("textarea", { name: k, rows: 4, maxlength: 2000 }, v == null ? "" : String(v));
      else {
        var val = v == null ? "" : String(v);
        if (f[2] === "datetime" && val) { var d = new Date(val); if (!isNaN(d)) val = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
        input = h("input", { name: k, type: f[2] === "datetime" ? "datetime-local" : f[2], value: val, maxlength: 300, min: f[2] === "number" ? 0 : null });
      }
      form.appendChild(h("label", { class: "acc-field" }, h("span", { text: f[1] }), input, f[3] ? h("small", { class: "acc-hint", text: f[3] }) : null));
    });
    form.appendChild(h("button", { class: "acc-btn solid", type: "submit", text: "Сохранить настройки" }));
    form.appendChild(msg);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var data = Object.assign({}, settings);
      FIELDS.forEach(function (f) {
        var el = form.elements[f[0]];
        if (f[2] === "bool") data[f[0]] = el.checked;
        else if (f[2] === "number") data[f[0]] = Math.max(0, Number(el.value) || 0);
        else if (f[2] === "datetime") data[f[0]] = el.value ? new Date(el.value).toISOString() : "";
        else data[f[0]] = el.value.trim();
      });
      if (data.map_url && !V.safeUrl(data.map_url)) { msg.textContent = "Ссылка на карту должна начинаться с https://"; return; }
      sb.from("settings").update({ data: data }).eq("id", 1).select().maybeSingle().then(function (r) {
        if (r.error || !r.data) { msg.textContent = r.error ? V.errText(r.error) : "Нет доступа."; return; }
        settings = r.data.data; msg.textContent = "Сохранено.";
      });
    });
    return form;
  }

  /* ---------- каркас ---------- */
  var session = null;
  function paint() {
    stopScan();
    V.clear(app);
    var tabs = h("nav", { class: "acc-tabs adm-tabs", "aria-label": "Разделы админки" });
    var newAl = alumni.filter(function (a) { return a.status === "new"; }).length;
    [["alumni", "Выпускники" + (newAl ? " · " + newAl + " новых" : "")], ["list", "Регистрации на бал" + (regs.length ? " · " + regs.length : "")], ["scan", "Вход на бал (QR)"], ["settings", "Настройки"]].forEach(function (t) {
      tabs.appendChild(h("button", { type: "button", class: view === t[0] ? "on" : "", "aria-pressed": view === t[0] ? "true" : "false", text: t[1],
        onclick: function () { view = t[0]; paint(); } }));
    });
    app.appendChild(h("div", { class: "acc-top" }, h("p", { class: "acc-who" }, "Вы вошли как ", h("b", { text: session.user.email })),
      h("button", { class: "acc-link", type: "button", text: "Выйти", onclick: function () { sb.auth.signOut(); } })));
    app.appendChild(tabs);
    app.appendChild(view === "scan" ? scanView() : view === "settings" ? settingsView() : view === "alumni" ? alumniView() : listView());
  }

  var last = "none";
  sb.auth.onAuthStateChange(function (ev, s) {
    var key = s ? s.user.id : "";
    if (ev === "TOKEN_REFRESHED" || key === last) return;
    last = key; session = s;
    setTimeout(function () {
      stopScan();
      V.clear(app);
      if (!s) { V.login(app, { title: "Вход в админку", lead: "Только для министра экономики и финансов.", password: true }); return; }
      app.appendChild(h("p", { class: "acc-loading", text: "Проверяем доступ…" }));
      sb.rpc("is_admin").then(function (r) {
        if (r.error || r.data !== true) {
          V.clear(app);
          app.appendChild(h("div", { class: "acc-card" }, h("h2", { class: "acc-title", text: "Нет доступа" }),
            h("p", { text: "Этот аккаунт не администратор." }),
            h("button", { class: "acc-btn", type: "button", text: "Выйти", onclick: function () { sb.auth.signOut(); } })));
          return;
        }
        loadAll().then(paint).catch(function (e) { V.clear(app); app.appendChild(h("p", { class: "acc-msg", text: V.errText(e) })); });
      });
    }, 0);
  });
})();
