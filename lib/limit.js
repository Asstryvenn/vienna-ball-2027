import { createHmac } from 'node:crypto';
import { admin } from './db.js';
import { need } from './env.js';

/* the address itself is not stored, only its fingerprint. On Vercel the platform sets x-forwarded-for, it cannot be forged from outside */
export const ipOf = req => {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  return createHmac('sha256', need('SESSION_SECRET')).update('ip:' + ip).digest('hex').slice(0, 24);
};
const mem = new Map();
const local = (key, secs) => {
  const t = Date.now();
  if (mem.size > 5000) for (const [k, v] of mem) if (v[1] < t) mem.delete(k);
  const v = mem.get(key), x = v && v[1] > t ? [v[0] + 1, v[1]] : [1, t + secs * 1000];
  mem.set(key, x);
  return x[0];
};
/* which request this is within the period. null: the counter table is not there yet */
export async function hit(key, secs) {
  const { data, error } = await admin().rpc('hit', { p_key: key, p_secs: secs });
  if (error) { console.error('hit:', error.message); return null; }
  return data;
}
export const unhit = async key => { await admin().rpc('unhit', { p_key: key }); };
/* without the counter table we count in memory instead of letting everyone through */
export const over = async (key, max, secs) => ((await hit(key, secs)) ?? local(key, secs)) > max;
