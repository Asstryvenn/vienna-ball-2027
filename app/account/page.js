import { redirect } from 'next/navigation';
import { words } from '@/lib/lang.js';
import { meta, viewer } from '@/lib/page.js';
import { me } from '@/lib/session.js';
import { mailOn } from '@/lib/mail.js';
import { date } from '@/config/text.js';
import { Account } from '@/components/account.js';

export const generateMetadata = async () => meta('/account', (await words()).t.acc.title, '', false);
export default async function Page() {
  const { l, to } = await words();
  if (!(await viewer())) redirect(to('/login'));
  const p = await me();
  return <Account p={{ name: p.name, email: p.email, since: date(l, p.created_at, true), notify: p.notify_email }} mail={mailOn()} />;
}
