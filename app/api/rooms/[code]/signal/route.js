import { route, preflight, readJson, roomToken } from '@/lib/http';
import { normalizeCode, postSignal, getSignals } from '@/lib/rooms';

export const dynamic = 'force-dynamic';
export const OPTIONS = preflight;

// POST { role, type: 'offer'|'answer'|'ice'|'bye', payload }
export const POST = route(async (req, { params }) => {
  const code = normalizeCode((await params).code);
  const { role, type, payload } = await readJson(req, 40000);
  return postSignal(code, role, roomToken(req), type, payload);
});

// GET ?role=host|guest&since=<cursor>  -> { messages, cursor }
export const GET = route(async (req, { params }) => {
  const code = normalizeCode((await params).code);
  const sp = new URL(req.url).searchParams;
  return getSignals(code, sp.get('role'), roomToken(req), sp.get('since'));
});
