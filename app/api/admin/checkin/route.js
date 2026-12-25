import { json, fail, body } from '@/lib/http.js';
import { admin, ok } from '@/lib/db.js';
import { guard, log } from '@/lib/admin.js';
import { ticketCode } from '@/lib/ball.js';

/* the entrance: look a ticket up by its QR code and let one person in once */
export const POST = guard(async (req, ctx) => {
  const b = await body(req, 1000), code = ticketCode(b.code);
  if (!code) return json({ state: 'invalid' });
  const db = admin(), r = ok(await db.from('ball_registrations').select('*').or(`ticket_code.eq.${code},pair_ticket_code.eq.${code}`).maybeSingle());
  if (!r) return json({ state: 'unknown' });
  const pair = r.pair_ticket_code === code, at = pair ? r.pair_checked_in_at : r.checked_in_at;
  const who = pair ? { name: r.pair_name, sub: `пара ${r.first_name} ${r.last_name}, ${r.pair_school || ''}` } : { name: `${r.first_name} ${r.last_name}`, sub: `${r.grade} класс` };
  if (pair && !r.has_pair) return json({ state: 'nopair', who });
  if (r.status !== 'paid') return json({ state: 'unpaid', status: r.status, who });
  if (at) return json({ state: 'used', at, who });
  if (b.enter !== true) return json({ state: 'ok', who });
  const col = pair ? 'pair_checked_in_at' : 'checked_in_at', now = new Date().toISOString();
  /* only if nobody marked it a moment earlier on another phone */
  const done = ok(await db.from('ball_registrations').update({ [col]: now }).eq('id', r.id).is(col, null).select('id'));
  if (!done.length) return json({ state: 'used', at: now, who });
  await log(ctx.me, 'checkin', r.id, { pair });
  return json({ state: 'entered', who });
});
