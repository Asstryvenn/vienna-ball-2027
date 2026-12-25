import { admin, ok } from '@/lib/db.js';
import { need, SITE } from '@/lib/env.js';
import { same } from '@/lib/session.js';
import { mailOn, newsMail, send } from '@/lib/mail.js';
import { okLang, href } from '@/lib/lang.js';
import { CHANGES, say } from '@/config/changelog.js';

/* Once a day (vercel.json): clean up old rows and send yesterday's changelog entries marked mail: true
   to people who left emails on. Vercel puts CRON_SECRET into the header itself */
export const maxDuration = 60;
export async function GET(req) {
  if (!same(req.headers.get('authorization') || '', 'Bearer ' + need('CRON_SECRET'))) return new Response('no', { status: 401 });
  const db = admin(), t = Date.now(), iso = d => new Date(t - d * 864e5).toISOString(), out = { sent: 0, errors: 0 };
  ok(await db.from('otp_codes').delete().lt('created_at', iso(2)));
  ok(await db.from('hits').delete().lt('until', iso(1)));
  const news = CHANGES.filter(x => x.mail && x.date === iso(1).slice(0, 10)), day = iso(0).slice(0, 10);
  if (news.length && mailOn()) for (let from = 0; ; from += 500) {
    const people = ok(await db.from('profiles').select('id,email,lang').eq('notify_email', true).eq('email_verified', true).eq('blocked', false).order('id').range(from, from + 499));
    for (const p of people) {
      /* one email a day per person, even if the cron runs twice */
      if ((await db.from('mail_log').insert({ user_id: p.id, day })).error) continue;
      const l = okLang(p.lang);
      try { await send({ ...newsMail({ ...p, lang: l }, { title: say(news[0], l)[0], body: news.map(x => say(x, l)[1]).join('\n'), url: SITE() + href(l, '/changelog') }), key: `news-${day}-${p.id}` }); out.sent++; } catch (e) {
        console.error(e); out.errors++;
        await db.from('mail_log').delete().eq('user_id', p.id).eq('day', day);
      }
      /* Resend allows a few requests a second on the free plan */
      await new Promise(r => setTimeout(r, +(process.env.MAIL_GAP_MS ?? 550)));
    }
    if (people.length < 500) break;
  }
  return Response.json(out, { status: out.errors ? 500 : 200 });
}
