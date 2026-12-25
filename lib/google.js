/* Google sign-in: Authorization Code + PKCE. The secret and the code exchange stay on the server */
import { createHash, randomBytes } from 'node:crypto';
import { need, SITE } from './env.js';

const AUTH = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN = () => process.env.GOOGLE_TOKEN_URL || 'https://oauth2.googleapis.com/token';
const rnd = () => randomBytes(32).toString('base64url');
export const googleOn = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const callback = () => SITE() + '/api/auth/google/callback';

export const begin = () => {
  const o = { state: rnd(), nonce: rnd(), verifier: rnd(), k: 'g' }, u = new URL(AUTH);
  u.search = new URLSearchParams({
    client_id: need('GOOGLE_CLIENT_ID'), redirect_uri: callback(), response_type: 'code', scope: 'openid email profile',
    state: o.state, nonce: o.nonce, code_challenge: createHash('sha256').update(o.verifier).digest('base64url'), code_challenge_method: 'S256', prompt: 'select_account',
  });
  return { o, url: u.href };
};

/* The id_token comes straight from Google over https in reply to our secret, so the channel already vouches for the signature.
   We check that it was issued to us, for this very sign-in, is fresh and the email is confirmed */
export const finish = async (code, o) => {
  const r = await fetch(TOKEN(), { method: 'POST', signal: AbortSignal.timeout(10_000), body: new URLSearchParams({ code, client_id: need('GOOGLE_CLIENT_ID'), client_secret: need('GOOGLE_CLIENT_SECRET'), redirect_uri: callback(), grant_type: 'authorization_code', code_verifier: o.verifier }) });
  if (!r.ok) throw new Error('Google did not exchange the code: ' + r.status);
  const c = JSON.parse(Buffer.from(String((await r.json()).id_token).split('.')[1] || '', 'base64url'));
  const good = ['https://accounts.google.com', 'accounts.google.com'].includes(c.iss) && c.aud === need('GOOGLE_CLIENT_ID') && c.nonce === o.nonce && c.exp > Date.now() / 1000 && c.email_verified === true && c.email;
  if (!good) throw new Error('Google returned an unsuitable token');
  return { email: String(c.email).toLowerCase(), name: String(c.given_name || c.name || '').trim().slice(0, 40) };
};
