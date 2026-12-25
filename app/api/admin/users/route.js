import { json } from '@/lib/http.js';
import { admin, ok } from '@/lib/db.js';
import { guard, root } from '@/lib/admin.js';

const SIZE = 25;
export const GET = guard(async req => {
  const s = new URL(req.url).searchParams, page = Math.max(0, Math.min(1e5, parseInt(s.get('page'), 10) || 0));
  const d = ok(await admin().rpc('admin_users', { p_q: (s.get('q') || '').slice(0, 80), p_limit: SIZE, p_offset: page * SIZE }));
  return json({ total: d.total, size: SIZE, rows: d.rows.map(p => ({ ...p, root: root(p) })) });
});
