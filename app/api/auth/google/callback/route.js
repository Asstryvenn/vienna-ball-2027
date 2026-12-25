import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { route } from '@/lib/http.js';
import { SITE } from '@/lib/env.js';
import { finish } from '@/lib/google.js';
import { admin, ok, byEmail, patch } from '@/lib/db.js';
import { open, same, setPre, setSession } from '@/lib/session.js';
import { issue } from '@/lib/otp.js';
import { mailOn } from '@/lib/mail.js';
import { settings } from '@/lib/settings.js';
import { okLang, href } from '@/lib/lang.js';
import { site } from '@/config/site.js';

export const GET = route(async req => {
  const q = new URL(req.url).searchParams, c = await cookies(), o = open(c.get('g')?.value), l = okLang(o?.l);
  const go = p => Response.redirect(SITE() + href(l, p), 302), back = e => Response.redirect(`${SITE()}${href(l, '/login')}?e=${e}`, 302);
  c.delete('g');
  if (q.get('error')) return back('cancel');
  if (o?.k !== 'g' || !q.get('code') || !same(q.get('state'), o.state)) return back('google');
  try {
    const g = await finish(q.get('code'), o), old = await byEmail(g.email);
    if (old?.blocked) return back('blocked');
    let id = old?.id;
    if (!id) {
      if (!(await settings()).signup.open) return back('closed');
      const r = await admin().auth.admin.createUser({ email: g.email, password: randomBytes(32).toString('base64url'), email_confirm: true });
      if (r.error) throw new Error(r.error.message);
      id = r.data.user.id;
      ok(await admin().from('profiles').upsert({ id, email: g.email, name: g.name, lang: l, email_verified: true, terms_at: new Date().toISOString() }));
    } else if (!old.email_verified) {
      /* anyone could have typed this email before: their password stops working */
      ok(await admin().auth.admin.updateUserById(id, { password: randomBytes(32).toString('base64url') }));
      await patch(id, { email_verified: true, name: g.name || old.name });
    }
    /* everyone gets an emailed code. Until email is connected there is nothing to send it with */
    if (!mailOn()) { await setSession(id); return go(site.afterLogin); }
    try { await issue(id, g.email, 'login', l); } catch (e) { console.error(e); return back('mail'); }
    await setPre(id, 'login');
    return go('/code');
  } catch (e) { console.error(e); return back('google'); }
});
