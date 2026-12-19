import { route, preflight, readJson, roomToken } from '@/lib/http';
import { normalizeCode, decide } from '@/lib/rooms';

export const dynamic = 'force-dynamic';
export const OPTIONS = preflight;

// Host accepts or rejects the waiting guest. Body: { accept: true|false }
export const POST = route(async (req, { params }) => {
  const code = normalizeCode((await params).code);
  const { accept } = await readJson(req);
  return decide(code, roomToken(req), accept === true);
});
