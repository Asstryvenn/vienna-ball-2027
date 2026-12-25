/* npm run check: things that are easy to forget before a launch. Prints file names, never the values it finds */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { site } from '../config/site.js';
const SKIP = /^(node_modules|\.next|\.git|\.vercel|package-lock\.json)$/, out = [], must = [];
const walk = d => readdirSync(d).filter(f => !SKIP.test(f)).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const KEYS = /sk-[A-Za-z0-9_-]{20,}|sb_secret_\w{10,}|re_[A-Za-z0-9]{8,}_\w{8,}|GOCSPX-[\w-]{10,}|eyJhbGciOi[\w-]{20,}\.[\w-]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY/;
for (const f of walk('.')) {
  if (!/\.(m?jsx?|tsx?|css|html|json|md|sql|svg|example)$/.test(f)) continue;
  const s = readFileSync(f, 'utf8');
  if (KEYS.test(s)) must.push(`a secret key is written in ${f}: move it to the environment and replace the key`);
  if (/NEXT_PUBLIC_\w*(KEY|SECRET|TOKEN)/.test(s) && !f.endsWith('check.mjs')) must.push(`${f}: NEXT_PUBLIC_ makes a key visible to everyone`);
  if (/\p{Extended_Pictographic}/u.test(s.replace(/[©®™]/g, '')) && /^(app|components|config)/.test(f)) out.push(`emoji in ${f}`);
  if (/lorem ipsum/i.test(s) && !f.endsWith('check.mjs')) out.push(`placeholder text in ${f}`);
}
const ig = existsSync('.gitignore') ? readFileSync('.gitignore', 'utf8') : ''; if (!/^\.env\.local$/m.test(ig)) must.push('.gitignore does not hide .env.local');
if (site.name === 'Site name' || site.tagline[0].startsWith('One line about')) out.push('config/site.js still has sample name or texts');
/* Vienna Ball: the home page is public/index.html, the template one was removed */
if (existsSync('app/page.js') && readFileSync('app/page.js', 'utf8').includes('A placeholder.')) out.push('app/page.js is still the placeholder home page');
if (!site.contacts.email && !site.contacts.telegram) out.push('no contacts in config/site.js: only the support form is shown');
if (site.payments && !site.seller) must.push('payments are on, but there is no seller in config/site.js');
for (const x of must) console.log('MUST FIX:', x); for (const x of out) console.log('look:', x);
if (!must.length && !out.length) console.log('clean'); process.exit(must.length ? 1 : 0);
