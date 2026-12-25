import { json, fail, body } from '@/lib/http.js';
import { admin, ok } from '@/lib/db.js';
import { guard, log } from '@/lib/admin.js';
import { settings, drop } from '@/lib/settings.js';

const CHECK = {
  signup: v => (typeof v?.open === 'boolean' ? { open: v.open } : null),
  notice: v => (typeof v?.text === 'string' ? { text: v.text.trim().slice(0, 200) } : null),
};
export const GET = guard(async () => json(await settings(true)));
export const PUT = guard(async (req, ctx) => {
  const b = await body(req, 5000), rows = [];
  for (const [key, v] of Object.entries(b)) {
    const value = Object.hasOwn(CHECK, key) ? CHECK[key](v) : null;
    if (!value) return fail('bad');
    rows.push({ key, value, updated_at: new Date().toISOString() });
  }
  if (!rows.length) return fail('empty');
  ok(await admin().from('settings').upsert(rows));
  drop();
  await log(ctx.me, 'settings', rows.map(r => r.key).join(','), Object.fromEntries(rows.map(r => [r.key, r.value])));
  return json({ ok: true });
}, 1);
