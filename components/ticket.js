'use client';
import { useEffect, useState } from 'react';
import { Btn, Field, Switch, useCall, useSite } from './ui.js';

/* how many days are left; Russian needs three word forms */
const days = (iso, b) => {
  if (!iso) return null;
  const n = Math.ceil((new Date(iso + 'T00:00:00') - new Date(new Date().toDateString())) / 864e5);
  if (isNaN(n) || n < 0) return null;
  if (n === 0) return { n: '', w: b.today };
  const m10 = n % 10, m100 = n % 100, w = m10 === 1 && m100 !== 11 ? b.left1 : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b.left2 : b.left5;
  return { n, w };
};
export const Ornament = () => <svg className="orn" width="120" height="14" viewBox="0 0 120 14" aria-hidden="true"><path d="M0 7h48M72 7h48" stroke="currentColor" strokeWidth="1" /><path d="M60 1l6 6-6 6-6-6z" fill="none" stroke="currentColor" strokeWidth="1" /><circle cx="60" cy="7" r="1.6" fill="currentColor" /></svg>;
const IC = { date: 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', time: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', dress: 'M9 3l3 3 3-3M9 3L5 7l3 2-2 12h12l-2-12 3-2-4-4', price: 'M4 7h16v10H4zM8 12h.01M16 12h.01M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', venue: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', check: 'M5 12.5l4.5 4.5L19 7.5' };
export const Ic = ({ n, s = 20 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={IC[n]} /></svg>;
const PHOTOS = [['/img/violin.jpg', 'g1'], ['/img/king-queen.jpg', 'g2'], ['/img/performance.jpg', 'g3'], ['/img/concert.jpg', 'g4']];

/* the ball data for the account: registration, info and saving */
export function useBall() {
  const { t, say } = useSite(), api = useCall(), [d, setD] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => { let on = true; api('GET', '/ticket').then(r => on && setD(r)); return () => { on = false; }; }, [api]);
  const submit = async (method, x) => { setBusy(true); setErr(''); const r = await api(method, '/ticket', x); setBusy(false); if (r.error) { setErr(r.error); return false; } setD(r); say(method === 'POST' ? t.ball.done : t.acc.saved); return true; };
  return { d, busy, err, submit };
}

/* the first tab: the invitation with the countdown, where and when, photos of the last ball */
export function BallTab({ d, toReg }) {
  const { t } = useSite(), b = t.ball;
  if (!d) return <div className="skel" aria-label={t.sys.loading}><i /><i /><i /></div>;
  if (d.error) return null;
  const r = d.reg, i = d.info || {}, left = days(i.ball_date, b);
  const facts = [['date', b.date, i.date_text], ['time', b.time, i.time_text], ['venue', b.venue, i.venue], ['price', b.price, r ? '' : i.price], ['dress', b.dress, i.dress_code]].filter(x => x[2]);
  return <>
    <section className="invite" aria-label={b.invite}>
      <p className="kicker">{b.invite}</p>
      {left ? <p className="count"><b>{left.n}</b><span>{left.w}</span></p> : i.date_text && <p className="count"><span>{i.date_text}</span></p>}
      <Ornament />
      {!r && <div className="soon"><h2>{d.open ? b.reg : b.soon}</h2><p>{d.open ? b.openHint : b.soonHint}</p>{d.open && <button className="btn main" onClick={toReg}>{b.send}</button>}</div>}
      {r && <div className="who"><h2>{r.first_name} {r.last_name}</h2><p>{r.grade}{r.has_pair && <> &amp; {r.pair_name}</>}</p><b className={'pill ' + r.status}>{b[r.status]}</b></div>}
      {r && r.status === 'paid' && <div className="qrs">
        <figure><img src={r.qr} alt={b.ticket} width="200" height="200" /><figcaption>{b.ticket}</figcaption></figure>
        {r.pair_qr && <figure><img src={r.pair_qr} alt={b.pairTicket} width="200" height="200" /><figcaption>{b.pairTicket}: {r.pair_name}</figcaption></figure>}
      </div>}
      {r && r.status === 'paid' && i.ticket_note && <p className="note">{i.ticket_note}</p>}
      {r && r.status === 'pending' && <><p className="note">{b.ticketWait}</p><button className="btn" onClick={toReg}>{b.pay}</button></>}
    </section>
    {facts.length > 0 && <section className="facts" aria-label={b.where}>{facts.map(([k, l, v]) => <div key={k}><Ic n={k} /><span>{l}</span><p className="pre">{v}</p></div>)}
      {i.map_url && <a className="fact-link" href={i.map_url} target="_blank" rel="noopener noreferrer"><Ic n="venue" /><span>{b.map}</span></a>}</section>}
    {i.schedule && <section className="block"><h2>{b.program}</h2><p className="pre">{i.schedule}</p></section>}
    <section className="gallery" aria-label={b.was}><h2>{b.was}</h2><div>{PHOTOS.map(([src, k]) => <figure key={k}><img src={src} alt="" loading="lazy" /><figcaption>{b[k]}</figcaption></figure>)}</div></section>
  </>;
}

/* the second tab: three steps, then the form, the payment or the tickets */
export function RegTab({ d, busy, err, submit }) {
  const { t } = useSite(), b = t.ball, [edit, setEdit] = useState(false);
  if (!d) return <div className="skel" aria-label={t.sys.loading}><i /><i /></div>;
  if (d.error) return null;
  const r = d.reg, i = d.info || {}, at = !r ? 0 : r.status === 'paid' ? 3 : r.status === 'pending' ? 1 : 0;
  return <>
    <ol className="steps">{[b.step1, b.step2, b.step3].map((x, k) => <li key={k} className={k < at ? 'done' : k === at ? 'now' : ''}><i>{k < at ? <Ic n="check" s={16} /> : k + 1}</i><span>{x}</span></li>)}</ol>
    {!r && !d.open && <section className="block center"><h2>{b.soon}</h2><p className="mute">{b.soonHint}</p></section>}
    {!r && d.open && <section className="block"><h2>{b.reg}</h2><RegForm b={b} busy={busy} err={err} onSend={x => submit('POST', x)} first /></section>}
    {r && <section className="block"><div className="fact"><span>{r.first_name} {r.last_name}, {r.grade}<small>{r.has_pair ? `${b.pair}: ${r.pair_name}, ${r.pair_school}` : r.phone}</small></span><b className={'pill ' + r.status}>{b[r.status]}</b></div>
      {r.status === 'pending' && (edit ? <RegForm b={b} busy={busy} err={err} init={r} onSend={async x => { if (await submit('PATCH', x)) setEdit(false); }} /> : <div className="row"><button className="btn" onClick={() => setEdit(true)}>{b.edit}</button></div>)}</section>}
    {r && r.status === 'pending' && i.payment_info && <section className="block pay"><h2>{b.pay}</h2>{i.price && <p className="price">{i.price}</p>}<p className="pre">{i.payment_info}</p></section>}
    {r && r.status === 'paid' && <section className="block center"><div className="qrs">
      <figure><img src={r.qr} alt={b.ticket} width="200" height="200" /><figcaption>{b.ticket}</figcaption></figure>
      {r.pair_qr && <figure><img src={r.pair_qr} alt={b.pairTicket} width="200" height="200" /><figcaption>{b.pairTicket}: {r.pair_name}</figcaption></figure>}
    </div>{i.ticket_note && <p className="mute">{i.ticket_note}</p>}</section>}
  </>;
}

function RegForm({ b, busy, err, init = {}, onSend, first }) {
  const [pair, setPair] = useState(!!init.has_pair), [ok, setOk] = useState(!first);
  return <form className="stack" onSubmit={e => {
    e.preventDefault(); const f = e.currentTarget.elements, g = n => f[n]?.value || '';
    onSend({ first_name: g('first_name'), last_name: g('last_name'), grade: g('grade'), phone: g('phone'), has_pair: pair, pair_name: g('pair_name'), pair_school: g('pair_school'), pair_phone: g('pair_phone'), parent_consent: first ? ok : true });
  }}>
    <div className="two"><Field label={b.first} name="first_name" defaultValue={init.first_name} maxLength={60} required autoComplete="given-name" /><Field label={b.last} name="last_name" defaultValue={init.last_name} maxLength={60} required autoComplete="family-name" /></div>
    <div className="two"><Field label={b.grade} hint={b.gradeHint} name="grade" defaultValue={init.grade} maxLength={6} required /><Field label={b.phone} name="phone" type="tel" defaultValue={init.phone} maxLength={20} required autoComplete="tel" placeholder="+7 700 000 00 00" /></div>
    <Switch label={b.pair} on={pair} set={setPair} />
    {pair && <div className="stack"><Field label={b.pairName} name="pair_name" defaultValue={init.pair_name || ''} maxLength={120} required /><div className="two"><Field label={b.pairSchool} name="pair_school" defaultValue={init.pair_school || ''} maxLength={120} required /><Field label={b.pairPhone} name="pair_phone" type="tel" defaultValue={init.pair_phone || ''} maxLength={20} /></div></div>}
    {first && <label className="check"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} required /><span>{b.consent}</span></label>}
    {err && <p className="bad" role="alert">{err}</p>}
    <div className="row"><Btn busy={busy} className="main" disabled={!ok}>{first ? b.send : b.save}</Btn></div>
  </form>;
}
