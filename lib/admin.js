import { route, fail } from './http.js';
import { me, sudo } from './session.js';
import { admin } from './db.js';

/* the owner: role in the database or a confirmed email from ADMIN_EMAILS */
export const owner = p => !!p && (p.role === 'admin' || root(p));
export const root = p => !!p.email_verified && (process.env.ADMIN_EMAILS || '').toLowerCase().split(/[\s,;]+/).filter(Boolean).includes(p.email.toLowerCase());
/* The whole admin API goes through here: the role is checked on every request. strict also needs a fresh emailed code */
export const guard = (fn, strict) => route(async (req, ctx) => {
  const p = await me();
  if (!owner(p)) return fail('denied', 403);
  if (strict && !(await sudo(p.id))) return fail('sudo', 403, { code: 'sudo' });
  return fn(req, { ...ctx, me: p });
});
export const log = async (p, action, target = '', info = {}) => {
  const { error } = await admin().from('admin_log').insert({ admin_id: p.id, action, target: String(target).slice(0, 200), info });
  if (error) console.error('admin_log:', error.message);
};
