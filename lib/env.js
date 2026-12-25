export const need = k => {
  const v = process.env[k];
  if (!v) throw new Error(`Missing environment variable ${k}`);
  return v;
};
export const SITE = () => (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
/* the server features work only with these keys; pages open without them */
export const serverOn = () => ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'SESSION_SECRET'].every(k => process.env[k]);
