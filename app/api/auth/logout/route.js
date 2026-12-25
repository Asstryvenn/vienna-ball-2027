import { route, json } from '@/lib/http.js';
import { clear } from '@/lib/session.js';
export const POST = route(async () => { await clear(); return json({ ok: true }); });
