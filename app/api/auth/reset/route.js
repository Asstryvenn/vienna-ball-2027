import { route, json, fail, body, mail } from '@/lib/http.js';
import { byEmail } from '@/lib/db.js';
import { issue } from '@/lib/otp.js';
import { setPre } from '@/lib/session.js';
import { over, ipOf } from '@/lib/limit.js';
import { langOf } from '@/lib/lang.js';

/* The answer is the same whether the account exists or not */
export const POST = route(async req => {
  const email = mail((await body(req, 1000)).email);
  if (!email) return fail('email');
  if (await over('rst:' + ipOf(req), 12, 3600)) return fail('many', 429);
  const p = await byEmail(email);
  if (p) try { await issue(p.id, email, 'reset', langOf(req)); } catch (e) { console.error(e); }
  await setPre(p?.id || '', 'reset');
  return json({ next: 'code', wait: 60 });
});
