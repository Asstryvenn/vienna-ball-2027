import { randomUUID } from 'node:crypto';
import { route, json, fail, body, mail, strong } from '@/lib/http.js';
import { admin, ok, byEmail } from '@/lib/db.js';
import { issue } from '@/lib/otp.js';
import { setPre } from '@/lib/session.js';
import { over, ipOf } from '@/lib/limit.js';
import { settings } from '@/lib/settings.js';
import { langOf } from '@/lib/lang.js';

export const POST = route(async req => {
  const b = await body(req, 5000), email = mail(b.email), name = String(b.name || '').trim().slice(0, 40), lang = langOf(req), app_metadata = { reg: randomUUID() };
  if (!email) return fail('email');
  if (!strong(b.password)) return fail('password');
  if (b.agree !== true) return fail('agree');
  if (!(await settings()).signup.open) return fail('closed', 403);
  if (await over('reg:' + ipOf(req), 12, 3600)) return fail('many', 429);
  const old = await byEmail(email);
  if (old?.blocked) return fail('blocked', 403);
  if (old?.email_verified) return fail('exists', 409);
  let id = old?.id;
  if (id) ok(await admin().auth.admin.updateUserById(id, { password: b.password, app_metadata }));
  else {
    const r = await admin().auth.admin.createUser({ email, password: b.password, email_confirm: true, app_metadata });
    if (r.error) return fail('create', 409);
    id = r.data.user.id;
  }
  ok(await admin().from('profiles').upsert({ id, email, name, lang, terms_at: new Date().toISOString() }));
  const wait = await issue(id, email, 'signup', lang);
  await setPre(id, 'signup', app_metadata.reg);
  return json({ next: 'code', wait: wait || 60 });
});
