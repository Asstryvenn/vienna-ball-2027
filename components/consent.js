'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { site } from '@/config/site.js';
import { useSite } from './ui.js';
import { remember } from './shell.js';

/* Analytics starts only here and only after "yes". Put its start code into this function
   and its address into the Content-Security-Policy in proxy.js */
function startAnalytics() {}

export function Consent({ first }) {
  const { t, to } = useSite(), [a, setA] = useState(first), ask = !!site.analytics;
  useEffect(() => { if (ask && a === 'yes') startAnalytics(); }, [a, ask]);
  if (a) return null;
  const set = v => { remember('consent', v); setA(v); };
  return <aside className="cookie" aria-label={t.nav.cookies}><p>{ask ? t.cookie.ask : t.cookie.text} <Link href={to('/cookies')}>{t.cookie.more}</Link></p>{ask ? <div className="row"><button className="btn small" onClick={() => set('no')}>{t.cookie.no}</button><button className="btn small" onClick={() => set('yes')}>{t.cookie.yes}</button></div> : <button className="btn small" onClick={() => set('no')}>{t.cookie.ok}</button>}</aside>;
}
