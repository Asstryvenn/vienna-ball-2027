import { json, fail, body, uuid } from '@/lib/http.js';
import { admin, ok } from '@/lib/db.js';
import { guard, log } from '@/lib/admin.js';
import { REG_STATUS, regFields } from '@/lib/ball.js';

const COLS = 'id,first_name,last_name,grade,phone,has_pair,pair_name,pair_school,pair_phone,status,checked_in_at,pair_checked_in_at,admin_note,created_at,user_id';
export const GET = guard(async () => {
  const db = admin(), rows = ok(await db.from('ball_registrations').select(COLS).order('created_at', { ascending: false }).limit(2000));
  /* the email comes from the profile, the registration does not keep a copy */
  const ids = rows.map(r => r.user_id), emails = ids.length ? ok(await db.from('profiles').select('id,email').in('id', ids)) : [], E = Object.fromEntries(emails.map(x => [x.id, x.email]));
  const keep = COLS.split(',').filter(k => k !== 'user_id');
  return json({ rows: rows.map(r => ({ ...Object.fromEntries(keep.map(k => [k, r[k]])), email: E[r.user_id] || '' })) });
});
export const PATCH = guard(async (req, ctx) => {
  const b = await body(req, 5000), id = uuid(b.id), v = {};
  if (!id) return fail('bad');
  if (b.status !== undefined) { if (!REG_STATUS.includes(b.status)) return fail('bad'); v.status = b.status; }
  if (b.admin_note !== undefined) v.admin_note = typeof b.admin_note === 'string' && b.admin_note.trim() ? b.admin_note.trim().slice(0, 500) : null;
  if (b.fields) { const r = regFields(b.fields); if (r.error) return fail(r.error); Object.assign(v, r.v); }
  if (!Object.keys(v).length) return fail('empty');
  ok(await admin().from('ball_registrations').update({ ...v, updated_at: new Date().toISOString() }).eq('id', id));
  await log(ctx.me, 'registration', id, { status: v.status, edited: !!b.fields });
  return json({ ok: true });
});
/* deleting a registration needs a fresh emailed code */
export const DELETE = guard(async (req, ctx) => {
  const id = uuid(new URL(req.url).searchParams.get('id'));
  if (!id) return fail('bad');
  ok(await admin().from('ball_registrations').delete().eq('id', id));
  await log(ctx.me, 'registration-delete', id);
  return json({ ok: true });
}, 1);
