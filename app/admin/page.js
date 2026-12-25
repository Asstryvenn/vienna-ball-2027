import { redirect } from 'next/navigation';
import { words } from '@/lib/lang.js';
import { meta, viewer } from '@/lib/page.js';
import { Admin } from '@/components/admin.js';

export const generateMetadata = async () => meta('/admin', (await words()).t.adm.title, '', false);
export default async function Page() {
  if (!(await viewer())?.admin) redirect((await words()).to('/'));
  return <Admin />;
}
