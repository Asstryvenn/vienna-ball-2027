import { route, json, fail, body, strong } from '@/lib/http.js';
import { admin, ok, patch, profile } from '@/lib/db.js';
import { pre, setSession } from '@/lib/session.js';

export const POST = route(async req => {
  const s = await pre(), { password } = await body(req, 1000);
  if (s?.purpose !== 'newpass') return fail('expired', 401);
  if (!strong(password)) return fail('password');
  if ((await profile(s.uid))?.blocked) return fail('blocked', 403);
  ok(await admin().auth.admin.updateUserById(s.uid, { password }));
  /* a new password signs out every other device */
  await patch(s.uid, { email_verified: true, session_from: new Date().toISOString() });
  await setSession(s.uid);
  return json({ next: 'done' });
});
