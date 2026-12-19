const localDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function summarize(rows, days, now = new Date()) {
  if (![7, 30, 90].includes(days)) throw new Error("Invalid range");
  const dates = [];
  for (let i = days - 1; i >= 0; i--)
    dates.push(
      localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)),
    );
  const map = new Map(dates.map((d) => [d, 0]));
  let totalSeconds = 0,
    sessions = 0,
    filesShared = 0,
    recordedBytes = 0;
  for (const row of rows) {
    const date = localDate(new Date(row.startedAt));
    if (!map.has(date)) continue;
    const seconds = Math.max(0, Number(row.durationSec) || 0);
    map.set(date, map.get(date) + seconds);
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
    perDay: [...map].map(([date, seconds]) => ({
      date,
      hours: seconds / 3600,
    })),
  };
}
module.exports = { localDate, summarize };
