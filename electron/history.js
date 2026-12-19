const Store = require("electron-store");
const crypto = require("crypto");
const { summarize, localDate } = require("./historySummary.cjs");
const db = new Store({ name: "history", defaults: { sessions: [] } });
function addSession(input) {
  if (
    !input ||
    typeof input !== "object" ||
    !Number.isFinite(input.startedAt) ||
    !Number.isFinite(input.endedAt) ||
    !["host", "guest"].includes(input.role)
  )
    throw new Error("Invalid session");
  const row = {
    id: crypto.randomUUID(),
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    durationSec: Math.max(0, Math.floor(input.durationSec || 0)),
    peerName: String(input.peerName || "").slice(0, 24),
    role: input.role,
    filesSent: Math.max(0, Math.floor(input.filesSent || 0)),
    filesReceived: Math.max(0, Math.floor(input.filesReceived || 0)),
    recorded: !!input.recorded,
    recordedBytes: Math.max(0, Math.floor(input.recordedBytes || 0)),
  };
  db.set("sessions", [row, ...db.get("sessions")].slice(0, 2000));
  return row;
}
const listSessions = (limit = 50) =>
  db.get("sessions").slice(0, Math.min(200, Math.max(1, Number(limit) || 50)));
const clear = () => db.set("sessions", []);
const summary = (days) => summarize(db.get("sessions"), days);
module.exports = {
  addSession,
  listSessions,
  clear,
  summary,
  summarize,
  localDate,
};
