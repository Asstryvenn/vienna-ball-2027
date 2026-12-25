'use client';
import './globals.css';
import { text } from '@/config/text.js';
import { site } from '@/config/site.js';
/* only when the frame of the site itself broke, so there is no language or theme here */
export default function Broke() {
  const t = text(site.languages[0]).sys;
  return <html lang={site.languages[0]}><body><div className="page mid"><h1>{t.broke}</h1><p className="mute">{t.brokeHint}</p><a className="btn main" href="/">{t.home}</a></div></body></html>;
}
