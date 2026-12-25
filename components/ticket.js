'use client';
import { useEffect, useState } from 'react';
import { Btn, Field, Switch, useCall, useSite } from './ui.js';

/* Vienna Ball in the student's account: registration, payment, QR tickets, where and when */
export function Ticket() {
  const { t, say } = useSite(), b = t.ball, api = useCall(), [d, setD] = useState(null), [edit, setEdit] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => { let on = true; api('GET', '/ticket').then(r => on && setD(r)); return () => { on = false; }; }, [api]);
  if (!d) return <section className="part"><h2>{b.title}</h2><div className="skel" aria-label={t.sys.loading}><i /><i /></div></section>;
  if (d.error) return null;
  const submit = async (method, x) => { setBusy(true); setErr(''); const r = await api(method, '/ticket', x); setBusy(false); if (r.error) return setErr(r.error); setD(r); setEdit(false); say(method === 'POST' ? b.done : t.acc.saved); };
  const r = d.reg, i = d.info || {};
  return <section className="part ticket">
    <h2>{b.title}</h2>
    {!r && !d.open && <div className="fact"><span>{b.soon}<small>{b.soonHint}</small></span></div>}
    {!r && d.open && <RegForm b={b} busy={busy} err={err} onSend={x => submit('POST', x)} first />}
    {r && <>
      <div className="fact"><span>{r.first_name} {r.last_name}, {r.grade}<small>{r.has_pair ? `${b.pair}: ${r.pair_name}, ${r.pair_school}` : r.phone}</small></span><b className={'pill ' + r.status}>{b[r.status]}</b></div>
      {r.status === 'pending' && !edit && <div className="row"><button className="btn" onClick={() => setEdit(true)}>{b.edit}</button></div>}
      {edit && <RegForm b={b} busy={busy} err={err} init={r} onSend={x => submit('PATCH', x)} />}
      {r.status === 'pending' && i.payment_info && <div className="card2"><h3>{b.pay}</h3>{i.price && <p><b>{b.price}:</b> {i.price}</p>}<p className="pre">{i.payment_info}</p></div>}
      {r.status === 'paid' ? <div className="qrs">
        <figure><img src={r.qr} alt={b.ticket} width="220" height="220" /><figcaption>{b.ticket}: {r.first_name} {r.last_name}</figcaption></figure>
        {r.pair_qr && <figure><img src={r.pair_qr} alt={b.pairTicket} width="220" height="220" /><figcaption>{b.pairTicket}: {r.pair_name}</figcaption></figure>}
        {i.ticket_note && <p className="mute small">{i.ticket_note}</p>}
      </div> : r.status === 'pending' && <p className="mute">{b.ticketWait}</p>}
    </>}
    {(i.date_text || i.venue || i.dress_code) && <div className="card2"><h3>{b.where}</h3><dl className="dl">
      {[[b.date, i.date_text], [b.time, i.time_text], [b.venue, i.venue], [b.address, i.address], [b.price, r ? '' : i.price], [b.dress, i.dress_code]].filter(x => x[1]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="pre">{v}</dd></div>)}
    </dl>{i.map_url && <a className="btn small" href={i.map_url} target="_blank" rel="noopener noreferrer">{b.map}</a>}{i.schedule && <><h3>{b.program}</h3><p className="pre">{i.schedule}</p></>}</div>}
  </section>;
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
