/* Only one job: a calm page instead of the browser error when there is no internet. Nothing else is cached, so the site never gets stuck on an old version */
const T = { en: ['No internet', 'Check the connection and try again.', 'Try again'], ru: ['Нет интернета', 'Проверь связь и попробуй ещё раз.', 'Ещё раз'], kk: ['Интернет жоқ', 'Байланысты тексеріп, қайталап көр.', 'Қайталау'] };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => {
    const l = new URL(e.request.url).pathname.split('/')[1], [h, p, b] = T[l] || T.en;
    return new Response(`<!doctype html><html lang="${T[l] ? l : 'en'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><title>${h}</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;font-family:system-ui,sans-serif;padding:24px"><h1 style="font-weight:600;letter-spacing:-.03em;margin:0">${h}</h1><p>${p}</p><p><a href="">${b}</a></p>`, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }));
});
