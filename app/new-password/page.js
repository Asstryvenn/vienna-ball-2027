import { redirect } from 'next/navigation';
import { words } from '@/lib/lang.js';
import { meta } from '@/lib/page.js';
import { pre } from '@/lib/session.js';
import { NewPassword } from '@/components/auth.js';

export const generateMetadata = async () => meta('/new-password', (await words()).t.auth.fresh, '', false);
export default async function Page() {
  if ((await pre().catch(() => null))?.purpose !== 'newpass') redirect((await words()).to('/reset'));
  return <NewPassword />;
}
