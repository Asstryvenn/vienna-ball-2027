import { ImageResponse } from 'next/og';
import { site, pick } from '@/config/site.js';
export const size = { width: 1200, height: 630 }, contentType = 'image/png', alt = site.name;
/* the picture in messengers. The built-in font has Latin letters only, so the English tagline is used */
export default function Image() {
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: site.mail.bg, color: site.mail.ink }}><div style={{ fontSize: 40 }}>{site.name}</div><div style={{ fontSize: 84, lineHeight: 1.05, letterSpacing: -3 }}>{pick(site.tagline, 'en')}</div></div>, size);
}
