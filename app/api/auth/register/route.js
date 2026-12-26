import { route, json, fail, body, mail, strong } from '@/lib/http.js';
import { admin, ok, byEmail } from '@/lib/db.js';
import { setSession } from '@/lib/session.js';
import { over, ipOf } from '@/lib/limit.js';
import { settings } from '@/lib/settings.js';
import { langOf } from '@/lib/lang.js';

export const POST = route(async req => {
  const b = await body(req, 5000), email = mail(b.email), name = String(b.name || '').trim().slice(0, 40), lang = langOf(req);
  if (!email) return fail('email');
  if (!strong(b.password)) return fail('password');
  if (b.agree !== true) return fail('agree');
  if (!(await settings()).signup.open) return fail('closed', 403);
  /* a whole school on one Wi-Fi shares one address, so the limit is wide */
  if (await over('reg:' + ipOf(req), 300, 3600)) return fail('many', 429);
  const old = await byEmail(email);
  if (old?.blocked) return fail('blocked', 403);
  /* no emailed code at sign-up: the address stays unconfirmed until a password reset or Google proves it.
     An existing address is never taken over: its owner restores access with "Forgot password?" */
  if (old) return fail('exists', 409);
  const r = await admin().auth.admin.createUser({ email, password: b.password, email_confirm: true });
  if (r.error) return fail('create', 409);
  const id = r.data.user.id;
  ok(await admin().from('profiles').upsert({ id, email, name, lang, terms_at: new Date().toISOString() }));
  await setSession(id);
  return json({ next: 'done' });
});
