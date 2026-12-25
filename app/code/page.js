import { redirect } from 'next/navigation';
import { words } from '@/lib/lang.js';
import { meta } from '@/lib/page.js';
import { pre } from '@/lib/session.js';
import { Code } from '@/components/auth.js';

export const generateMetadata = async () => meta('/code', (await words()).t.auth.code, '', false);
export default async function Page() {
  const s = await pre().catch(() => null), { to } = await words();
  if (!s) redirect(to('/login'));
  if (s.purpose === 'newpass') redirect(to('/new-password'));
  return <Code />;
}
