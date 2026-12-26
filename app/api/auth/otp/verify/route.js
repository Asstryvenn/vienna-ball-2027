import { route, json, fail, body } from '@/lib/http.js';
import { admin, ok, patch } from '@/lib/db.js';
import { check } from '@/lib/otp.js';
import { pre, setPre, setSession } from '@/lib/session.js';
import { over, ipOf } from '@/lib/limit.js';

const SAY = { wrong: 'code', expired: 'codeOld', locked: 'codeLocked', none: 'codeOld' };
export const POST = route(async req => {
  const s = await pre(), code = String((await body(req, 1000)).code || '');
  if (!s || s.purpose === 'newpass') return fail('expired', 401);
  if (!/^\d{6}$/.test(code)) return fail('code6');
  if (await over('otp:' + ipOf(req), 200, 900)) return fail('many', 429);
  /* someone signed up with this email again while the code was on its way: the code must not confirm their password */
  if (s.purpose === 'signup' && ok(await admin().auth.admin.getUserById(s.uid)).user?.app_metadata?.reg !== s.reg) return fail('again', 409, { state: 'expired' });
  const r = s.uid ? await check(s.uid, s.purpose, code) : 'wrong';
  if (r !== 'ok') return fail(SAY[r] || 'code', r === 'locked' ? 429 : 400, { state: r });
  if (s.purpose === 'reset') { await setPre(s.uid, 'newpass', '', 600); return json({ next: 'password' }); }
  if (s.purpose === 'signup') await patch(s.uid, { email_verified: true });
  await setSession(s.uid);
  return json({ next: 'done' });
});
