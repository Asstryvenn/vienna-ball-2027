'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { date as day, fill } from '@/config/text.js';
import { Btn, Dialog, Field, Icon, Seg, Switch, useCall, useSite, useSudo } from './ui.js';

/* loads a list and shows a skeleton, an error with a retry button, or the content */
function useLoad(path) {
  const api = useCall(), [d, setD] = useState(null);
  const load = useCallback(() => api('GET', path).then(setD), [api, path]);
  useEffect(() => { let on = true; api('GET', path).then(r => on && setD(r)); return () => { on = false; }; }, [api, path]);
  return [d, load, setD];
}
const Wait = ({ d, load, children }) => { const { t } = useSite(); return !d ? <div className="skel" aria-label={t.sys.loading}><i /><i /><i /></div> : d.error ? <p className="bad" role="alert">{d.error} <button className="link" onClick={load}>{t.sys.retry}</button></p> : children(d); };

export function Admin() {
  const { t } = useSite(), a = t.adm, z = t.bal, [tab, setTab] = useState('alumni'), T = { alumni: Alumni, regs: Regs, scan: Scan, ball: Ball, stats: Stats, users: Users, tickets: Tickets, settings: Settings }[tab];
  return <div className="page"><h1>{a.title}</h1><Seg label={a.title} value={tab} set={setTab} items={[['alumni', z.alumni], ['regs', z.regs], ['scan', z.scan], ['ball', z.ball], ...['stats', 'users', 'tickets', 'settings'].map(k => [k, a[k]])]} /><T /></div>;
}
function Stats() {
  const { l, t } = useSite(), a = t.adm, [d, load] = useLoad('/admin/stats');
  return <Wait d={d} load={load}>{x => { const top = Math.max(1, ...x.days.map(k => k.a)); return <><dl className="nums">{[['total', x.users], ['new7', x.new7], ['active7', x.active7], ['open', x.tickets]].map(([k, n]) => <div key={k}><dt>{a[k]}</dt><dd>{n.toLocaleString(l)}</dd></div>)}</dl>
    <h2>{a.days}</h2><div className="bars" role="img" aria-label={`${a.days}: ${x.days.map(k => `${day(l, k.d)} ${k.a}`).join(', ')}`}>{x.days.map(k => <i key={k.d} style={{ '--h': k.a / top }} title={`${day(l, k.d)}: ${k.a}`} />)}</div><div className="ends mute small"><span>{day(l, x.days[0].d)}</span><span>{day(l, x.days.at(-1).d)}</span></div></>; }}</Wait>;
}
function Users() {
  const { l, t, say } = useSite(), a = t.adm, api = useCall(), [q, setQ] = useState(''), [find, setFind] = useState(''), [page, setPage] = useState(0), [d, load] = useLoad(`/admin/users?page=${page}&q=${encodeURIComponent(find)}`), [who, setWho] = useState(null), [run, sudo] = useSudo();
  useEffect(() => { const i = setTimeout(() => { setFind(q.trim()); setPage(0); }, 300); return () => clearTimeout(i); }, [q]);
  const act = async (m, b) => { const p = who; setWho(null); const r = await run(() => api(m, '/admin/users/' + p.id, b)); if (r.key === 'closed') return; say(r.error || t.acc.saved); load(); };
  const mark = p => [p.root ? a.owner : p.role === 'admin' && a.isAdmin, p.blocked && a.blocked, !p.email_verified && a.unconfirmed].filter(Boolean).join(', ');
  return <><Field label={t.nav.search} type="search" placeholder={a.find} value={q} onChange={e => setQ(e.target.value)} /><Wait d={d} load={load}>{x => <><p className="mute small">{fill(a.person, { n: x.total.toLocaleString(l) })}</p><ul className="list">{x.rows.map(p => <li key={p.id}><div><b>{p.name || p.email}</b>{p.name && <span className="mute">{p.email}</span>}</div><span className="mute small">{mark(p)}</span><time className="mute small">{day(l, p.created_at)}</time>{!p.root && <button className="ico" aria-label={`${a.actions}: ${p.email}`} onClick={() => setWho({ ...p, sure: false })}><Icon n="more" /></button>}</li>)}</ul>
    {x.total > x.size && <div className="row"><button className="btn" disabled={!page} onClick={() => setPage(page - 1)}>{a.prev}</button><button className="btn" disabled={(page + 1) * x.size >= x.total} onClick={() => setPage(page + 1)}>{a.next}</button></div>}</>}</Wait>
    <Dialog open={!!who} close={() => setWho(null)} title={who && (who.sure ? fill(a.sure, { name: who.name || who.email }) : who.name || who.email)}>{who && (who.sure ? <div className="row"><button className="btn" onClick={() => setWho(null)}>{t.acc.cancel}</button><button className="btn danger" onClick={() => act('DELETE')}>{a.del}</button></div>
      : <div className="stack"><button className="btn" onClick={() => act('PATCH', { role: who.role === 'admin' ? 'user' : 'admin' })}>{who.role === 'admin' ? a.unrole : a.role}</button><button className="btn" onClick={() => act('PATCH', { blocked: !who.blocked })}>{who.blocked ? a.unblock : a.block}</button><button className="btn danger" onClick={() => setWho({ ...who, sure: true })}>{a.del}</button></div>)}</Dialog>{sudo}</>;
}
function Tickets() {
  const { l, t, say } = useSite(), a = t.adm, api = useCall(), [st, setSt] = useState('new'), [d, load] = useLoad('/admin/tickets?status=' + (st === 'all' ? '' : st)), [shot, setShot] = useState('');
  const move = async (id, status) => { const r = await api('PATCH', '/admin/tickets', { id, status }); if (r.error) return say(r.error); say(t.acc.saved); load(); };
  const see = async id => { const r = await api('GET', '/admin/tickets?shot=' + id); if (r.error || !r.shot) return say(r.error || t.nav.nothing); setShot(r.shot); };
  return <><Seg label={a.tickets} value={st} set={setSt} items={['new', 'work', 'done', 'all'].map(k => [k, a[k]])} /><Wait d={d} load={load}>{x => (x.rows.length ? <ul className="list talk">{x.rows.map(r => <li key={r.id}><p className="mute small">{t.sup[r.kind]}, <time>{day(l, r.created_at)}</time>{r.email && `, ${r.email}`}</p><p className="msg">{r.text}</p>{r.info?.page && <p className="mute small info">{[r.info.page, r.info.screen, r.info.browser].filter(Boolean).join(', ')}</p>}<div className="row">{r.email && <a className="btn small" href={`mailto:${r.email}`}>{a.reply}</a>}{r.has_shot && <button className="btn small" onClick={() => see(r.id)}>{a.shot}</button>}{['new', 'work', 'done'].filter(k => k !== r.status).map(k => <button key={k} className="btn small" onClick={() => move(r.id, k)}>{a[k]}</button>)}</div></li>)}</ul> : <p className="mute empty">{a.empty}</p>)}</Wait>
    <Dialog open={!!shot} close={() => setShot('')} className="pic" title={a.shot}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={shot} alt={a.shot} /></Dialog></>;
}
function Settings() {
  const { t, say } = useSite(), a = t.adm, api = useCall(), [d, load, setD] = useLoad('/admin/settings'), [run, sudo] = useSudo(), [busy, setBusy] = useState(false);
  const save = async (b, back) => { setBusy(true); const r = await run(() => api('PUT', '/admin/settings', b)); setBusy(false); if (r.error || r.key === 'closed') back?.(); if (r.key !== 'closed') say(r.error || t.acc.saved); };
  return <><Wait d={d} load={load}>{x => <div className="narrow2"><Switch label={a.signup} on={x.signup.open} set={open => { setD({ ...x, signup: { open } }); save({ signup: { open } }, () => setD(x)); }} /><form className="line" onSubmit={e => { e.preventDefault(); save({ notice: { text: e.currentTarget.elements.n.value } }); }}><Field label={a.notice} hint={a.noticeHint} name="n" defaultValue={x.notice.text} maxLength={200} /><Btn busy={busy}>{t.acc.save}</Btn></form></div>}</Wait>{sudo}</>;
}

