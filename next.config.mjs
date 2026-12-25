const SITE = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
/* Content-Security-Policy is set in proxy.js: it needs a new nonce for every page */
/* Vienna Ball: the ball pages are plain HTML in public/ with their own design and their own CSP in a meta tag */
const STATIC = { '/': '/index.html', '/zayavka': '/zayavka/index.html', '/zayavka/': '/zayavka/index.html', '/alumni': '/alumni.html' };
export default {
  poweredByHeader: false,
  async rewrites() {
    return { beforeFiles: Object.entries(STATIC).map(([source, destination]) => ({ source, destination })) };
  },
  /* addresses of the old site keep working */
  async redirects() {
    return [['/account.html', '/account'], ['/admin.html', '/admin'], ['/privacy.html', '/privacy'], ['/kk', '/'], ['/en', '/']].map(([source, destination]) => ({ source, destination, permanent: true }));
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
      /* Vercel lets any site read files by default, we keep it to our own */
      { key: 'Access-Control-Allow-Origin', value: SITE },
      /* the camera is allowed for our own pages only: the entrance scanner in /admin */
      { key: 'Permissions-Policy', value: 'camera=(self), geolocation=(), microphone=()' },
    ] }, { source: '/api/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }];
  },
};
