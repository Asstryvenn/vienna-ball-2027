// Живые настройки бала из админки (сбор, дата). Если сервер недоступен, берём fund.json.
(function () {
  var local = function () {
    return fetch("/fund.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  };
  var remote = fetch("/api/ball", { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .catch(function () { return null; });
  window.vbSettings = remote.then(function (s) { return s || {}; });
  window.vbFund = function () {
    return remote.then(function (s) {
      if (s && typeof s.fund_raised === "number") return { goal: Number(s.fund_goal) || 4000000, raised: s.fund_raised, updated: s.fund_updated || "" };
      return local();
    });
  };
})();
