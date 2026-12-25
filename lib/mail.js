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
const C = site.mail, SERIF = "Georgia,'Times New Roman',serif";
/* the ball at night: midnight, ivory text, brass details. Pinyon Script shows where the mail app allows web fonts, Georgia italic elsewhere */
const shell = (lang, title, inner, foot) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark light"><meta name="supported-color-schemes" content="dark light">
<link href="https://fonts.googleapis.com/css2?family=Pinyon+Script&display=swap" rel="stylesheet"></head>
<body style="margin:0;background:${C.bg};font-family:${SERIF};color:${C.ink}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg}"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px">
<tr><td align="center" style="padding:0 0 26px;font-family:'Pinyon Script',${SERIF};font-style:italic;font-size:38px;line-height:1;color:${C.ink}">${esc(site.name)}</td></tr>
<tr><td style="background:${C.card};border-top:1px solid ${C.accent};padding:34px 34px 32px">
<h1 style="margin:0;font-family:${SERIF};font-size:26px;line-height:1.25;font-weight:normal;color:${C.ink}">${title}</h1>
<div style="width:40px;height:1px;background:${C.accent};margin:18px 0 20px;line-height:1px;font-size:1px">&nbsp;</div>${inner}</td></tr></table>
<p style="font-family:${SERIF};font-size:13px;line-height:1.6;color:${C.mute};max-width:400px;margin:22px auto 0;text-align:center">${foot}</p></td></tr></table></body></html>`;

/* why: signup, login, reset or sudo */
export const codeMail = (code, why, lang) => {
  const t = text(lang).mail, [h, p] = t[why];
  return {
    subject: t.subject.replace('{code}', code).replace('{name}', site.name),
    text: `${h}\n\n${code}\n\n${p}\n${t.live}`,
    html: shell(lang, h, `<p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:${C.ink}">${p}</p><div style="border:1px solid rgba(211,172,99,.35);padding:20px 10px;text-align:center;font-family:${SERIF};font-size:38px;letter-spacing:14px;color:${C.accent}">${code}</div><p style="margin:20px 0 0;font-size:14px;line-height:1.6;color:${C.mute}">${t.live}</p>`, t.ignore),
  };
};
/* Any email that is not a code. It always carries a one-click unsubscribe link that works without signing in */
export const newsMail = (p, { title, body, url = SITE() }) => {
  const t = text(p.lang).mail, off = `${SITE()}/api/unsub?t=${seal({ uid: p.id, k: 'unsub' }, 180 * 86400)}`;
  return {
    to: p.email, subject: title,
    headers: { 'List-Unsubscribe': `<${off}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    text: `${body}\n\n${url}\n\n${t.off}: ${off}`,
    html: shell(p.lang, esc(title), `<p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:${C.ink}">${esc(body)}</p><a href="${esc(url)}" style="display:inline-block;background:${C.accent};color:${C.bg};text-decoration:none;font-weight:bold;padding:13px 26px">${t.open}</a>`, `${t.why} <a href="${off}" style="color:${C.mute}">${t.off}</a>`),
  };
};
