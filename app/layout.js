import './globals.css';
import { fonts } from './fonts.js';
import { SITE } from '@/lib/env.js';
import { words } from '@/lib/lang.js';
import { viewer, look } from '@/lib/page.js';
import { settings } from '@/lib/settings.js';
import { site } from '@/config/site.js';
import { DOC_KEYS } from '@/config/legal.js';
import { Shell } from '@/components/shell.js';

export const metadata = {
  metadataBase: new URL(SITE()), applicationName: site.name, icons: { icon: '/icon.svg' },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined, yandex: process.env.YANDEX_VERIFICATION || undefined },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#0f1213' }] };

export default async function Layout({ children }) {
  const [{ l, t }, user, { theme, consent }, s] = await Promise.all([words(), viewer(), look(), settings()]);
  return <html lang={l} data-theme={theme} className={fonts}><body>
    <Shell l={l} t={t} user={user} theme={theme} consent={consent} docs={DOC_KEYS} notice={s.notice.text}>{children}</Shell>
  </body></html>;
}
