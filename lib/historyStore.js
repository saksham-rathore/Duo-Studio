import { get, set } from "idb-keyval";
const key = "duo-sessions";
const localDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function summarize(rows, days, now = new Date()) {
  const dates = Array.from({ length: days }, (_, i) => {
    const d = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - (days - 1 - i),
    );
    return localDate(d);
  });
  const map = new Map(dates.map((d) => [d, 0]));
  let totalSeconds = 0,
    sessions = 0,
    filesShared = 0,
    recordedBytes = 0;
  for (const row of rows) {
    const day = localDate(new Date(row.startedAt));
    if (!map.has(day)) continue;
    const seconds = Math.max(0, row.durationSec || 0);
    map.set(day, map.get(day) + seconds);
    totalSeconds += seconds;
    sessions++;
    filesShared += (row.filesSent || 0) + (row.filesReceived || 0);
    recordedBytes += row.recordedBytes || 0;
  }
  return {
    totalSeconds,
    sessions,
    filesShared,
    recordedBytes,
    perDay: [...map].map(([date, s]) => ({ date, hours: s / 3600 })),
  };
}
export const historyStore = {
  async add(row) {
    if (typeof window !== "undefined" && window.duo?.history)
      return window.duo.history.add(row);
    const rows = (await get(key)) || [];
    await set(
      key,
      [{ ...row, id: crypto.randomUUID() }, ...rows].slice(0, 2000),
    );
  },
  async list(limit = 50) {
    if (typeof window !== "undefined" && window.duo?.history)
      return window.duo.history.list(limit);
    return ((await get(key)) || []).slice(0, limit);
  },
  async summary(days) {
    if (typeof window !== "undefined" && window.duo?.history)
      return window.duo.history.summary(days);
    return summarize((await get(key)) || [], days);
  },
  async clear() {
    if (typeof window !== "undefined" && window.duo?.history)
      return window.duo.history.clear();
    await set(key, []);
  },
};
