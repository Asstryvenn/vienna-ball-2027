import { json, fail, body, uuid } from '@/lib/http.js';
import { admin, ok } from '@/lib/db.js';
import { guard } from '@/lib/admin.js';

const ST = ['new', 'work', 'done'];
export const GET = guard(async req => {
  const s = new URL(req.url).searchParams, db = admin(), id = uuid(s.get('shot'));
  if (id) return json({ shot: ok(await db.from('feedback').select('screenshot').eq('id', id).maybeSingle())?.screenshot || null });
  let q = db.from('feedback').select('id,kind,text,email,info,has_shot,status,created_at');
  if (ST.includes(s.get('status'))) q = q.eq('status', s.get('status'));
  return json({ rows: ok(await q.order('created_at', { ascending: false }).limit(200)) });
});
export const PATCH = guard(async req => {
  const b = await body(req, 1000), id = uuid(b.id);
  if (!id || !ST.includes(b.status)) return fail('bad');
  ok(await admin().from('feedback').update({ status: b.status }).eq('id', id));
  return json({ ok: true });
});
