import { route, json, fail } from '@/lib/http.js';
import { profile } from '@/lib/db.js';
import { issue } from '@/lib/otp.js';
import { pre } from '@/lib/session.js';
import { langOf } from '@/lib/lang.js';

export const POST = route(async req => {
  const s = await pre();
  if (!s || s.purpose === 'newpass') return fail('expired', 401);
  /* for a password reset the answer is the same whether the email exists or not */
  if (s.purpose === 'reset') {
    const p = s.uid && (await profile(s.uid));
    if (p) try { await issue(p.id, p.email, 'reset', langOf(req)); } catch (e) { console.error(e); }
    return json({ wait: 60 });
  }
  const p = await profile(s.uid);
  if (!p) return json({ wait: 60 });
  const wait = await issue(p.id, p.email, s.purpose, langOf(req));
  return wait ? fail('sent', 429, { wait }) : json({ wait: 60 });
});
