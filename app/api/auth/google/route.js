import { cookies } from 'next/headers';
import { route } from '@/lib/http.js';
import { SITE } from '@/lib/env.js';
import { begin, googleOn } from '@/lib/google.js';
import { seal, base } from '@/lib/session.js';
import { okLang, href } from '@/lib/lang.js';

export const GET = route(async req => {
  const l = okLang(new URL(req.url).searchParams.get('l'));
  if (!googleOn()) return Response.redirect(SITE() + href(l, '/login') + '?e=google', 302);
  const { o, url } = begin();
  (await cookies()).set('g', seal({ ...o, l }, 600), { ...base, maxAge: 600 });
  return Response.redirect(url, 302);
});
