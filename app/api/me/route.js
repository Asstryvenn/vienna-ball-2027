import { route, json, fail, body } from '@/lib/http.js';
import { admin, ok, patch } from '@/lib/db.js';
import { me, sudo, clear } from '@/lib/session.js';
import { owner } from '@/lib/admin.js';
import { okLang } from '@/lib/lang.js';

/* the last visit, written at most every 10 minutes */
const seen = async p => {
  if (Date.now() - Date.parse(p.last_seen || 0) < 6e5) return;
  const t = new Date().toISOString(), db = admin();
  await Promise.all([db.from('profiles').update({ last_seen: t }).eq('id', p.id), db.from('activity').upsert({ user_id: p.id, day: t.slice(0, 10) })]);
};
const view = p => ({ email: p.email, name: p.name, lang: p.lang, notify_email: p.notify_email, created_at: p.created_at, admin: owner(p) });
export const GET = route(async req => {
  const p = await me();
  if (!p) return fail('signin', 401);
  await seen(p);
  if (!new URL(req.url).searchParams.has('export')) return json(view(p));
  /* everything we keep about this person. Add your own tables here when the project gets them */
  const db = admin(), tickets = ok(await db.from('feedback').select('kind,text,email,status,created_at').eq('user_id', p.id).order('created_at')), days = ok(await db.from('activity').select('day').eq('user_id', p.id)), ball = ok(await db.from('ball_registrations').select('first_name,last_name,grade,phone,has_pair,pair_name,pair_school,pair_phone,status,checked_in_at,pair_checked_in_at,created_at').eq('user_id', p.id).maybeSingle());
  return new Response(JSON.stringify({ profile: { ...view(p), last_seen: p.last_seen, terms_at: p.terms_at, data: p.data }, messages: tickets, visits: days.map(x => x.day), ball_registration: ball }, null, 2), { headers: { 'content-type': 'application/json', 'content-disposition': 'attachment; filename="my-data.json"', 'cache-control': 'no-store' } });
});
export const PATCH = route(async req => {
  const p = await me();
  if (!p) return fail('signin', 401);
  /* only these fields change here: the role and the email cannot be changed from the browser */
  const b = await body(req), v = {};
  if (typeof b.notify_email === 'boolean') v.notify_email = b.notify_email;
  if (typeof b.name === 'string') v.name = b.name.trim().slice(0, 40);
  if (typeof b.lang === 'string') v.lang = okLang(b.lang);
  if (b.data && typeof b.data === 'object' && !Array.isArray(b.data)) v.data = b.data;
  if (!Object.keys(v).length) return fail('empty');
  await patch(p.id, v);
  return json({ ok: true });
});
export const DELETE = route(async () => {
  const p = await me();
  if (!p) return fail('signin', 401);
  if (!(await sudo(p.id))) return fail('sudo', 403, { code: 'sudo' });
  /* every table points at auth.users with on delete cascade, so the rest goes too */
  ok(await admin().auth.admin.deleteUser(p.id));
  await clear();
  return json({ ok: true });
});
