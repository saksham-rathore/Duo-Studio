import { route, preflight, limit } from "@/lib/http";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

// Returns STUN servers, plus TURN credentials if you configured Metered.
// Keeping this on the server keeps your TURN API key out of the browser.
export const GET = route(async (req) => {
  await limit(req, "ice", 30, 60);
  const iceServers = [
    {
      urls: [
        "stun:stun.l.google.com:19302",
        "stun:global.stun.twilio.com:3478",
      ],
    },
  ];

  const app = process.env.METERED_APP_NAME;
  const key = process.env.METERED_API_KEY;
  if (app && key) {
    try {
      const r = await fetch(
        `https://${app}.metered.live/api/v1/turn/credentials?apiKey=${key}`,
        { cache: "no-store" },
      );
      if (r.ok) {
        const turn = await r.json();
        if (Array.isArray(turn)) iceServers.push(...turn);
      }
    } catch {
      /* fall back to STUN only */
    }
  }
  return { iceServers, turn: iceServers.length > 1 };
});
