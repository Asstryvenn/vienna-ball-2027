import { createClient } from '@supabase/supabase-js';
import { need } from './env.js';

const opt = { auth: { persistSession: false, autoRefreshToken: false } };
let adm;
/* service role key: server only, it never reaches the browser */
export const admin = () => (adm ??= createClient(need('SUPABASE_URL'), need('SUPABASE_SERVICE_ROLE_KEY'), opt));
/* a new client for every sign-in, so nobody else's session stays in memory */
export const anon = () => createClient(need('SUPABASE_URL'), need('SUPABASE_ANON_KEY'), opt);

export const ok = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};
export const profile = async id => ok(await admin().from('profiles').select('*').eq('id', id).maybeSingle());
export const byEmail = async email => ok(await admin().from('profiles').select('*').eq('email', email).maybeSingle());
export const patch = async (id, v) => ok(await admin().from('profiles').update({ ...v, updated_at: new Date().toISOString() }).eq('id', id));
