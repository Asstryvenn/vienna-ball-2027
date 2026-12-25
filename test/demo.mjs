/* node test/demo.mjs [port]: the built site on stand-ins with sample people, to look at every screen without real keys.
   /demo?as=user or /demo?as=admin signs you in, codes are printed here and /demo/mail shows the last email */
import { createServer, request } from 'node:http';
import { createHmac } from 'node:crypto';
import { spawn } from 'node:child_process';
import { start, T, mails } from './fake.mjs';
import { env } from './env.mjs';
const P = +(process.argv[2] || 3100), F = `http://127.0.0.1:${P + 1}`, iso = d => new Date(Date.now() - d * 864e5).toISOString();
await start(P + 1);
const add = (id, email, name, o = {}) => { T.users.push({ id, email, password: 'Demo-2026' }); T.profiles.push({ id, email, name, lang: 'en', data: {}, email_verified: true, notify_email: true, role: 'user', blocked: false, session_from: null, last_seen: iso(0), terms_at: iso(9), created_at: iso(9), ...o }); };
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
add(id(1), 'user@demo.test', 'Demo'); add(id(2), 'boss@b.co', 'Owner'); add(id(3), 'blocked.person.with.a.long.address@demo.test', '', { blocked: true }); add(id(4), 'new@demo.test', 'Unconfirmed', { email_verified: false });
for (let i = 0; i < 30; i++) for (let k = 0; k < (i * 7) % 5; k++) T.activity.push({ user_id: id(k), day: iso(i).slice(0, 10) });
T.feedback.push({ id: id(9), user_id: id(1), kind: 'bug', text: 'Sample message: the button does not respond on the phone.', email: 'user@demo.test', info: { page: 'https://site.test/', screen: '390x844', browser: 'Sample browser' }, screenshot: null, status: 'new', created_at: iso(1) });
/* Vienna Ball samples: one paid registration with a partner, one waiting, two graduates' applications, registration open */
T.settings.push({ key: 'ball', value: { registration_open: true, date_text: '23 января 2027', time_text: 'Сбор гостей в 17:30, начало в 18:00', venue: 'Пятизвёздочный отель Астаны', price: '15 000 тнг', payment_info: 'Пример: перевод через Kaspi, в комментарии имя и класс.', dress_code: 'Вечерний.', ticket_note: 'Покажите QR-код на входе.', fund_goal: 4000000, fund_raised: 350000, fund_updated: '2026-12-24' } });
T.ball_registrations.push({ id: id(21), user_id: id(1), first_name: 'Аружан', last_name: 'Пример', grade: '11А', phone: '+7 700 000 00 01', has_pair: true, pair_name: 'Данияр Пример', pair_school: 'НИШ ФМН', pair_phone: null, parent_consent: true, status: 'paid', ticket_code: id(31), pair_ticket_code: id(32), checked_in_at: null, pair_checked_in_at: null, admin_note: null, created_at: iso(2) });
T.ball_registrations.push({ id: id(22), user_id: id(4), first_name: 'Алихан', last_name: 'Пример', grade: '10B', phone: '+7 700 000 00 02', has_pair: false, pair_name: null, pair_school: null, pair_phone: null, parent_consent: true, status: 'pending', ticket_code: id(33), pair_ticket_code: id(34), checked_in_at: null, pair_checked_in_at: null, admin_note: 'Пример заметки', created_at: iso(1) });
T.alumni_requests.push({ id: id(41), name: 'Пример Выпускник', phone: '+7 700 000 00 03', help: ['money', 'company'], status: 'new', admin_note: null, created_at: iso(0) }, { id: id(42), name: 'Второй Пример', phone: '87000000004', help: ['organization'], status: 'contacted', admin_note: 'ведёт Медина', created_at: iso(3) });
const app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(P + 2)], { env: { ...env(F), SITE_URL: `http://localhost:${P}`, ...(process.env.DEMO_BARE ? { SUPABASE_URL: '', RESEND_API_KEY: '' } : {}) }, stdio: ['ignore', 'ignore', 'inherit'] });
const seal = o => { const b = Buffer.from(JSON.stringify({ ...o, exp: Math.floor(Date.now() / 1000) + 9e4 })).toString('base64url'); return b + '.' + createHmac('sha256', 'test-session').update(b).digest('base64url'); };
let n = 0; setInterval(() => { for (; n < mails.length; n++) console.log('mail:', mails[n].to[0], mails[n].subject); }, 300);
createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/demo/mail') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(mails.at(-1) || {})); }
  if (u.pathname === '/demo') { const as = u.searchParams.get('as'); r.writeHead(302, { location: u.searchParams.get('to') || '/account', 'set-cookie': as === 'code' ? `pre=${seal({ uid: id(1), purpose: 'login', k: 'pre' })};path=/` : as === 'new' ? `pre=${seal({ uid: id(1), purpose: 'newpass', k: 'pre' })};path=/` : as ? `sid=${seal({ uid: id(as === 'admin' ? 2 : 1), k: 's', at: Date.now() })};path=/` : 'sid=;path=/;max-age=0' }); return r.end(); }
  q.pipe(request({ port: P + 2, path: q.url, method: q.method, headers: q.headers }, x => { r.writeHead(x.statusCode, x.headers); x.pipe(r); }).on('error', () => { r.writeHead(502); r.end('starting'); }));
}).listen(P, () => console.log(`http://localhost:${P}`));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { app.kill(); process.exit(); });
