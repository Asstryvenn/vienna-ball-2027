import { route, json, fail } from '@/lib/http.js';
import { me, sudo } from '@/lib/session.js';
import { issue } from '@/lib/otp.js';
import { langOf } from '@/lib/lang.js';

/* a code to your own email before a risky action */
export const POST = route(async req => {
  const p = await me();
  if (!p) return fail('signin', 401);
  if (await sudo(p.id)) return json({ next: 'done' });
  const wait = await issue(p.id, p.email, 'login', langOf(req), 'sudo');
  return json({ next: 'code', wait: wait || 60, sent: !wait });
});
