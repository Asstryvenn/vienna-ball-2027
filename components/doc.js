import Link from 'next/link';
import { notFound } from 'next/navigation';
import { words } from '@/lib/lang.js';
import { meta } from '@/lib/page.js';
import { legal } from '@/config/legal.js';
import { date, fill } from '@/config/text.js';
import { site } from '@/config/site.js';

/* [text](/path) inside legal texts becomes a link in the right language */
const rich = (s, to) => s.split(/(\[[^\]]+\]\([^)]+\))/).map((x, i) => { const m = x.match(/^\[([^\]]+)\]\(([^)]+)\)$/); return m ? <Link key={i} href={to(m[2])}>{m[1]}</Link> : x; });
export const docMeta = key => async () => { const { l } = await words(), d = legal(key, l); return d ? meta('/' + key, d.title, d.parts[0].p) : {}; };
export async function Doc({ name }) {
  const { l, t, to } = await words(), d = legal(name, l);
  if (!d) notFound();
  return <article className="page narrow doc"><h1>{d.title}</h1><p className="mute">{fill(t.sys.updated, { d: date(l, site.legalDate, true) })}</p>
    {d.parts.map(x => <section key={x.h}><h2>{x.h}</h2>{x.rows ? <dl>{x.rows.map(r => <div key={r[0]}><dt>{r[0]}</dt><dd>{r[1]}</dd><dd className="mute">{r[2]}</dd></div>)}</dl> : <p>{rich(x.p, to)}</p>}</section>)}
  </article>;
}
