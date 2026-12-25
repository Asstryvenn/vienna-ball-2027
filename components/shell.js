'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { site } from '@/config/site.js';
import { text } from '@/config/text.js';
import { Consent } from './consent.js';
import { Dialog, Icon, Seg, Site, call, useSite } from './ui.js';

const LANGS = site.languages, year = 31536000;
export const remember = (k, v) => { document.cookie = `${k}=${v};path=/;max-age=${year};samesite=lax${location.protocol === 'https:' ? ';secure' : ''}`; };
const href = (l, p) => (l === LANGS[0] ? p : '/' + l + (p === '/' ? '' : p));

export function Shell({ l, t, user, theme, consent, docs, notice, children }) {
  const [msg, setMsg] = useState(null), [open, setOpen] = useState(''), path = usePathname(), timer = useRef(0);
  const here = LANGS.includes(path.split('/')[1]) ? '/' + path.split('/').slice(2).join('/') : path;
  const say = useMemo(() => s => { clearTimeout(timer.current); setMsg({ s, k: Date.now() }); timer.current = setTimeout(() => setMsg(null), 3500); }, []);
  const v = useMemo(() => ({ l, t, user, to: p => href(l, p), say }), [l, t, user, say]);
  useEffect(() => { setOpen(''); }, [path]);
  useEffect(() => {
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
    const k = e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(o => (o === 'find' ? '' : 'find')); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  const main = [[href(l, '/support'), t.nav.support]], you = user ? [[href(l, '/account'), t.nav.account], ...(user.admin ? [[href(l, '/admin'), t.nav.admin]] : [])] : [[href(l, '/login'), t.nav.login]];
  const cur = p => (p === path ? 'page' : undefined);
  return <Site.Provider value={v}>
    <a className="skip" href="#main">{t.nav.skip}</a>
    {notice && <p className="notice">{notice}</p>}
    <header className="top"><Link className="brand" href={href(l, '/')}>{site.name}</Link>
      <nav className="wide" aria-label={t.nav.menu}>{main.map(([h, x]) => <Link key={h} href={h} aria-current={cur(h)}>{x}</Link>)}</nav>
      <div className="end"><button className="ico only-wide" onClick={() => setOpen('find')} aria-label={t.nav.search}><Icon n="search" /></button>
        <div className="wide">{you.map(([h, x]) => <Link key={h} href={h} aria-current={cur(h)}>{x}</Link>)}</div>
        {!user && <Link className="btn main small" href={href(l, '/signup')}>{t.nav.signup}</Link>}
        <button className="ico thin" onClick={() => setOpen('menu')} aria-label={t.nav.menu} aria-expanded={open === 'menu'}><Icon n="menu" /></button></div>
    </header>
    <main id="main" tabIndex={-1}>{children}</main>
    <footer className="foot"><div><b>{site.name}</b>{site.seller && <p className="mute small">{site.seller}</p>}</div>
      <nav aria-label={site.name}>{[...main, [href(l, '/changelog'), t.nav.changelog], ...docs.map(k => [href(l, '/' + k), t.nav[k] || k])].map(([h, x]) => <Link key={h} href={h}>{x}</Link>)}</nav>
      <Looks l={l} t={t} theme={theme} here={here} /></footer>
    <Dialog open={open === 'menu'} close={() => setOpen(o => (o === 'menu' ? '' : o))} className="sheet" title={t.nav.menu}><nav className="big">{[...main, ...you, [href(l, '/changelog'), t.nav.changelog]].map(([h, x]) => <Link key={h} href={h} aria-current={cur(h)}>{x}</Link>)}<button onClick={() => setOpen('find')}>{t.nav.search}</button></nav><Looks l={l} t={t} theme={theme} here={here} /></Dialog>
    <Dialog open={open === 'find'} close={() => setOpen(o => (o === 'find' ? '' : o))} className="find"><Find l={l} t={t} items={[[href(l, '/'), t.nav.home], ...main, ...you, [href(l, '/changelog'), t.nav.changelog], ...docs.map(k => [href(l, '/' + k), t.nav[k] || k])]} /></Dialog>
    <Consent first={consent} />
    <div className="toast" role="status">{msg && <p key={msg.k}>{msg.s}</p>}</div>
  </Site.Provider>;
}
/* language and theme. The theme is a cookie, so the page comes from the server already in the right colours */
export function Looks({ l, t, theme, here }) {
  const [th, setTh] = useState(theme), { user } = useSite();
  useEffect(() => { document.documentElement.dataset.theme = th; }, [th]);
  return <div className="looks">
    {LANGS.length > 1 && <nav className="langs" aria-label={t.nav.language}>{LANGS.map(x => <a key={x} href={href(x, here)} hrefLang={x} lang={x} aria-current={x === l ? 'true' : undefined} onClick={() => user && call(t, 'PATCH', '/me', { lang: x })}>{text(x).langName}</a>)}</nav>}
    <Seg label={t.nav.theme} value={th} set={x => { remember('theme', x); setTh(x); }} items={[['system', t.nav.system], ['light', t.nav.light], ['dark', t.nav.dark]]} /></div>;
}
/* Cmd+K. Give it the project's own things too: products, lessons, places */
function Find({ t, items }) {
  const [q, setQ] = useState(''), [i, setI] = useState(0), r = useRouter(), list = items.filter(x => x[1].toLowerCase().includes(q.trim().toLowerCase()));
  return <div className="cmdk"><input autoFocus value={q} placeholder={t.nav.search} aria-label={t.nav.search} role="combobox" aria-expanded="true" aria-controls="found" aria-activedescendant={list[i] ? 'f' + i : undefined} onChange={e => { setQ(e.target.value); setI(0); }}
    onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(list.length - 1, i + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(0, i - 1)); } if (e.key === 'Enter' && list[i]) r.push(list[i][0]); }} />
    <ul id="found" role="listbox">{list.map(([h, x], k) => <li key={h} id={'f' + k} role="option" aria-selected={k === i} onMouseEnter={() => setI(k)} onClick={() => r.push(h)}>{x}</li>)}{!list.length && <li className="mute">{t.nav.nothing}</li>}</ul></div>;
}
