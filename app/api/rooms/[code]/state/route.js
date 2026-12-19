import { route, preflight, roomToken } from '@/lib/http';
import { normalizeCode, getState } from '@/lib/rooms';

export const dynamic = 'force-dynamic';
export const OPTIONS = preflight;

// GET ?role=host|guest  + header X-Room-Token
export const GET = route(async (req, { params }) => {
  const code = normalizeCode((await params).code);
  const role = new URL(req.url).searchParams.get('role');
  return getState(code, role, roomToken(req));
});
