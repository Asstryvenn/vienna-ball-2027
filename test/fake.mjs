/* Stand-ins for Supabase, Resend and Google: the whole server is checked without real keys */
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
const now = () => new Date().toISOString();
export const T = { users: [], profiles: [], otp_codes: [], feedback: [], hits: [], activity: [], settings: [], mail_log: [], admin_log: [], ball_registrations: [], alumni_requests: [] };
export const mails = [], G = { claims: {}, last: {} }, flags = { mailFail: 0 };
const DEF = {
  profiles: () => ({ name: '', lang: 'en', data: {}, email_verified: false, notify_email: true, role: 'user', blocked: false, session_from: null, last_seen: null, terms_at: null, created_at: now() }),
  feedback: () => ({ id: randomUUID(), status: 'new', screenshot: null, created_at: now() }),
  otp_codes: () => ({ id: randomUUID(), attempts: 0, used_at: null, created_at: now() }),
  ball_registrations: () => ({ id: randomUUID(), status: 'pending', ticket_code: randomUUID(), pair_ticket_code: randomUUID(), checked_in_at: null, pair_checked_in_at: null, admin_note: null, created_at: now() }),
  alumni_requests: () => ({ id: randomUUID(), status: 'new', admin_note: null, created_at: now() }),
};
const PK = { ball_registrations: ['id'], alumni_requests: ['id'], profiles: ['id'], otp_codes: ['id'], feedback: ['id'], hits: ['k'], activity: ['user_id', 'day'], settings: ['key'], mail_log: ['user_id', 'day'], admin_log: ['id'] };
const val = v => (v === 'null' ? null : v === 'true' ? true : v === 'false' ? false : v);
const pass = (r, q) => [...q].every(([k, v]) => {
  if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k)) return true;
  if (k === 'or') return v.slice(1, -1).split(',').some(c => { const [f, op, ...x] = c.split('.'); return pass(r, [[f, op + '.' + x.join('.')]]); });
  const i = v.indexOf('.'), op = v.slice(0, i), x = v.slice(i + 1), a = r[k];
  if (op === 'eq') return String(a) === x;
  if (op === 'neq') return String(a) !== x;
  if (op === 'is') return a === val(x);
  if (a == null) return false;
  if (op === 'gt') return String(a) > x;
  if (op === 'gte') return String(a) >= x;
  if (op === 'lt') return String(a) < x;
  if (op === 'in') return x.slice(1, -1).split(',').map(s => s.replace(/"/g, '')).includes(String(a));
  throw Error('op ' + op);
});
const RPC = {
  use_otp: b => {
    const r = T.otp_codes.filter(x => x.user_id === b.p_user && x.purpose === b.p_purpose && !x.used_at).at(-1);
    if (!r) return 'none'; if (new Date(r.expires_at) < new Date()) return 'expired'; if (r.attempts >= 5) return 'locked';
    if (r.code_hash === b.p_hash) { r.used_at = now(); return 'ok'; } return ++r.attempts >= 5 ? 'locked' : 'wrong';
  },
  hit: b => { const t = Date.now(), h = T.hits.find(x => x.k === b.p_key); if (h && Date.parse(h.until) > t) return ++h.n; const n = { k: b.p_key, n: 1, until: new Date(t + b.p_secs * 1000).toISOString() }; h ? Object.assign(h, n) : T.hits.push(n); return 1; },
  unhit: b => { const h = T.hits.find(x => x.k === b.p_key); if (h) h.n--; return null; },
  admin_stats: () => ({ users: T.profiles.length, new7: T.profiles.length, active7: T.profiles.filter(x => x.last_seen).length, tickets: T.feedback.filter(x => x.status !== 'done').length, days: [...Array(30)].map((_, i) => { const d = new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10); return { d, r: 0, a: T.activity.filter(x => x.day === d).length }; }) }),
  admin_users: b => { const a = T.profiles.filter(x => !b.p_q || (x.email + x.name).toLowerCase().includes(b.p_q.toLowerCase())); return { total: a.length, rows: a.slice(b.p_offset, b.p_offset + b.p_limit).map(({ id, email, name, created_at, last_seen, email_verified, role, blocked }) => ({ id, email, name, created_at, last_seen, email_verified, role, blocked })) }; },
};
export const start = port => new Promise(res => {
  const s = createServer(async (req, rs) => {
    let t = ''; for await (const c of req) t += c;
    const out = (o, c = 200) => { rs.writeHead(c, { 'content-type': 'application/json' }); rs.end(o === undefined ? '' : JSON.stringify(o)); }, u = new URL(req.url, 'http://x'), p = u.pathname;
    try {
      if (p === '/token') { const q = new URLSearchParams(t); G.last = Object.fromEntries(q); return out({ id_token: 'x.' + Buffer.from(JSON.stringify(G.claims)).toString('base64url') + '.y' }, q.get('code') === 'good' ? 200 : 400); }
      const b = t ? JSON.parse(t) : null, m = p.match(/^\/auth\/v1\/admin\/users\/(.+)/);
      if (p === '/emails') { if (flags.mailFail) return out({ message: 'no' }, 500); mails.push(b); return out({ id: '1' }); }
      if (p === '/auth/v1/admin/users') { if (T.users.some(x => x.email === b.email)) return out({ msg: 'exists' }, 422); const x = { id: randomUUID(), ...b }; T.users.push(x); return out({ id: x.id, email: x.email }); }
      if (m) {
        const x = T.users.find(z => z.id === m[1]); if (!x) return out({ msg: 'not found' }, 404);
        if (req.method === 'DELETE') { T.users.splice(T.users.indexOf(x), 1); T.profiles = T.profiles.filter(r => r.id !== x.id); for (const k of ['otp_codes', 'feedback', 'activity', 'mail_log', 'ball_registrations']) T[k] = T[k].filter(r => r.user_id !== x.id); return out({}); }
        if (req.method !== 'GET') Object.assign(x, b); return out({ id: x.id, email: x.email, app_metadata: x.app_metadata });
      }
      if (p === '/auth/v1/token') { const x = T.users.find(z => z.email === b.email && z.password === b.password); return x ? out({ access_token: 'a.b.c', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, user: { id: x.id, email: x.email } }) : out({ error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400); }
      if (p.startsWith('/rest/v1/rpc/')) return out(RPC[p.slice(13)](b || {}));
      const k = p.replace('/rest/v1/', ''), q = u.searchParams, pref = req.headers.prefer || '', one = (req.headers.accept || '').includes('vnd.pgrst.object');
      if (!T[k]) return out({ message: 'no table ' + k }, 404);
      const give = a => (one ? (a.length === 1 ? out(a[0]) : out({ code: 'PGRST116', message: 'rows', details: `The result contains ${a.length} rows` }, 406)) : out(a));
      if (req.method === 'GET') {
        let a = T[k].filter(r => pass(r, q)); const o = q.get('order')?.split('.'), from = +q.get('offset') || 0;
        if (o) a = [...a].sort((x, y) => (x[o[0]] < y[o[0]] ? -1 : 1) * (o[1] === 'desc' ? -1 : 1));
        if (q.get('limit')) a = a.slice(from, from + +q.get('limit'));
        return give(k === 'feedback' ? a.map(r => ({ ...r, has_shot: !!r.screenshot })) : a);
      }
      if (req.method === 'POST') {
        const up = pref.includes('merge-duplicates'), a = [];
        for (const r of [b].flat()) { const e = T[k].find(x => PK[k].every(c => r[c] !== undefined && x[c] === r[c])); if (e && !up) return out({ code: '23505', message: 'duplicate' }, 409); if (e) { Object.assign(e, r); a.push(e); } else { const n = { ...DEF[k]?.(), ...r }; T[k].push(n); a.push(n); } }
        return pref.includes('return=representation') ? give(a) : out(undefined, 201);
      }
      const hit = T[k].filter(r => pass(r, q));
      if (req.method === 'PATCH') hit.forEach(r => Object.assign(r, b)); else T[k] = T[k].filter(r => !hit.includes(r));
      return pref.includes('return=representation') ? give(hit) : (rs.writeHead(204), rs.end());
    } catch (e) { console.error(e); out({ message: String(e) }, 500); }
  }).listen(port, '127.0.0.1', () => res(s));
});
