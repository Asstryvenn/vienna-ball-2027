import { SITE } from '@/lib/env.js';
import { LANGS, href } from '@/lib/lang.js';
import { DOC_KEYS } from '@/config/legal.js';
import { CHANGES } from '@/config/changelog.js';
import { site } from '@/config/site.js';

/* add the pages of the project here: only the ones everybody can open */
const PAGES = [['/', CHANGES[0]?.date], ['/support'], ['/signup'], ['/login'], ['/changelog', CHANGES[0]?.date], ...DOC_KEYS.map(k => ['/' + k, site.legalDate])];
/* read the site address when asked, not at build time */
export const dynamic = 'force-dynamic';
export default function sitemap() {
  return PAGES.flatMap(([p, d]) => LANGS.map(l => ({ url: SITE() + href(l, p), ...(d ? { lastModified: d } : {}), alternates: { languages: Object.fromEntries(LANGS.map(x => [x, SITE() + href(x, p)])) } })));
}
