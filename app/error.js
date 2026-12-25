'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { useSite } from '@/components/ui.js';
export default function Broke({ error, reset }) {
  const { t, to } = useSite();
  useEffect(() => { console.error(error); }, [error]);
  return <div className="page mid"><h1>{t.sys.broke}</h1><p className="mute">{t.sys.brokeHint}</p><div className="row"><button className="btn main" onClick={reset}>{t.sys.retry}</button><Link className="btn" href={to('/support')}>{t.nav.support}</Link></div></div>;
}
