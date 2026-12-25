import { admin } from '@/lib/db.js';
export const dynamic = 'force-dynamic';
/* for a check after launch: does the server see the database. No details, the answer is cached for a minute */
let at = 0, db = false;
export const GET = async () => {
  if (Date.now() - at > 60_000) {
    at = Date.now();
    try { db = !(await admin().from('profiles').select('id').limit(1)).error; } catch { db = false; }
  }
  return Response.json({ ok: true, db }, { headers: { 'cache-control': 'no-store' } });
};
