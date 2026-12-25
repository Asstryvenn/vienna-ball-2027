import { randomUUID } from 'node:crypto';
import { route, json, fail, body, mail } from '@/lib/http.js';
import { admin, ok, anon, profile } from '@/lib/db.js';
import { issue } from '@/lib/otp.js';
import { mailOn } from '@/lib/mail.js';
import { setPre, setSession } from '@/lib/session.js';
import { over, ipOf } from '@/lib/limit.js';
import { langOf } from '@/lib/lang.js';

export const POST = route(async req => {
  const b = await body(req, 5000), email = mail(b.email);
  if (!email || typeof b.password !== 'string') return fail('login', 401);
  /* count by address and by email: guessing from many addresses hits a limit too */
  const ip = ipOf(req);
  if (await over('in:ip:' + ip, 30, 900) || await over(`in:${ip}:${email}`, 8, 900) || await over('in:m:' + email, 40, 3600)) return fail('many', 429);
  const r = await anon().auth.signInWithPassword({ email, password: b.password });
  if (r.error) return r.error.status === 429 ? fail('many', 429) : fail('login', 401);
  const id = r.data.user.id, p = await profile(id);
  if (!p) return fail('login', 401);
  if (p.blocked) return fail('blocked', 403);
  /* everyone gets an emailed code. Until email is connected there is nothing to send it with */
  if (p.email_verified && !mailOn()) { await setSession(id); return json({ next: 'done' }); }
  const purpose = p.email_verified ? 'login' : 'signup', wait = await issue(id, email, purpose, langOf(req));
  const reg = purpose === 'signup' ? randomUUID() : '';
  if (reg) ok(await admin().auth.admin.updateUserById(id, { app_metadata: { reg } }));
  await setPre(id, purpose, reg);
  return json({ next: 'code', wait: wait || 60 });
});
