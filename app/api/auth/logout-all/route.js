import { route, json, fail } from '@/lib/http.js';
import { patch } from '@/lib/db.js';
import { me, clear } from '@/lib/session.js';

/* every session started before this minute stops working */
export const POST = route(async () => {
  const p = await me();
  if (!p) return fail('signin', 401);
  await patch(p.id, { session_from: new Date().toISOString() });
  await clear();
  return json({ ok: true });
});
