import { ImageResponse } from 'next/og';
import { site } from '@/config/site.js';
export const size = { width: 512, height: 512 }, contentType = 'image/png';
export default function Icon() {
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: site.mail.bg, color: site.mail.accent, fontSize: 300, fontWeight: 600 }}>{site.name[0].toUpperCase()}</div>, size);
}
