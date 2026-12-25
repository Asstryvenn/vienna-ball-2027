import { route, json, fail } from '@/lib/http.js';
import { profile } from '@/lib/db.js';
import { left } from '@/lib/otp.js';
import { pre } from '@/lib/session.js';

/* for the code screen: where the email went and when a new one may be asked for */
export const GET = route(async () => {
  const s = await pre();
  if (!s || s.purpose === 'newpass') return fail('expired', 401);
  /* for a password reset we do not reveal whether the email exists */
  const p = s.purpose !== 'reset' && s.uid && (await profile(s.uid));
  if (!p) return json({ email: '', purpose: s.purpose, wait: 60 });
  return json({ email: p.email, purpose: s.purpose, wait: await left(p.id) });
});
