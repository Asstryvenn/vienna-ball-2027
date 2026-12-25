import { need, SITE } from './env.js';
import { esc } from './http.js';
import { seal } from './session.js';
import { site } from '../config/site.js';
import { text } from '../config/text.js';

export const mailOn = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
export async function send({ to, subject, html, text, key, headers, replyTo }) {
  const r = await fetch((process.env.RESEND_URL || 'https://api.resend.com') + '/emails', {
    method: 'POST', signal: AbortSignal.timeout(10_000),
    headers: { authorization: `Bearer ${need('RESEND_API_KEY')}`, 'content-type': 'application/json', ...(key ? { 'idempotency-key': key } : {}) },
    body: JSON.stringify({ from: need('EMAIL_FROM'), to: [to], subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}), ...(headers ? { headers } : {}) }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

/* mail apps do not read CSS files or light-dark(), so colours are plain hex from config/site.js */
const C = site.mail;
const shell = (lang, title, inner, foot) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head>
<body style="margin:0;background:${C.bg};font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:${C.ink}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:16px">
<tr><td style="padding:28px 32px 0;font-weight:600;font-size:18px">${esc(site.name)}</td></tr>
<tr><td style="padding:20px 32px 30px"><h1 style="margin:0 0 10px;font-size:24px;line-height:1.25;font-weight:600">${title}</h1>${inner}</td></tr></table>
<p style="font-size:13px;line-height:1.5;color:#6b6b76;max-width:420px;margin:18px auto 0">${foot}</p></td></tr></table></body></html>`;

/* why: signup, login, reset or sudo */
export const codeMail = (code, why, lang) => {
  const t = text(lang).mail, [h, p] = t[why];
  return {
    subject: t.subject.replace('{code}', code).replace('{name}', site.name),
    text: `${h}\n\n${code}\n\n${p}\n${t.live}`,
    html: shell(lang, h, `<p style="margin:0 0 20px;font-size:16px;line-height:1.5">${p}</p><div style="background:${C.soft};border-radius:12px;padding:18px;text-align:center;font-size:34px;font-weight:600;letter-spacing:10px;color:${C.accent}">${code}</div><p style="margin:20px 0 0;font-size:14px;line-height:1.5;color:#6b6b76">${t.live}</p>`, t.ignore),
  };
};
/* Any email that is not a code. It always carries a one-click unsubscribe link that works without signing in */
export const newsMail = (p, { title, body, url = SITE() }) => {
  const t = text(p.lang).mail, off = `${SITE()}/api/unsub?t=${seal({ uid: p.id, k: 'unsub' }, 180 * 86400)}`;
  return {
    to: p.email, subject: title,
    headers: { 'List-Unsubscribe': `<${off}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    text: `${body}\n\n${url}\n\n${t.off}: ${off}`,
    html: shell(p.lang, esc(title), `<p style="margin:0 0 20px;font-size:16px;line-height:1.5">${esc(body)}</p><a href="${esc(url)}" style="display:inline-block;background:${C.accent};color:#fff;text-decoration:none;font-weight:600;border-radius:100px;padding:13px 22px">${t.open}</a>`, `${t.why} <a href="${off}" style="color:#6b6b76">${t.off}</a>`),
  };
};
