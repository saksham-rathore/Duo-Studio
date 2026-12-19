import { route, preflight, readJson, roomToken } from '@/lib/http';
import { normalizeCode, leave } from '@/lib/rooms';

export const dynamic = 'force-dynamic';
export const OPTIONS = preflight;

// Host leaving deletes the room. Guest leaving frees the room for a new guest.
export const POST = route(async (req, { params }) => {
  const code = normalizeCode((await params).code);
  const { role } = await readJson(req);
  return leave(code, role, roomToken(req));
});
