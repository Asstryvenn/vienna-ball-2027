import QRCode from 'qrcode';
import { esc } from './http.js';

/* Vienna Ball: checks for student registrations and alumni applications. The same rules live in supabase/schema.sql */
export const PHONE = /^\+?[0-9 ()-]{10,20}$/;
export const HELP = ['money', 'organization', 'company'];
export const AL_STATUS = ['new', 'contacted', 'helped', 'declined'];
export const REG_STATUS = ['pending', 'paid', 'cancelled'];
const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/* a student's own form: only these fields, the status and the ticket codes are never taken from the browser */
export function regFields(b) {
  const v = {
    first_name: str(b.first_name, 60), last_name: str(b.last_name, 60), grade: str(b.grade, 6), phone: str(b.phone, 20),
    has_pair: b.has_pair === true, pair_name: str(b.pair_name, 120) || null, pair_school: str(b.pair_school, 120) || null, pair_phone: str(b.pair_phone, 20) || null,
  };
  if (!v.first_name || !v.last_name || !v.grade) return { error: 'fields' };
  if (!PHONE.test(v.phone)) return { error: 'phone' };
  if (v.pair_phone && !PHONE.test(v.pair_phone)) return { error: 'phone' };
  if (v.has_pair && (!v.pair_name || !v.pair_school)) return { error: 'pair' };
  if (!v.has_pair) Object.assign(v, { pair_name: null, pair_school: null, pair_phone: null });
  return { v };
}
export function alumniFields(b) {
  const name = str(b.name, 80), phone = str(b.phone, 20), help = Array.isArray(b.help) ? [...new Set(b.help.filter(x => HELP.includes(x)))] : [];
  if (name.length < 2) return { error: 'fields' };
  if (!PHONE.test(phone)) return { error: 'phone' };
  if (!help.length) return { error: 'help' };
  return { v: { name, phone, help } };
}
/* the QR code is drawn on the server as an SVG picture: VB1:<code> */
export const qr = code => QRCode.toString('VB1:' + code, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }).then(s => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64'));
export const ticketCode = s => { const m = /^(?:VB1:)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(String(s || '').trim()); return m ? m[1].toLowerCase() : ''; };
/* public part of the ball settings: the ball pages show the date and the fund */
export const publicBall = b => ({ date_text: b.date_text, ball_date: b.ball_date, registration_open: b.registration_open, fund_goal: b.fund_goal, fund_raised: b.fund_raised, fund_updated: b.fund_updated });
export const HELP_RU = { money: 'деньгами', organization: 'с организацией', company: 'связями с компанией' };
export const alumniMail = a => ({
  subject: `Новая заявка выпускника: ${a.name}`,
  text: `${a.name}\n${a.phone}\nЧем поможет: ${a.help.map(x => HELP_RU[x]).join(', ')}`,
  html: `<p><b>${esc(a.name)}</b><br>${esc(a.phone)}<br>Чем поможет: ${esc(a.help.map(x => HELP_RU[x]).join(', '))}</p>`,
});
