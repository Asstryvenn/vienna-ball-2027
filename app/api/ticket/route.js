import { route, json, fail, body } from '@/lib/http.js';
import { admin, ok } from '@/lib/db.js';
import { me } from '@/lib/session.js';
import { settings } from '@/lib/settings.js';
import { regFields, qr } from '@/lib/ball.js';

/* a student's own registration for the ball and the QR tickets */
const mine = async uid => ok(await admin().from('ball_registrations').select('*').eq('user_id', uid).maybeSingle());
const view = async (r, b) => {
  const info = { date_text: b.date_text, time_text: b.time_text, venue: b.venue, address: b.address, map_url: /^https:\/\//.test(b.map_url || '') ? b.map_url : '', schedule: b.schedule, dress_code: b.dress_code, price: b.price, ticket_note: b.ticket_note };
  if (!r) return { open: !!b.registration_open, reg: null, info: { date_text: b.date_text, dress_code: b.dress_code, price: b.price } };
  const paid = r.status === 'paid';
  return {
    open: !!b.registration_open, info: { ...info, payment_info: r.status === 'pending' ? b.payment_info : '' },
    reg: {
      first_name: r.first_name, last_name: r.last_name, grade: r.grade, phone: r.phone, has_pair: r.has_pair, pair_name: r.pair_name, pair_school: r.pair_school, pair_phone: r.pair_phone,
      status: r.status, created_at: r.created_at,
      /* the codes are shown only after payment, so an unpaid ticket cannot be screenshotted and passed on */
      qr: paid ? await qr(r.ticket_code) : null, pair_qr: paid && r.has_pair ? await qr(r.pair_ticket_code) : null,
    },
  };
};
export const GET = route(async () => {
  const p = await me(); if (!p) return fail('signin', 401);
  return json(await view(await mine(p.id), (await settings()).ball));
});
export const POST = route(async req => {
  const p = await me(); if (!p) return fail('signin', 401);
  const b = (await settings(true)).ball, x = await body(req, 5000);
  if (!b.registration_open) return fail('regClosed');
  if (await mine(p.id)) return fail('regExists', 409);
  if (x.parent_consent !== true) return fail('consent');
  const { v, error } = regFields(x); if (error) return fail(error);
  ok(await admin().from('ball_registrations').insert({ ...v, user_id: p.id, parent_consent: true }));
  return json(await view(await mine(p.id), b));
});
export const PATCH = route(async req => {
  const p = await me(); if (!p) return fail('signin', 401);
  const r = await mine(p.id); if (!r) return fail('bad');
  /* after payment the data is changed only by the team, so a paid ticket cannot be moved to someone else */
  if (r.status !== 'pending') return fail('regLocked', 409);
  const { v, error } = regFields(await body(req, 5000)); if (error) return fail(error);
  ok(await admin().from('ball_registrations').update({ ...v, updated_at: new Date().toISOString() }).eq('id', r.id));
  return json(await view(await mine(p.id), (await settings()).ball));
});
