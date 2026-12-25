import { words } from '@/lib/lang.js';
import { meta, viewer } from '@/lib/page.js';
import { serverOn } from '@/lib/env.js';
import { site } from '@/config/site.js';
import { Support } from '@/components/support.js';

export const generateMetadata = async () => meta('/support', (await words()).t.nav.support);
export default async function Page() {
  const { t } = await words(), user = await viewer(), { email, telegram } = site.contacts, tg = telegram.replace(/^@/, '');
  return <div className="page narrow"><h1>{t.sup.title}</h1>
    {serverOn() && <Support email={user?.email || ''} />}
    {(email || tg) && <section className="part"><h2>{t.sup.contacts}</h2><p className="row">{email && <a href={'mailto:' + email}>{email}</a>}{tg && <a href={'https://t.me/' + tg}>@{tg}</a>}</p></section>}
    <section className="part"><h2>{t.sup.faq}</h2><div className="faq">{t.sup.q.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
  </div>;
}
