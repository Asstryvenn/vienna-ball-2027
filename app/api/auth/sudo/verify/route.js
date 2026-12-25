import { route, json, fail, body } from '@/lib/http.js';
import { me, setSudo } from '@/lib/session.js';
import { check } from '@/lib/otp.js';
import { over } from '@/lib/limit.js';

export const POST = route(async req => {
  const p = await me(), code = String((await body(req, 1000)).code || '');
  if (!p) return fail('signin', 401);
  if (await over('sudo:' + p.id, 15, 3600)) return fail('many', 429);
  if (!/^\d{6}$/.test(code)) return fail('code6');
  const r = await check(p.id, 'login', code);
  if (r !== 'ok') return fail(r === 'locked' ? 'codeLocked' : r === 'wrong' ? 'code' : 'codeOld', r === 'locked' ? 429 : 400, { state: r });
  await setSudo(p.id);
  return json({ next: 'done' });
});
