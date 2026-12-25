import { json } from '@/lib/http.js';
import { admin, ok } from '@/lib/db.js';
import { guard } from '@/lib/admin.js';
export const GET = guard(async () => json(ok(await admin().rpc('admin_stats'))));
