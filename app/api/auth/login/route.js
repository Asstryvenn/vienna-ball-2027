import { route, json, fail, body, mail } from '@/lib/http.js';
import { anon, profile } from '@/lib/db.js';
import { setSession } from '@/lib/session.js';
import { over, ipOf } from '@/lib/limit.js';

export const POST = route(async req => {
  const b = await body(req, 5000), email = mail(b.email);
  if (!email || typeof b.password !== 'string') return fail('login', 401);
  /* count by address and by email: guessing from many addresses hits a limit too */
  const ip = ipOf(req);
  if (await over('in:ip:' + ip, 600, 900) || await over(`in:${ip}:${email}`, 8, 900) || await over('in:m:' + email, 40, 3600)) return fail('many', 429);
  const r = await anon().auth.signInWithPassword({ email, password: b.password });
  if (r.error) return r.error.status === 429 ? fail('many', 429) : fail('login', 401);
  const id = r.data.user.id, p = await profile(id);
  if (!p) return fail('login', 401);
  if (p.blocked) return fail('blocked', 403);
  /* email and password are enough: codes come only for a forgotten password and risky admin actions */
  await setSession(id);
  return json({ next: 'done' });
});
