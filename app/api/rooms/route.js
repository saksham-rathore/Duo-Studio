import { route, preflight, limit } from "@/lib/http";
import { createRoom, TTL } from "@/lib/rooms";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

// Host creates a room. Returns the shareable code and the host's secret token.
export const POST = route(async (req) => {
  await limit(req, "create", 10, 60);
  const { code, hostToken } = await createRoom();
  return { code, hostToken, ttlSeconds: TTL };
});
