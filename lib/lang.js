import { headers } from 'next/headers';
import { site } from '../config/site.js';
import { text } from '../config/text.js';

export const LANGS = site.languages;
export const okLang = v => (LANGS.includes(v) ? v : LANGS[0]);
/* The first language lives at /, the others at /ru, /kk... proxy.js puts the language into x-lang */
export const lang = async () => okLang((await headers()).get('x-lang'));
export const langOf = req => okLang(req.headers.get('x-lang'));
export const href = (l, path = '/') => (l === LANGS[0] ? path : '/' + l + (path === '/' ? '' : path));
export const words = async () => { const l = await lang(); return { l, t: text(l), to: p => href(l, p) }; };
