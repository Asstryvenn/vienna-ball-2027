'use client';
import { useRef, useState } from 'react';
import { Btn, Field, Icon, Seg, useCall, useSite } from './ui.js';

/* the picture is made smaller in the browser: it uploads fast and loses hidden data such as the place where it was taken */
const shrink = file => new Promise((res, rej) => {
  const i = new Image();
  i.onload = () => { const k = Math.min(1, 1200 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(i.src); res(c.toDataURL('image/jpeg', .7)); };
  i.onerror = rej; i.src = URL.createObjectURL(file);
});
export function Support({ email }) {
  const { t } = useSite(), s = t.sup, api = useCall(), [kind, setKind] = useState('support'), [e, setE] = useState({}), [busy, setBusy] = useState(false), [done, setDone] = useState(''), [shot, setShot] = useState(null), file = useRef(null);
  const send = async ev => {
    ev.preventDefault(); const f = ev.currentTarget.elements, text = f.text.value.trim(), mail = f.email.value.trim(), bad = {};
    if (text.length < 5) bad.text = t.errors.text;
    if ((kind === 'support' || mail) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) bad.email = t.errors.email;
    setE(bad); const k = Object.keys(bad)[0]; if (k) return f[k].focus();
    setBusy(true); const r = await api('POST', '/feedback', { kind, text, email: mail, shot: shot?.d, info: { page: document.referrer.startsWith(location.origin) ? document.referrer : location.href, browser: navigator.userAgent, screen: `${innerWidth}x${innerHeight}` } }); setBusy(false);
    if (r.error) return setE({ form: r.error });
    setShot(null); setDone(mail ? s.doneHint : s.thanks);
  };
  if (done) return <section className="part done" role="status"><span className="ok"><Icon n="check" s={26} /></span><h2>{s.done}</h2><p className="mute">{done}</p><button className="btn" onClick={() => setDone('')}>{s.more}</button></section>;
  return <form className="part" onSubmit={send} noValidate><Seg label={s.kind} value={kind} set={setKind} items={[['support', s.support], ['bug', s.bug], ['idea', s.idea]]} />
    <Field label={s.text} name="text" rows={5} maxLength={4000} error={e.text} /><Field label={kind === 'support' ? s.email : `${s.email}, ${s.optional}`} name="email" type="email" autoComplete="email" defaultValue={email} error={e.email} />
    <div className="shot"><input ref={file} type="file" accept="image/*" hidden onChange={async ev => { const x = ev.target.files[0]; ev.target.value = ''; if (!x) return; try { setShot({ n: x.name, d: await shrink(x) }); setE({}); } catch { setE({ form: s.shotBad }); } }} />{shot ? <><Icon n="clip" /><span>{shot.n}</span><button type="button" className="link" onClick={() => setShot(null)}>{s.shotOff}</button></> : <button type="button" className="link" onClick={() => file.current.click()}><Icon n="clip" />{s.shot}</button>}</div>
    {e.form && <p className="bad" role="alert">{e.form}</p>}<div className="row"><Btn busy={busy} className="main">{s.send}</Btn></div><p className="mute small">{s.with}</p></form>;
}
