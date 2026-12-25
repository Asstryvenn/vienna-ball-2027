import { NextResponse } from 'next/server';
import { site } from './config/site.js';

const [MAIN, ...REST] = site.languages, dev = process.env.NODE_ENV !== 'production';
/* Runs before every page: takes the language out of the address and sets the Content-Security-Policy.
   Need another service (analytics, maps, a video)? Add exactly its address here, not a wildcard */
/* Vienna Ball: these addresses show the plain HTML ball pages from public/, they carry their own CSP */
const STATIC = new Set(['/', '/zayavka', '/zayavka/', '/alumni']);
export function proxy(req) {
  if (STATIC.has(req.nextUrl.pathname)) return NextResponse.next();
  const u = req.nextUrl.clone(), [, first] = u.pathname.split('/'), h = new Headers(req.headers);
  /* /en/... is the same page as /..., one page must have one address */
  if (first === MAIN) { u.pathname = u.pathname.slice(MAIN.length + 1) || '/'; return NextResponse.redirect(u, 308); }
  const lang = REST.includes(first) ? first : MAIN, nonce = btoa(crypto.randomUUID());
  const path = lang === MAIN ? u.pathname : u.pathname.slice(lang.length + 1) || '/';
  const csp = ["default-src 'self'", `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`, "script-src-attr 'none'", "style-src 'self' 'unsafe-inline'", "font-src 'self'", "img-src 'self' data: blob:", `connect-src 'self'${dev ? ' ws:' : ''}`, "worker-src 'self'", "form-action 'self'", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'"].join('; ');
  h.set('x-lang', lang); h.set('x-path', path); h.set('x-nonce', nonce); h.set('content-security-policy', csp);
  u.pathname = path;
  const r = lang === MAIN ? NextResponse.next({ request: { headers: h } }) : NextResponse.rewrite(u, { request: { headers: h } });
  r.headers.set('content-security-policy', csp);
  return r;
}
export const config = { matcher: ['/((?!api/|_next/|.*\\.[a-z0-9]+$).*)'] };
