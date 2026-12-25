export const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });
/* error is a key from config/text.js (errors), the browser shows it in the visitor's language */
export const fail = (error, status = 400, more = {}) => json({ error, ...more }, status);

/* Requests that change something are accepted only from our own site.
   Browsers always send Origin with POST, PUT, PATCH and DELETE. Without it we let in only what did not come from a browser */
const sameOrigin = req => {
  const o = req.headers.get('origin');
  if (!o) return !['cross-site', 'same-site'].includes(req.headers.get('sec-fetch-site'));
  try { return new URL(o).host === (req.headers.get('x-forwarded-host') || req.headers.get('host')); } catch { return false; }
};
export const route = fn => async (req, ctx) => {
  if (req.method !== 'GET' && !sameOrigin(req)) return fail('origin', 403);
  try { return await fn(req, ctx); } catch (e) {
    /* details go to the server log only */
    console.error(e);
    return fail('server', 500);
  }
};
/* read in chunks and stop as soon as the limit is passed */
export const raw = async (req, max) => {
  if (+(req.headers.get('content-length') || 0) > max) return null;
  if (!req.body) return '';
  const a = []; let n = 0;
  for await (const c of req.body) { n += c.length; if (n > max) return null; a.push(c); }
  return Buffer.concat(a).toString('utf8');
};
export const body = async (req, max = 100_000) => {
  const t = await raw(req, max);
  if (!t) return {};
  try { const o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; }
};
export const mail = v => { const e = String(v || '').trim().toLowerCase(); return e.length < 255 && /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(e) ? e : ''; };
export const strong = p => typeof p === 'string' && p.length >= 8 && p.length <= 72;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const uuid = v => (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v || '') ? v : '');
/* a screenshot from the support form: a real JPEG or nothing */
export const jpeg = (v, max) => {
  if (typeof v !== 'string' || v.length > max || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v)) return null;
  const b = Buffer.from(v.slice(23), 'base64');
  return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff && b.at(-2) === 0xff && b.at(-1) === 0xd9 ? v : null;
};
