import { NextResponse } from "next/server";
import { store } from "./store";

// Auth is a secret token in a header (no cookies), so '*' is safe and is needed
// because the Electron app loads from a local http://127.0.0.1:<port> origin.
const origins = (process.env.ALLOWED_ORIGINS || "*")
  .split(",")
  .map((s) => s.trim());

function corsHeaders(req) {
  const origin = req.headers.get("origin") || "";
  const allow = origins.includes("*")
    ? "*"
    : origins.includes(origin)
      ? origin
      : origins[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Room-Token",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
    "Cache-Control": "no-store",
  };
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const preflight = (req) =>
  new NextResponse(null, { status: 204, headers: corsHeaders(req) });

export const clientIp = (req) =>
  (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";

export async function limit(req, bucket, max, windowSec) {
  const n = await store.incr(`rl:${bucket}:${clientIp(req)}`, windowSec);
  if (n > max) throw new HttpError(429, "Too many requests, slow down.");
}

export async function readJson(req, maxBytes = 32768) {
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, "Payload too large");
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new HttpError(400, "Invalid JSON");
  }
}

export const roomToken = (req) => req.headers.get("x-room-token") || "";

// Wraps a handler: JSON in/out, CORS, and consistent error responses.
export function route(handler) {
  return async (req, ctx) => {
    try {
      const data = await handler(req, ctx);
      return NextResponse.json(data, { headers: corsHeaders(req) });
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      if (status === 500) console.error(e);
      return NextResponse.json(
        { error: status === 500 ? "Server error" : e.message },
        { status, headers: corsHeaders(req) },
      );
    }
  };
}
