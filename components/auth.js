'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { site } from '@/config/site.js';
import { fill } from '@/config/text.js';
import { Again, Btn, CodeInput, Field, GoogleMark, useCall, useSite, useWait } from './ui.js';

/* the photo of the last ball beside every sign-in form */
function Art() { const { t } = useSite(); return <aside className="art" aria-hidden="true"><img src="/img/waltz-night.jpg" alt="" /><div><b>{site.name}</b><span>{t.auth.art}</span></div></aside>; }
const Card = ({ title, sub, children }) => <div className="split"><Art /><div className="auth"><header><h1>{title}</h1>{sub && <p>{sub}</p>}</header>{children}</div></div>;
const good = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
/* sends a form: checks, shows the error under the right field, opens the next screen */
function useForm(path, need) {
  const { t, to } = useSite(), api = useCall(), go = useRouter(), [busy, setBusy] = useState(false), [e, setE] = useState({});
  const send = async ev => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.currentTarget)), bad = {}, f = ev.currentTarget;
    if (need.includes('email') && !good(d.email || '')) bad.email = t.errors.email;
    if (need.includes('strong') && !(d.password?.length >= 8 && d.password.length <= 72)) bad.password = t.errors.password;
    if (need.includes('agree') && !d.agree) bad.agree = t.errors.agree;
    setE(bad); const k = Object.keys(bad)[0]; if (k) return f.elements[k].focus();
    setBusy(true); const r = await api('POST', path, { ...d, agree: !!d.agree });
    if (r.error) { setBusy(false); return setE({ [r.key === 'email' || r.key === 'exists' ? 'email' : r.key === 'password' ? 'password' : 'form']: r.error }); }
    if (r.next === 'code') go.push(to('/code')); else { go.replace(to(site.afterLogin)); go.refresh(); }
  };
  return { send, busy, e };
}
const Bad = ({ s }) => (s ? <p className="bad" role="alert">{s}</p> : null);
function Google({ on, both }) {
  const { l, t } = useSite();
  return on && <><a className="btn wide-b" href={'/api/auth/google?l=' + l}><GoogleMark />{t.auth.google}</a>{both && <p className="or"><span>{t.auth.or}</span></p>}</>;
}
export function Login({ on }) {
  const { t, to } = useSite(), { send, busy, e } = useForm('/auth/login', ['email']), q = useSearchParams().get('e');
  return <Card title={t.auth.login}><Bad s={q && t.errors[q]} />{!on.google && !on.mail && <p className="mute">{t.auth.off}</p>}<Google on={on.google} both={on.mail} />
    {on.mail && <form onSubmit={send} noValidate><Field label={t.auth.email} name="email" type="email" autoComplete="email" error={e.email} /><Field label={t.auth.password} name="password" type="password" autoComplete="current-password" error={e.password} extra={<Link href={to('/reset')}>{t.auth.forgot}</Link>} /><Bad s={e.form} /><Btn busy={busy} className="main wide-b">{t.nav.login}</Btn></form>}
    {on.open && <p className="alt">{t.auth.none} <Link href={to('/signup')}>{t.home.start}</Link></p>}</Card>;
}
export function Signup({ on }) {
  const { t, to } = useSite(), { send, busy, e } = useForm('/auth/register', ['email', 'strong', 'agree']), [a, b, c] = t.auth.agree.split(/\{terms\}|\{privacy\}/), docs = [<Link key="t" href={to('/terms')} target="_blank">{t.auth.terms}</Link>, <Link key="p" href={to('/privacy')} target="_blank">{t.auth.privacy}</Link>];
  if (!on.open) return <Card title={t.auth.signup} sub={t.auth.closed}><p className="alt"><Link href={to('/login')}>{t.nav.login}</Link></p></Card>;
  return <Card title={t.auth.signup}>{!on.google && !on.mail && <p className="mute">{t.auth.off}</p>}<Google on={on.google} both={on.mail} />
    {on.mail && <form onSubmit={send} noValidate><Field label={t.auth.name} name="name" autoComplete="given-name" maxLength={40} /><Field label={t.auth.email} name="email" type="email" autoComplete="email" error={e.email} /><Field label={t.auth.password} name="password" type="password" autoComplete="new-password" placeholder={t.auth.hint} error={e.password} />
      <label className="tick"><input type="checkbox" name="agree" aria-invalid={!!e.agree} /><span>{a}{docs[0]}{b}{docs[1]}{c}</span></label><Bad s={e.agree || e.form} /><Btn busy={busy} className="main wide-b">{t.home.start}</Btn></form>}
    {on.google && <p className="mute small">{t.auth.google2}{!on.mail && <> {docs[0]}, {docs[1]}</>}</p>}<p className="alt">{t.auth.have} <Link href={to('/login')}>{t.nav.login}</Link></p></Card>;
}
export function Reset({ on }) {
  const { t, to } = useSite(), { send, busy, e } = useForm('/auth/reset', ['email']);
  return <Card title={t.auth.reset} sub={on.mail ? t.auth.resetHint : t.auth.off}>{on.mail && <form onSubmit={send} noValidate><Field label={t.auth.email} name="email" type="email" autoComplete="email" error={e.email} /><Bad s={e.form} /><Btn busy={busy} className="main wide-b">{t.auth.next}</Btn></form>}<p className="alt"><Link href={to('/login')}>{t.nav.login}</Link></p></Card>;
}
export function Code() {
  const { t, to, say } = useSite(), api = useCall(), go = useRouter(), [i, setI] = useState(null), [bad, setBad] = useState(''), [n, setN] = useState(0), [busy, setBusy] = useState(false), [v, setV] = useState(''), [wait, setWait] = useWait();
  useEffect(() => { api('GET', '/auth/otp').then(r => { if (r.error) return setBad(r.error); setI(r); setWait(r.wait); }); }, [api, setWait]);
  const done = async code => {
    if (busy) return;
    setBusy(true); setBad(''); const r = await api('POST', '/auth/otp/verify', { code });
    if (r.error) { setBusy(false); setBad(r.error); return setN(x => x + 1); }
    go.replace(to(r.next === 'password' ? '/new-password' : site.afterLogin)); go.refresh();
  };
  const again = async () => { setBad(''); const r = await api('POST', '/auth/otp/send'); if (r.wait) setWait(r.wait); if (r.error) setBad(r.error); else say(t.auth.resent); };
  return <Card title={t.auth.code} sub={!i ? '\u00a0' : i.email ? fill(t.auth.sent, { email: i.email }) : t.auth.sentReset}>
    <form onSubmit={e => { e.preventDefault(); if (v.length === 6) done(v); }} noValidate><CodeInput onDone={done} onChange={setV} bad={n} busy={busy} /><Bad s={bad} /><Btn busy={busy} disabled={v.length < 6} className="main wide-b">{t.auth.confirm}</Btn></form>
    <div className="end2"><Again wait={wait} go={again} /><Link href={to('/login')}>{t.auth.other}</Link></div></Card>;
}
export function NewPassword() {
  const { t } = useSite(), { send, busy, e } = useForm('/auth/password', ['strong']);
  return <Card title={t.auth.fresh}><form onSubmit={send} noValidate><Field label={t.auth.password} name="password" type="password" autoComplete="new-password" placeholder={t.auth.hint} error={e.password} autoFocus /><Bad s={e.form} /><Btn busy={busy} className="main wide-b">{t.auth.save}</Btn></form></Card>;
}
