// Заявка выпускника: имя, телефон и чем хочет помочь. Уходит на сервер (/api/alumni), оттуда в базу,
// админ видит её во вкладке «Выпускники» в admin.html.
(function () {
  var form = document.getElementById("al-form");
  if (!form) return;
  var msg = document.getElementById("al-msg");
  var btn = form.querySelector(".al-submit");
  var ready = !!window.fetch;

  function say(text, ok) {
    msg.textContent = text;
    msg.className = "al-msg " + (ok ? "ok" : "err");
  }

  if (!ready) {
    btn.disabled = true;
    say("Приём заявок скоро откроется. Пока можно написать нам в Instagram @nisast.studentcouncil.", false);
    return;
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var name = form.elements.name.value.replace(/\s+/g, " ").trim();
    var phone = form.elements.phone.value.trim();
    var help = Array.prototype.filter.call(form.querySelectorAll('input[name="help"]'), function (x) { return x.checked; })
      .map(function (x) { return x.value; });

    if (name.length < 2) { say("Напишите, пожалуйста, имя и фамилию.", false); form.elements.name.focus(); return; }
    if (!/^\+?[0-9 ()-]{10,20}$/.test(phone)) { say("Проверьте номер телефона, например +7 700 000 00 00.", false); form.elements.phone.focus(); return; }
    if (!help.length) { say("Выберите хотя бы один вариант, чем хотите помочь.", false); return; }

    btn.disabled = true;
    say("Отправляем…", true);
    fetch("/api/alumni", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name, phone: phone, help: help })
    }).then(function (r) {
      if (r.status === 429) { btn.disabled = false; say("Слишком много заявок с этого устройства. Попробуйте через час.", false); return "stop"; }
      if (!r.ok) throw new Error(String(r.status));
      return "ok";
    }).then(function (x) {
      if (x !== "ok") return;
      form.reset();
      Array.prototype.forEach.call(form.querySelectorAll("input, button"), function (x) { x.disabled = true; });
      say("Спасибо! Заявка отправлена. Скоро с вами свяжется кто-то из команды бала.", true);
    }).catch(function () {
      btn.disabled = false;
      say("Не получилось отправить. Проверьте интернет и попробуйте ещё раз.", false);
    });
  });
})();
