import { admin } from '@/lib/db.js';
import { serverOn } from '@/lib/env.js';
import { mailOn } from '@/lib/mail.js';
export const dynamic = 'force-dynamic';
/* for a check after launch: does the server see the database. No details, the answer is cached for a minute */
let at = 0, db = false;
export const GET = async () => {
  if (Date.now() - at > 60_000) {
    at = Date.now();
    try { db = !(await admin().from('profiles').select('id').limit(1)).error; } catch { db = false; }
  }
  return Response.json({ ok: true, db, server: !!serverOn(), mail: mailOn(), session: !!process.env.SESSION_SECRET, resend: !!process.env.RESEND_API_KEY, from: !!process.env.EMAIL_FROM }, { headers: { 'cache-control': 'no-store' } });
};
