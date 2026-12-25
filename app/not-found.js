import Link from 'next/link';
import { words } from '@/lib/lang.js';
export const generateMetadata = async () => ({ title: (await words()).t.sys.lost });
export default async function NotFound() {
  const { t, to } = await words();
  return <div className="page mid"><h1>{t.sys.lost}</h1><p className="mute">{t.sys.lostHint}</p><div className="row"><Link className="btn main" href={to('/')}>{t.sys.home}</Link><Link className="btn" href={to('/support')}>{t.nav.support}</Link></div></div>;
}
