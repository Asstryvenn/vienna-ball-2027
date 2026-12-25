import { json, fail, body, uuid } from '@/lib/http.js';
import { admin, ok } from '@/lib/db.js';
import { guard, log } from '@/lib/admin.js';
import { AL_STATUS } from '@/lib/ball.js';

export const GET = guard(async () => json({ rows: ok(await admin().from('alumni_requests').select('*').order('created_at', { ascending: false }).limit(1000)) }));
export const PATCH = guard(async (req, ctx) => {
  const b = await body(req, 3000), id = uuid(b.id), v = {};
  if (!id) return fail('bad');
  if (b.status !== undefined) { if (!AL_STATUS.includes(b.status)) return fail('bad'); v.status = b.status; }
  if (b.admin_note !== undefined) v.admin_note = typeof b.admin_note === 'string' && b.admin_note.trim() ? b.admin_note.trim().slice(0, 500) : null;
  if (!Object.keys(v).length) return fail('empty');
  ok(await admin().from('alumni_requests').update({ ...v, updated_at: new Date().toISOString() }).eq('id', id));
  await log(ctx.me, 'alumni', id, v);
  return json({ ok: true });
});
