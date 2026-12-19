import { route, preflight, limit, readJson } from '@/lib/http';
import { normalizeCode, requestJoin } from '@/lib/rooms';

export const dynamic = 'force-dynamic';
export const OPTIONS = preflight;

// Guest asks to join. The host must accept before any signaling is allowed.
export const POST = route(async (req, { params }) => {
  await limit(req, 'join', 15, 60);
  const code = normalizeCode((await params).code);
  const { name } = await readJson(req);
  return requestJoin(code, name);
});
