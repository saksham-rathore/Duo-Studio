import crypto from "node:crypto";
import { store } from "./store";
import { HttpError } from "./http";

export const TTL = Number(process.env.ROOM_TTL_SECONDS || 7200);
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alikes (0/o, 1/l/i)
const MAX_MESSAGES = 400;
const SIGNAL_TYPES = ["offer", "answer", "ice", "bye"];

const roomKey = (c) => `room:${c}`;
const boxKey = (c, role) => `box:${c}:${role}`;
const newToken = () => crypto.randomBytes(24).toString("hex");

function same(a, b) {
  const x = Buffer.from(String(a)),
    y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function normalizeCode(code) {
  const c = String(code || "")
    .toLowerCase()
    .trim();
  if (!/^[a-z2-9]{6}$/.test(c)) throw new HttpError(400, "Invalid room code");
  return c;
}

export function assertRole(role) {
  if (role !== "host" && role !== "guest")
    throw new HttpError(400, "Invalid role");
  return role;
}

const cleanName = (n) =>
  String(n || "")
    .replace(/[^\p{L}\p{N} _.-]/gu, "")
    .trim()
    .slice(0, 24) || "Guest";

async function loadRoom(code) {
  const room = await store.get(roomKey(code));
  if (!room) throw new HttpError(404, "Room not found");
  return room;
}
const save = (room) => store.set(roomKey(room.code), room, TTL);

function authorize(room, role, tok) {
  if (role === "host" && same(room.hostToken, tok)) return;
  if (role === "guest" && room.guestToken && same(room.guestToken, tok)) return;
  throw new HttpError(403, "Not allowed");
}

// ---- lifecycle: waiting -> pending -> active (or back to waiting if rejected)

export async function createRoom() {
  const hostToken = newToken();
  for (let i = 0; i < 5; i++) {
    const code = Array.from(
      { length: 6 },
      () => ALPHABET[crypto.randomInt(ALPHABET.length)],
    ).join("");
    const room = {
      code,
      state: "waiting",
      hostToken,
      guestToken: null,
      guestName: null,
      rejected: null,
      createdAt: Date.now(),
    };
    if (await store.setnx(roomKey(code), room, TTL)) return { code, hostToken };
  }
  throw new HttpError(503, "Could not create a room, try again.");
}

export async function requestJoin(code, name) {
  const room = await loadRoom(code);
  if (room.state !== "waiting") throw new HttpError(409, "Room is busy");
  room.state = "pending";
  room.guestToken = newToken();
  room.guestName = cleanName(name);
  await save(room);
  return { guestToken: room.guestToken, state: "pending" };
}

export async function getState(code, role, tok) {
  assertRole(role);
  const room = await loadRoom(code);
  if (role === "guest" && room.rejected && same(room.rejected, tok))
    return { state: "rejected" };
  authorize(room, role, tok);
  return role === "host"
    ? { state: room.state, guestName: room.guestName }
    : { state: room.state };
}

export async function decide(code, tok, accept) {
  const room = await loadRoom(code);
  authorize(room, "host", tok);
  if (room.state !== "pending") throw new HttpError(409, "No guest is waiting");
  if (accept) {
    room.state = "active";
  } else {
    room.rejected = room.guestToken;
    room.state = "waiting";
    room.guestToken = null;
    room.guestName = null;
  }
  await save(room);
  return { state: room.state };
}

// ---- signaling mailboxes (offer / answer / ICE candidates)

export async function postSignal(code, role, tok, type, payload) {
  assertRole(role);
  const room = await loadRoom(code);
  authorize(room, role, tok);
  if (room.state !== "active") throw new HttpError(409, "Call is not active");
  if (!SIGNAL_TYPES.includes(type))
    throw new HttpError(400, "Invalid signal type");
  if (JSON.stringify(payload ?? null).length > 20000)
    throw new HttpError(413, "Signal too large");
  const to = role === "host" ? "guest" : "host";
  const n = await store.push(
    boxKey(code, to),
    { type, payload, ts: Date.now() },
    TTL,
  );
  if (n > MAX_MESSAGES) throw new HttpError(429, "Too many signals");
  return { ok: true };
}

// Reads are idempotent: the client passes `since` (a cursor) and gets the next one back.
export async function getSignals(code, role, tok, since) {
  assertRole(role);
  const room = await loadRoom(code);
  authorize(room, role, tok);
  const from = Math.max(0, parseInt(since, 10) || 0);
  const messages = await store.range(boxKey(code, role), from);
  return { messages, cursor: from + messages.length };
}

export async function leave(code, role, tok) {
  assertRole(role);
  const room = await loadRoom(code);
  authorize(room, role, tok);
  if (role === "host") {
    await store.del(roomKey(code));
  } else {
    room.state = "waiting";
    room.guestToken = null;
    room.guestName = null;
    await save(room);
  }
  await Promise.all([
    store.del(boxKey(code, "host")),
    store.del(boxKey(code, "guest")),
  ]);
  return { ok: true };
}
