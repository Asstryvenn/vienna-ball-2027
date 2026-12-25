import { redirect } from 'next/navigation';
import { words } from '@/lib/lang.js';
import { meta, viewer } from '@/lib/page.js';
import { serverOn } from '@/lib/env.js';
import { googleOn } from '@/lib/google.js';
import { mailOn } from '@/lib/mail.js';
import { settings } from '@/lib/settings.js';
import { site } from '@/config/site.js';
import { Signup } from '@/components/auth.js';

export const generateMetadata = async () => meta('/signup', (await words()).t.auth.signup);
export default async function Page() {
  const { to } = await words();
  if (await viewer()) redirect(to(site.afterLogin));
  return <Signup on={{ google: serverOn() && googleOn(), mail: serverOn() && mailOn(), open: (await settings()).signup.open }} />;
}
