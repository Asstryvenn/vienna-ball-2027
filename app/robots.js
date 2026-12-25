import { SITE } from '@/lib/env.js';
/* read the site address when asked, not at build time */
export const dynamic = 'force-dynamic';
export default function robots() { return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: SITE() + '/sitemap.xml' }; }
