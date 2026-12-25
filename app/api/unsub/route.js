import { route } from '@/lib/http.js';
import { patch, profile } from '@/lib/db.js';
import { open } from '@/lib/session.js';
import { site } from '@/config/site.js';
import { text } from '@/config/text.js';

/* The link from an email changes nothing by itself: mail apps open links to scan them.
   The button on this page or the button in the mail app does the work */
const who = async req => { const o = open(new URL(req.url).searchParams.get('t')); return o?.k === 'unsub' ? profile(o.uid) : null; };
const C = site.mail;
const page = (l, [h, p], b = '', status = 200) => new Response(`<!doctype html><html lang="${l || site.languages[0]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${h}</title></head><body style="margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;text-align:center;padding:24px;box-sizing:border-box;background:${C.bg};color:${C.ink};font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif"><h1 style="font-size:32px;font-weight:600;letter-spacing:-.03em;margin:0 0 10px">${h}</h1><p style="margin:0 0 24px;font-size:17px;color:#4b5563">${p}</p>${b}<p style="margin:18px 0 0"><a href="/" style="color:${C.accent}">${site.name}</a></p></body></html>`, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'same-origin' } });

export const GET = route(async req => {
  const p = await who(req), t = text(p?.lang).unsub;
  return p ? page(p.lang, t.ask, `<form method="post"><button style="border:0;border-radius:100px;background:${C.accent};color:#fff;font-size:16px;font-weight:600;font-family:inherit;padding:15px 26px;cursor:pointer">${t.button}</button></form>`) : page('', t.old, '', 400);
});
export const POST = route(async req => {
  const p = await who(req), t = text(p?.lang).unsub;
  if (!p) return page('', t.old, '', 400);
  await patch(p.id, { notify_email: false });
  return page(p.lang, t.done);
});
