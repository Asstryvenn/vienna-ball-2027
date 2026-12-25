import { words } from '@/lib/lang.js';
import { meta } from '@/lib/page.js';
import { date } from '@/config/text.js';
import { CHANGES, say } from '@/config/changelog.js';

export const generateMetadata = async () => { const { l, t } = await words(); return meta('/changelog', t.nav.changelog, CHANGES[0] && say(CHANGES[0], l)[1]); };
export default async function Page() {
  const { l, t } = await words();
  return <div className="page narrow doc"><h1>{t.nav.changelog}</h1>{CHANGES.map(x => { const [h, p] = say(x, l); return <section key={x.date + h}><h2>{h}</h2><p className="mute"><time dateTime={x.date}>{date(l, x.date, true)}</time></p><p>{p}</p></section>; })}</div>;
}
