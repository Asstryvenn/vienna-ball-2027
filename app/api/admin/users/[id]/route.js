import { json, fail, body, uuid } from '@/lib/http.js';
import { admin, ok, profile, patch } from '@/lib/db.js';
import { guard, log, root } from '@/lib/admin.js';

const find = async ctx => { const id = uuid((await ctx.params).id); return id ? profile(id) : null; };
export const PATCH = guard(async (req, ctx) => {
  const p = await find(ctx), b = await body(req, 2000), v = {};
  if (!p) return fail('noUser', 404);
  /* nobody can lock the owner out, not even another admin */
  if (p.id === ctx.me.id || root(p)) return fail('owner');
  if (b.role !== undefined) { if (!['user', 'admin'].includes(b.role)) return fail('bad'); v.role = b.role; }
  if (b.blocked !== undefined) {
    if (typeof b.blocked !== 'boolean') return fail('bad');
    v.blocked = b.blocked;
    if (b.blocked) Object.assign(v, { session_from: new Date().toISOString(), notify_email: false });
  }
  if (!Object.keys(v).length) return fail('empty');
  await patch(p.id, v);
  await log(ctx.me, 'user', p.id, b);
  return json({ ok: true });
}, 1);
export const DELETE = guard(async (req, ctx) => {
  const p = await find(ctx);
  if (!p) return fail('noUser', 404);
  if (p.id === ctx.me.id || root(p)) return fail('owner');
  ok(await admin().auth.admin.deleteUser(p.id));
  await log(ctx.me, 'delete', p.id);
  return json({ ok: true });
}, 1);
