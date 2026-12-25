'use client';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';

export const Site = createContext(null);
export const useSite = () => useContext(Site);

/* Every request to the server goes through here. A failed one comes back as { error: 'text for the person' }, it never throws */
export async function call(t, method, path, body) {
  try {
    const r = await fetch('/api' + path, { method, headers: { 'content-type': 'application/json', 'x-lang': document.documentElement.lang }, body: body && JSON.stringify(body) }), d = await r.json().catch(() => ({}));
    return r.ok ? d : { ...d, key: d.error, error: t.errors[d.error] || t.errors.server };
  } catch { return { key: 'net', error: t.errors.net }; }
}
export const useCall = () => { const { t } = useSite(); return useCallback((...a) => call(t, ...a), [t]); };

const P = {
  menu: 'M4 8h16M4 16h16', close: 'M6 6l12 12M18 6L6 18', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4.5 4.5', check: 'M5 12.5l4.5 4.5L19 7.5', clip: 'M20 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.8 17a1.6 1.6 0 0 1-2.3-2.3l7.3-7.2', more: 'M5 12h.01M12 12h.01M19 12h.01',
};
export const Icon = ({ n, s = 20 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={n === 'more' ? 2.6 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;
/* Google asks to show its sign unchanged on the sign-in button */
export const GoogleMark = () => <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>;

export function Field({ label, error, hint, extra, ...p }) {
  const id = useId(), { t } = useSite(), [see, setSee] = useState(false), pass = p.type === 'password', Tag = p.rows ? 'textarea' : 'input';
  return <div className="field"><div className="lab"><label htmlFor={id}>{label}</label>{extra}</div>
    <div className="inp"><Tag id={id} aria-invalid={!!error} aria-describedby={error || hint ? id + 'h' : undefined} {...p} type={pass && see ? 'text' : p.type} />{pass && <button type="button" className="see" aria-pressed={see} onClick={() => setSee(!see)}>{see ? t.auth.hide : t.auth.show}</button>}</div>
    {(error || hint) && <p id={id + 'h'} className={error ? 'bad' : 'mute small'} role={error ? 'alert' : undefined}>{error || hint}</p>}</div>;
}
export const Btn = ({ busy, className = '', children, ...p }) => <button {...p} className={'btn ' + className} disabled={busy || p.disabled} aria-busy={busy || undefined}><span>{children}</span>{busy && <i className="spin" />}</button>;
export const Switch = ({ on, set, label, hint }) => <label className="switch"><span>{label}{hint && <small>{hint}</small>}</span><input type="checkbox" role="switch" checked={on} onChange={e => set(e.target.checked)} /></label>;
export const Seg = ({ value, set, items, label }) => <div className="seg" role="radiogroup" aria-label={label}>{items.map(([k, x]) => <button key={k} type="button" role="radio" aria-checked={k === value} onClick={() => set(k)}>{x}</button>)}</div>;

/* the browser's own dialog: it keeps focus inside, closes on Esc and gives focus back.
   The close button is last, so the first field gets the focus */
export function Dialog({ open, close, title, children, className = '' }) {
  const r = useRef(null), { t } = useSite();
  useEffect(() => { const d = r.current; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={r} className={className} onClose={close} onClick={e => e.target === r.current && close()} aria-label={title}>{open && <div className="dbody">{title && <h2>{title}</h2>}{children}<button type="button" className="ico x" onClick={close} aria-label={t.nav.close}><Icon n="close" /></button></div>}</dialog>;
}

/* six separate boxes for the emailed code: paste, SMS-style autofill and backspace work */
export function CodeInput({ onDone, onChange, bad, busy }) {
  const { t } = useSite(), [v, set] = useState(Array(6).fill('')), box = useRef([]);
  const setV = n => { set(n); onChange?.(n.join('')); };
  useEffect(() => { if (bad) { setV(Array(6).fill('')); box.current[0]?.focus(); } }, [bad]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { box.current[0]?.focus(); }, []);
  const put = (i, s) => {
    const d = s.replace(/\D/g, ''); if (!d) return;
    const n = [...v]; [...d].slice(0, 6 - i).forEach((c, j) => { n[i + j] = c; });
    setV(n); box.current[Math.min(5, i + d.length)]?.focus();
    if (n.every(Boolean)) onDone(n.join(''));
  };
  return <div className={'code' + (bad ? ' shake' : '')} key={bad}>{v.map((c, i) => <input key={i} ref={e => { box.current[i] = e; }} value={c} disabled={busy} inputMode="numeric" autoComplete={i ? 'off' : 'one-time-code'} aria-label={t.auth.digit.replace('{n}', i + 1)} aria-invalid={!!bad}
    onFocus={e => e.target.select()} onChange={e => put(i, e.target.value.length > 1 && c ? e.target.value.replace(c, '') || c : e.target.value)} onPaste={e => { e.preventDefault(); put(i, e.clipboardData.getData('text')); }}
    onKeyDown={e => { if (e.key === 'Backspace') { e.preventDefault(); const n = [...v], k = c ? i : Math.max(0, i - 1); n[k] = ''; setV(n); box.current[k].focus(); } if (e.key === 'ArrowLeft') box.current[i - 1]?.focus(); if (e.key === 'ArrowRight') box.current[i + 1]?.focus(); }} />)}</div>;
}
/* countdown to a new code */
export function useWait(first = 0) {
  const [s, setS] = useState(first);
  useEffect(() => { if (s <= 0) return; const i = setTimeout(() => setS(s - 1), 1000); return () => clearTimeout(i); }, [s]);
  return [s, setS];
}

/* Risky actions. run(() => call(...)) repeats the action by itself after the person confirms it with an emailed code */
export function useSudo() {
  const { t } = useSite(), api = useCall(), [ask, setAsk] = useState(null), [bad, setBad] = useState(''), [n, setN] = useState(0), [busy, setBusy] = useState(false), [wait, setWait] = useWait();
  const code = async () => { const r = await api('POST', '/auth/sudo'); if (r.error) setBad(r.error); else if (r.next === 'code') setWait(r.wait); return r; };
  const run = act => new Promise(async res => {
    const r = await act(); if (r.key !== 'sudo') return res(r);
    setBad(''); setN(0); const s = await code(); if (s.next === 'done') return res(await act());
    if (s.error) return res(s);
    setAsk({ act, res });
  });
  const done = async c => {
    setBusy(true); const r = await api('POST', '/auth/sudo/verify', { code: c }); setBusy(false);
    if (r.error) { setBad(r.error); return setN(x => x + 1); }
    const { act, res } = ask; setAsk(null); res(await act());
  };
  const view = <Dialog open={!!ask} close={() => { ask?.res({ key: 'closed' }); setAsk(null); }} title={t.acc.sudo}><p className="mute">{t.acc.sudoHint}</p><CodeInput onDone={done} bad={n} busy={busy} />{bad && <p className="bad" role="alert">{bad}</p>}<Again wait={wait} go={() => { setBad(''); code(); }} /></Dialog>;
  return [run, view];
}
export const Again = ({ wait, go }) => { const { t } = useSite(); return <button type="button" className="link" disabled={wait > 0} onClick={go}>{wait > 0 ? t.auth.wait.replace('{s}', wait) : t.auth.again}</button>; };
