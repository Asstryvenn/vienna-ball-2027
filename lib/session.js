import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { need, serverOn } from './env.js';
import { profile } from './db.js';
import { mailOn } from './mail.js';

const mac = s => createHmac('sha256', need('SESSION_SECRET')).update(s).digest('base64url');
export const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};
export const seal = (o, sec) => {
  const b = Buffer.from(JSON.stringify({ ...o, exp: Math.floor(Date.now() / 1000) + sec })).toString('base64url');
  return b + '.' + mac(b);
};
export const open = t => {
  const [b, s] = String(t || '').split('.');
  if (!b || !s || !same(mac(b), s)) return null;
  try {
    const o = JSON.parse(Buffer.from(b, 'base64url'));
    return o.exp > Date.now() / 1000 ? o : null;
  } catch { return null; }
};

export const base = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' && !process.env.INSECURE_COOKIES, path: '/' };
const DAY = 86400;
/* sid: signed in. pre: the password is right, waiting for the code. g: Google sign-in in progress. sudo: a risky action was confirmed.
   Listed on the cookie page (config/legal.js): change both together */
/* reg marks the latest sign-up, so the code confirms exactly the password typed in this browser */
export const setPre = async (uid, purpose, reg = '', sec = 900) => (await cookies()).set('pre', seal({ uid, purpose, reg, k: 'pre' }, sec), { ...base, maxAge: sec });
export const setSession = async uid => {
  const c = await cookies();
  c.set('sid', seal({ uid, k: 's', at: Date.now() }, 30 * DAY), { ...base, maxAge: 30 * DAY });
  c.delete('pre');
};
export const clear = async () => { const c = await cookies(); for (const k of ['sid', 'pre', 'sudo']) c.delete(k); };
export const pre = async () => { const o = open((await cookies()).get('pre')?.value); return o?.k === 'pre' ? o : null; };
export const me = async () => {
  if (!serverOn()) return null;
  const o = open((await cookies()).get('sid')?.value); if (o?.k !== 's') return null;
  /* old sessions stop working after a password change, blocked people do not get in */
  const p = await profile(o.uid);
  return p && !p.blocked && !(p.session_from && new Date(p.session_from).getTime() > o.at) ? p : null;
};
/* Risky actions (deleting an account, the admin panel) ask for a fresh emailed code, it lasts 10 minutes */
export const setSudo = async uid => (await cookies()).set('sudo', seal({ uid, k: 'sudo' }, 600), { ...base, sameSite: 'strict', maxAge: 600 });
export const sudo = async uid => { if (!mailOn()) return true; const o = open((await cookies()).get('sudo')?.value); return o?.k === 'sudo' && o.uid === uid; };
