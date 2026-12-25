import { site, pick } from '@/config/site.js';
const l = site.languages[0];
export default function manifest() {
  return { name: site.name, short_name: site.name, description: pick(site.description, l), start_url: '/', display: 'standalone', background_color: site.mail.bg, theme_color: site.mail.accent, icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }, { src: '/apple-icon', sizes: '512x512', type: 'image/png' }] };
}
