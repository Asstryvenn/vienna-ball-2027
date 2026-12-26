import { route, json, fail, body } from '@/lib/http.js';
import { admin, ok } from '@/lib/db.js';
import { send, mailOn } from '@/lib/mail.js';
import { over, ipOf } from '@/lib/limit.js';
import { alumniFields, alumniMail } from '@/lib/ball.js';

/* the form on /zayavka/: name, phone and how the graduate wants to help. Works without an account */
export const POST = route(async req => {
  const { v, error } = alumniFields(await body(req, 5000));
  if (error) return fail(error);
  if (await over('al:' + ipOf(req), 30, 3600)) return fail('many', 429);
  ok(await admin().from('alumni_requests').insert(v));
  /* the team learns about it at once; if the email fails, the application is still in the admin panel */
  if (process.env.SUPPORT_EMAIL && mailOn()) try { await send({ to: process.env.SUPPORT_EMAIL, ...alumniMail(v) }); } catch (e) { console.error(e); }
  return json({ ok: true });
});
