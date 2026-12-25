import { redirect } from 'next/navigation';
import { words } from '@/lib/lang.js';
import { meta, viewer } from '@/lib/page.js';
import { serverOn } from '@/lib/env.js';
import { googleOn } from '@/lib/google.js';
import { mailOn } from '@/lib/mail.js';
import { settings } from '@/lib/settings.js';
import { site } from '@/config/site.js';
import { Login } from '@/components/auth.js';

export const generateMetadata = async () => meta('/login', (await words()).t.auth.login);
export default async function Page() {
  const { to } = await words();
  if (await viewer()) redirect(to(site.afterLogin));
  return <Login on={{ google: serverOn() && googleOn(), mail: serverOn() && mailOn(), open: (await settings()).signup.open }} />;
}
