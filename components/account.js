'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { fill } from '@/config/text.js';
import { Btn, Dialog, Field, Switch, useCall, useSite, useSudo } from './ui.js';
import { BallTab, RegTab, useBall } from './ticket.js';

const TABS = ['ball', 'reg', 'settings'];

export function Account({ p, mail }) {
  const { t, to, say } = useSite(), a = t.acc, api = useCall(), go = useRouter(), [run, sudo] = useSudo(), [news, setNews] = useState(p.notify), [ask, setAsk] = useState(false), [busy, setBusy] = useState('');
  const save = async (k, v, done) => { setBusy(k); const r = await api('PATCH', '/me', v); setBusy(''); say(r.error || a.saved); if (!r.error) done?.(); return r; };
  const out = async path => { setBusy(path); const r = await api('POST', path); setBusy(''); if (r.error) return say(r.error); go.replace(to('/')); go.refresh(); };
  const del = async () => { setAsk(false); const r = await run(() => api('DELETE', '/me')); if (r.key === 'closed') return; if (r.error) return say(r.error); say(a.deleted); go.replace(to('/')); go.refresh(); };
  const ball = useBall(), [tab, setTab] = useState('ball'), b = t.ball;
  /* the tab lives in the address (#reg, #settings), so back and reload keep it */
  useEffect(() => { const h = location.hash.slice(1); if (TABS.includes(h)) setTab(h); const f = () => { const x = location.hash.slice(1); setTab(TABS.includes(x) ? x : 'ball'); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const open = k => { setTab(k); history.replaceState(null, '', k === 'ball' ? location.pathname : '#' + k); scrollTo({ top: 0, behavior: 'smooth' }); };
  const initial = (p.name || p.email || '?').trim()[0].toUpperCase(), r = ball.d?.reg;
  return <div className="acc">
    <header className="cover"><img src="/img/waltz-night.jpg" alt="" /><div><span className="mono" aria-hidden="true">{initial}</span><p className="kicker">{b.welcome}</p><h1>{p.name || a.title}</h1><p>{p.email}</p></div>
      {r && <b className={'pill ' + r.status}>{b[r.status]}</b>}</header>
    <nav className="tabs" role="tablist" aria-label={a.tabs}>{[['ball', b.title], ['reg', b.regTab], ['settings', a.settings]].map(([k, x]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => open(k)}>{x}</button>)}</nav>
    {tab === 'ball' && <BallTab d={ball.d} toReg={() => open('reg')} />}
    {tab === 'reg' && <RegTab {...ball} />}
    {tab === 'settings' && <div className="sets">
      <section className="set"><h2>{a.profile}</h2><form className="line" onSubmit={e => { e.preventDefault(); save('name', { name: e.currentTarget.elements.name.value }, () => go.refresh()); }}><Field label={t.auth.name} name="name" defaultValue={p.name} maxLength={40} autoComplete="given-name" /><Btn busy={busy === 'name'}>{a.save}</Btn></form><p className="mute small">{p.email}</p></section>
      <section className="set"><h2>{a.mails}</h2><Switch label={a.news} hint={a.newsHint} on={news} set={async v => { setNews(v); if ((await save('news', { notify_email: v })).error) setNews(!v); }} /></section>
      <section className="set"><h2>{a.security}</h2><div className="stack"><Link className="btn" href={to('/reset')} prefetch={false}>{a.password}</Link><Btn onClick={() => out('/auth/logout')} busy={busy === '/auth/logout'}>{a.logout}</Btn><Btn onClick={() => out('/auth/logout-all')} busy={busy === '/auth/logout-all'}>{a.all}</Btn></div></section>
      <section className="set"><h2>{a.data}</h2><p className="mute small">{fill(a.since, { d: p.since })}</p><div className="stack"><a className="btn" href="/api/me?export" download>{a.export}</a><button className="btn danger" onClick={() => setAsk(true)}>{a.del}</button></div></section>
    </div>}
    <Dialog open={ask} close={() => setAsk(false)} title={a.delAsk}><p className="mute">{a.delHint}</p><div className="row"><button className="btn" onClick={() => setAsk(false)}>{a.cancel}</button><button className="btn danger" onClick={del}>{a.del}</button></div></Dialog>{sudo}
  </div>;
}
