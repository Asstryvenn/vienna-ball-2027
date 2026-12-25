import { admin } from './db.js';
import { serverOn } from './env.js';

/* what the owner changes in /admin without a deploy */
export const DEF = {
  signup: { open: true }, notice: { text: '' },
  /* Vienna Ball: what students see in the account and what the ball pages show */
  ball: {
    registration_open: false, date_text: '23 января 2027', ball_date: '', time_text: '', venue: 'Пятизвёздочный отель Астаны', address: '', map_url: '',
    schedule: '', dress_code: 'Вечерний. Девушки приходят в длинных вечерних платьях, без мини. Юноши в костюмах или смокингах.',
    price: '', payment_info: 'Оплата через Kaspi. Реквизиты появятся здесь, когда откроется продажа.', ticket_note: 'Покажите QR-код на входе. Один код пропускает одного человека.',
    fund_goal: 4000000, fund_raised: 0, fund_updated: '',
  },
};
/* The copy lives for half a minute and is shared by all parts of one server. A change made in /admin reaches everyone within that time */
const C = (globalThis.siteSettings ??= { at: 0, val: null });
export async function settings(fresh) {
  if (!serverOn()) return structuredClone(DEF);
  if (!fresh && C.val && Date.now() - C.at < 30_000) return C.val;
  const { data, error } = await admin().from('settings').select('key,value');
  if (error && C.val) return C.val;
  const s = structuredClone(DEF);
  for (const r of data || []) if (Object.hasOwn(s, r.key)) Object.assign(s[r.key], r.value);
  C.at = Date.now();
  return (C.val = s);
}
export const drop = () => { C.at = 0; };