/* ---------- Vienna Ball ---------- */
const FORM = 'https://vienna-ball.xyz/zayavka/';
const wa = p => { let d = String(p || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); return d.length >= 10 ? 'https://wa.me/' + d : ''; };
const tel = p => 'tel:' + String(p || '').replace(/[^\d+]/g, '');
const csv = (name, rows) => {
  const text = '\ufeff' + rows.map(r => r.map(v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
function Note({ init, save, z }) {
  const { t } = useSite(), [v, setV] = useState(init || ''), [busy, setBusy] = useState(false);
  return <form className="line" onSubmit={async e => { e.preventDefault(); setBusy(true); await save(v.trim()); setBusy(false); }}><Field label={z.note} placeholder={z.noteHint} value={v} onChange={e => setV(e.target.value)} maxLength={500} /><Btn busy={busy}>{t.acc.save}</Btn></form>;
}
function Alumni() {
  const { l, t, say } = useSite(), z = t.bal, api = useCall(), [d, load] = useLoad('/admin/alumni'), [st, setSt] = useState('all'), [q, setQ] = useState('');
  const patch = async (id, b) => { const r = await api('PATCH', '/admin/alumni', { id, ...b }); say(r.error || t.acc.saved); if (!r.error) load(); };
  return <><div className="hint2"><p>{z.alHint}</p><p>{z.link}: <b>{FORM}</b> <button className="link" onClick={() => navigator.clipboard?.writeText(FORM).then(() => say(z.copied))}>{z.copy}</button></p></div>
    <Wait d={d} load={load}>{x => { const rows = x.rows.filter(r => (st === 'all' || r.status === st) && (!q || (r.name + ' ' + r.phone + ' ' + (r.admin_note || '')).toLowerCase().includes(q.toLowerCase())));
      return <><dl className="nums">{[['all', x.rows.length], ['new', x.rows.filter(r => r.status === 'new').length], ['contacted', x.rows.filter(r => r.status === 'contacted').length], ['money', x.rows.filter(r => r.help.includes('money')).length]].map(([k, n]) => <div key={k}><dt>{z[k]}</dt><dd>{n}</dd></div>)}</dl>
        <div className="tools"><Field label={t.nav.search} type="search" value={q} onChange={e => setQ(e.target.value)} /><Seg label={z.status} value={st} set={setSt} items={['all', 'new', 'contacted', 'helped', 'declined'].map(k => [k, z[k]])} /><button className="btn" onClick={() => csv('alumni.csv', [['Имя', 'Телефон', 'Чем поможет', 'Статус', 'Заметка', 'Дата'], ...x.rows.map(r => [r.name, r.phone, r.help.map(h => z[h]).join(', '), z[r.status], r.admin_note, day(l, r.created_at)])])}>{z.csv}</button></div>
        {rows.length ? <ul className="cards">{rows.map(r => <li key={r.id}>
          <div className="head"><div><b>{r.name}</b><span className="mute small">{day(l, r.created_at)}</span></div><span className={'pill ' + r.status}>{z[r.status]}</span></div>
          <div className="chips">{r.help.map(h => <span key={h}>{z[h]}</span>)}</div>
          <div className="row"><a className="btn main small" href={tel(r.phone)}>{z.call} {r.phone}</a>{wa(r.phone) && <a className="btn small" href={wa(r.phone)} target="_blank" rel="noopener noreferrer">{z.wa}</a>}
            <select aria-label={z.status} value={r.status} onChange={e => patch(r.id, { status: e.target.value })}>{['new', 'contacted', 'helped', 'declined'].map(k => <option key={k} value={k}>{z[k]}</option>)}</select></div>
          <Note z={z} init={r.admin_note} save={v => patch(r.id, { admin_note: v })} />
        </li>)}</ul> : <p className="mute empty">{x.rows.length ? t.nav.nothing : z.noAl}</p>}</>; }}</Wait></>;
}
function Regs() {
  const { l, t, say } = useSite(), z = t.bal, api = useCall(), [d, load] = useLoad('/admin/regs'), [b] = useLoad('/admin/ball'), [st, setSt] = useState('all'), [q, setQ] = useState(''), [del, setDel] = useState(null), [run, sudo] = useSudo();
  const patch = async (id, x) => { const r = await api('PATCH', '/admin/regs', { id, ...x }); say(r.error || t.acc.saved); if (!r.error) load(); };
  const drop = async () => { const p = del; setDel(null); const r = await run(() => api('DELETE', '/admin/regs?id=' + p.id)); if (r.key === 'closed') return; say(r.error || t.acc.saved); load(); };
  return <><div className="hint2"><p>{z.regHint}</p>{b && !b.error && <p><b>{b.registration_open ? z.regOpen : z.regShut}</b></p>}</div>
    <Wait d={d} load={load}>{x => { const R = x.rows, rows = R.filter(r => (st === 'all' || r.status === st) && (!q || [r.first_name, r.last_name, r.grade, r.phone, r.email, r.pair_name].join(' ').toLowerCase().includes(q.toLowerCase())));
      const live = R.filter(r => r.status !== 'cancelled'), n = { all: R.length, paid: R.filter(r => r.status === 'paid').length, pending: R.filter(r => r.status === 'pending').length, people: live.reduce((s, r) => s + (r.has_pair ? 2 : 1), 0), inside: R.reduce((s, r) => s + !!r.checked_in_at + !!r.pair_checked_in_at, 0) };
      return <><dl className="nums">{[[z.regs, n.all], [z.paid, n.paid], [z.pending, n.pending], [z.people, n.people], [z.inside, n.inside]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="tools"><Field label={t.nav.search} placeholder={z.find} type="search" value={q} onChange={e => setQ(e.target.value)} /><Seg label={z.status} value={st} set={setSt} items={['all', 'pending', 'paid', 'cancelled'].map(k => [k, z[k]])} /><button className="btn" onClick={() => csv('registrations.csv', [['Имя', 'Фамилия', 'Класс', 'Телефон', 'Почта', 'Статус', 'Пара', 'Школа пары', 'Телефон пары', 'Пришёл', 'Пара пришла', 'Заметка', 'Дата'], ...R.map(r => [r.first_name, r.last_name, r.grade, r.phone, r.email, z[r.status], r.pair_name, r.pair_school, r.pair_phone, r.checked_in_at ? day(l, r.checked_in_at) : '', r.pair_checked_in_at ? day(l, r.pair_checked_in_at) : '', r.admin_note, day(l, r.created_at)])])}>{z.csv}</button></div>
        {rows.length ? <ul className="cards">{rows.map(r => <li key={r.id}>
          <div className="head"><div><b>{r.first_name} {r.last_name}</b><span className="mute small">{r.grade} · {r.email}</span></div><span className={'pill ' + r.status}>{z[r.status]}</span></div>
          {r.has_pair && <p className="mute small">{z.withPair}: {r.pair_name}, {r.pair_school}{r.pair_phone ? ', ' + r.pair_phone : ''}</p>}
          <div className="row"><a className="btn small" href={tel(r.phone)}>{z.call} {r.phone}</a>{r.status !== 'paid' && <button className="btn main small" onClick={() => patch(r.id, { status: 'paid' })}>{z.markPaid}</button>}{r.status !== 'pending' && <button className="btn small" onClick={() => patch(r.id, { status: 'pending' })}>{z.markWait}</button>}{r.status !== 'cancelled' && <button className="btn small" onClick={() => patch(r.id, { status: 'cancelled' })}>{z.cancel}</button>}<button className="btn small danger" onClick={() => setDel(r)}>{z.del}</button></div>
          <Note z={z} init={r.admin_note} save={v => patch(r.id, { admin_note: v })} />
        </li>)}</ul> : <p className="mute empty">{R.length ? t.nav.nothing : z.noRegs}</p>}</>; }}</Wait>
    <Dialog open={!!del} close={() => setDel(null)} title={del && fill(z.delAsk, { name: del.first_name + ' ' + del.last_name })}><div className="row"><button className="btn" onClick={() => setDel(null)}>{t.acc.cancel}</button><button className="btn danger" onClick={drop}>{z.del}</button></div></Dialog>{sudo}</>;
}
function Scan() {
  const { t } = useSite(), z = t.bal, api = useCall(), [res, setRes] = useState(null), [code, setCode] = useState(''), [on, setOn] = useState(false), [busy, setBusy] = useState(false), v = useRef(null), last = useRef(['', 0]);
  const check = useCallback(async (c, enter) => { setBusy(true); const r = await api('POST', '/admin/checkin', { code: c, enter }); setBusy(false); setRes({ ...r, code: c }); }, [api]);
  useEffect(() => {
    if (!on) return; let stream, stop = false, raf;
    (async () => {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); } catch { setOn(false); setRes({ state: 'cam' }); return; }
      v.current.srcObject = stream; await v.current.play().catch(() => {});
      const det = 'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null, jsQR = det ? null : (await import('jsqr')).default, cv = document.createElement('canvas');
      const tick = async () => {
        if (stop) return; const el = v.current; let txt = '';
        if (el?.readyState >= 2) {
          if (det) { const f = await det.detect(el).catch(() => []); txt = f[0]?.rawValue || ''; }
          else { const k = Math.min(1, 640 / el.videoWidth); cv.width = el.videoWidth * k; cv.height = el.videoHeight * k; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(el, 0, 0, cv.width, cv.height); txt = jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height)?.data || ''; }
        }
        if (txt && (txt !== last.current[0] || Date.now() - last.current[1] > 4000)) { last.current = [txt, Date.now()]; navigator.vibrate?.(60); check(txt); }
        raf = setTimeout(tick, 250);
      };
      tick();
    })();
    return () => { stop = true; clearTimeout(raf); stream?.getTracks().forEach(x => x.stop()); };
  }, [on, check]);
  const r = res, good = r?.state === 'ok' || r?.state === 'entered';
  const msg = r && ({ ok: z.ok, entered: z.entered, used: fill(z.used, { t: r.at ? new Date(r.at).toLocaleTimeString() : '' }), unpaid: z.unpaid, unknown: z.unknown, invalid: z.invalid, nopair: z.nopair, cam: z.camNo }[r.state] || r.error);
  return <div className="scan narrow2"><p className="mute">{z.scanHint}</p><div className="row"><button className="btn main" onClick={() => setOn(!on)}>{on ? z.camOff : z.camOn}</button></div>
    {on && <video ref={v} playsInline muted />}
    <form className="line" onSubmit={e => { e.preventDefault(); if (code.trim()) check(code.trim()); }}><Field label={z.code} value={code} onChange={e => setCode(e.target.value)} /><Btn busy={busy}>{z.check}</Btn></form>
    {r && <div className={'verdict ' + (good ? 'ok' : 'no')} role="status">{r.who && <b>{r.who.name}</b>}{r.who && <span className="small">{r.who.sub}</span>}<span>{msg}</span>{r.state === 'ok' && <div className="row"><Btn busy={busy} className="main" onClick={() => check(r.code, true)}>{z.enter}</Btn></div>}</div>}
  </div>;
}
function Ball() {
  const { t, say } = useSite(), z = t.bal, api = useCall(), [d, load, setD] = useLoad('/admin/ball'), [busy, setBusy] = useState(false), [run, sudo] = useSudo();
  const TYPES = { registration_open: 'bool', ball_date: 'datetime-local', map_url: 'url', schedule: 'area', dress_code: 'area', payment_info: 'area', ticket_note: 'area', fund_goal: 'number', fund_raised: 'number', fund_updated: 'date' };
  const save = async e => {
    e.preventDefault(); const f = e.currentTarget.elements, b = {};
    for (const k of Object.keys(z.f)) { const ty = TYPES[k]; if (ty === 'bool') b[k] = f[k].checked; else if (ty === 'number') b[k] = Number(f[k].value) || 0; else if (ty === 'datetime-local') b[k] = f[k].value ? new Date(f[k].value).toISOString() : ''; else b[k] = f[k].value; }
    setBusy(true); const r = await run(() => api('PUT', '/admin/ball', b)); setBusy(false); if (r.key === 'closed') return; if (!r.error) setD(r); say(r.error || t.acc.saved);
  };
  const local = s => { const x = new Date(s); return s && !isNaN(x) ? new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : ''; };
  return <><p className="mute" style={{ marginTop: 20 }}>{z.setHint}</p><Wait d={d} load={load}>{x => <form className="form2" onSubmit={save}>
    {Object.entries(z.f).map(([k, label]) => TYPES[k] === 'bool' ? <label key={k} className="check"><input type="checkbox" name={k} defaultChecked={!!x[k]} /><span>{label}</span></label>
      : <Field key={k} label={label} name={k} type={TYPES[k] === 'area' ? undefined : TYPES[k] || 'text'} rows={TYPES[k] === 'area' ? 4 : undefined} defaultValue={TYPES[k] === 'datetime-local' ? local(x[k]) : x[k] ?? ''} maxLength={2000} />)}
    <div className="row"><Btn busy={busy} className="main">{t.acc.save}</Btn></div></form>}</Wait>{sudo}</>;
}
