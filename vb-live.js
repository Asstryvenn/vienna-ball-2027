// Живые настройки бала из админки (сбор, дата). Если база не подключена, берём fund.json.
(function () {
  var c = window.VB_CONFIG || {};
  var local = function () {
    return fetch("fund.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  };
  var remote = c.supabaseUrl && /^https:\/\//.test(c.supabaseUrl) && c.supabaseKey
    ? fetch(c.supabaseUrl.replace(/\/$/, "") + "/rest/v1/settings?id=eq.1&select=data", { headers: { apikey: c.supabaseKey }, cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (a) { return (a && a[0] && a[0].data) || null; })
        .catch(function () { return null; })
    : Promise.resolve(null);
  window.vbSettings = remote.then(function (s) { return s || {}; });
  window.vbFund = function () {
    return remote.then(function (s) {
      if (s && typeof s.fund_raised === "number") return { goal: Number(s.fund_goal) || 4000000, raised: s.fund_raised, updated: s.fund_updated || "" };
      return local();
    });
  };
})();
