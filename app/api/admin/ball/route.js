import { json, fail, body } from '@/lib/http.js';
import { admin, ok } from '@/lib/db.js';
import { guard, log } from '@/lib/admin.js';
import { settings, drop, DEF } from '@/lib/settings.js';

/* the ball settings: date, place, prices, payment, the fund. Each value is checked against the default type.
   Saving needs a fresh emailed code, like the other site settings */
export const GET = guard(async () => json((await settings(true)).ball));
export const PUT = guard(async (req, ctx) => {
  const b = await body(req, 20000), cur = (await settings(true)).ball, v = { ...cur };
  for (const [k, d] of Object.entries(DEF.ball)) {
    if (!Object.hasOwn(b, k)) continue;
    const x = b[k];
    if (typeof d === 'boolean') { if (typeof x !== 'boolean') return fail('bad'); v[k] = x; }
    else if (typeof d === 'number') { const n = Number(x); if (!Number.isFinite(n) || n < 0 || n > 1e10) return fail('bad'); v[k] = Math.round(n); }
    else { if (typeof x !== 'string') return fail('bad'); v[k] = x.trim().slice(0, 2000); }
  }
  if (v.map_url && !/^https:\/\/[^\s"'<>]+$/.test(v.map_url)) return fail('url');
  ok(await admin().from('settings').upsert({ key: 'ball', value: v, updated_at: new Date().toISOString() }));
  drop();
  await log(ctx.me, 'ball', '', { keys: Object.keys(b) });
  return json(v);
}, 1);
