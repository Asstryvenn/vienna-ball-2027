import { route, json, fail, body, mail, esc, jpeg } from '@/lib/http.js';
import { admin, ok } from '@/lib/db.js';
import { me } from '@/lib/session.js';
import { send, mailOn } from '@/lib/mail.js';
import { over, ipOf } from '@/lib/limit.js';
import { site } from '@/config/site.js';

const KINDS = ['support', 'bug', 'idea'];
const cut = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
export const POST = route(async req => {
  const b = await body(req, 900_000), text = cut(b.text, 4000), email = b.email ? mail(b.email) : '';
  if (!KINDS.includes(b.kind) || text.length < 5) return fail('text');
  if ((b.kind === 'support' || b.email) && !email) return fail('email');
  /* the address itself is not stored, only its fingerprint in the counter */
  if (await over('fb:' + ipOf(req), 10, 3600)) return fail('many', 429);
  const src = b.info && typeof b.info === 'object' && !Array.isArray(b.info) ? b.info : {};
  const info = Object.fromEntries(['page', 'browser', 'screen'].filter(k => src[k]).map(k => [k, String(src[k]).slice(0, 300)]));
  const p = await me();
  ok(await admin().from('feedback').insert({ user_id: p?.id || null, kind: b.kind, text, email: email || null, info, screenshot: jpeg(b.shot, 800_000) }));
  /* an email to the team. If it fails, the message is still in the admin panel */
  if (process.env.SUPPORT_EMAIL && mailOn()) try {
    await send({ to: process.env.SUPPORT_EMAIL, subject: `${site.name}: ${b.kind}`, text: `${text}\n\n${email || p?.email || ''}\n${JSON.stringify(info)}`, html: `<p style="white-space:pre-wrap">${esc(text)}</p><p>${esc(email || p?.email || '')}</p><p>${esc(JSON.stringify(info))}</p>`, replyTo: email || p?.email });
  } catch (e) { console.error(e); }
  return json({ ok: true });
});
