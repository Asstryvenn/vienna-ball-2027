import { cache } from 'react';
import { cookies } from 'next/headers';
import { me } from './session.js';
import { owner } from './admin.js';
import { SITE } from './env.js';
import { LANGS, words, href } from './lang.js';
import { site, pick } from '../config/site.js';

/* who is looking at the page, once per request. If the database is down, pages still open as for a guest */
export const viewer = cache(async () => { try { const p = await me(); return p && { name: p.name, email: p.email, admin: owner(p) }; } catch (e) { console.error(e); return null; } });
export const look = async () => { const c = await cookies(), t = c.get('theme')?.value, a = c.get('consent')?.value; return { theme: ['light', 'dark'].includes(t) ? t : 'system', consent: ['yes', 'no'].includes(a) ? a : '' }; };
/* title, description, the one true address of the page and its other languages */
export async function meta(path, title, description, index = true) {
  const { l } = await words(), full = title ? `${title} | ${site.name}` : `${site.name}: ${pick(site.tagline, l)}`, desc = description || pick(site.description, l), url = SITE() + href(l, path);
  return {
    title: full, description: desc,
    alternates: index ? { canonical: url, languages: { ...Object.fromEntries(LANGS.map(x => [x, SITE() + href(x, path)])), 'x-default': SITE() + path } } : undefined,
    openGraph: { title: full, description: desc, url, siteName: site.name, locale: l, type: 'website', images: [{ url: '/opengraph-image', width: 1200, height: 630 }] }, twitter: { card: 'summary_large_image', images: ['/opengraph-image'] },
    robots: index ? undefined : { index: false },
  };
}
