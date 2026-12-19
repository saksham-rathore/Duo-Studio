// All ffmpeg work happens here, in the main process.
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ffmpegPath = require("ffmpeg-static").replace(
  "app.asar",
  "app.asar.unpacked",
);
const recDir = path.join(os.tmpdir(), "duo-studio-rec");
fs.mkdirSync(recDir, { recursive: true });

const isImage = (f) => /\.(png|jpe?g|gif|webp|bmp)$/i.test(f);
const isRecordingPath = (p) => path.resolve(p).startsWith(recDir + path.sep);

// Runs ffmpeg and reports how many seconds of media were processed.
function run(args, onSeconds) {
  return new Promise((resolve, reject) => {
    const p = spawn(
      ffmpegPath,
      ["-hide_banner", "-y", "-progress", "pipe:1", "-nostats", ...args],
      { windowsHide: true },
    );
    let err = "";
    p.stdout.on("data", (d) => {
      const m = [...String(d).matchAll(/out_time_(?:us|ms)=(\d+)/g)].pop();
      if (m && onSeconds) onSeconds(Number(m[1]) / 1e6);
    });
    p.stderr.on("data", (d) => {
      err = (err + d).slice(-2000);
    });
    p.on("error", reject);
    p.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(new Error("ffmpeg failed: " + err.slice(-500))),
    );
  });
}

// ---- crash-safe recording: MediaRecorder chunks -> ffmpeg stdin -> MKV on disk
let rec = null;

function startRecording() {
  if (rec) throw new Error("Already recording");
  const out = path.join(recDir, `rec-${Date.now()}.mkv`);
  const p = spawn(
    ffmpegPath,
    ["-hide_banner", "-y", "-f", "webm", "-i", "pipe:0", "-c", "copy", out],
    {
      windowsHide: true,
      stdio: ["pipe", "ignore", "pipe"],
    },
  );
  let err = "";
  p.stderr.on("data", (d) => {
    err = (err + d).slice(-1000);
  });
  p.stdin.on("error", () => {});
  const done = new Promise((res) => p.on("close", res));
  rec = { p, out, done, err: () => err };
  return out;
}

function writeChunk(buf) {
  if (rec && rec.p.stdin.writable) rec.p.stdin.write(buf);
}

async function stopRecording() {
  if (!rec) throw new Error("Not recording");
  const r = rec;
  rec = null;
  r.p.stdin.end();
  const code = await r.done;
  if (code !== 0 && !fs.existsSync(r.out))
    throw new Error("Recording failed: " + r.err());
  return r.out;
}

async function exportMp4(input, output, onSeconds) {
  if (!isRecordingPath(input)) throw new Error("Not a recording file");
  await run(
    [
      "-i",
      input,
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "23",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
      output,
    ],
    onSeconds,
  );
  fs.unlink(input, () => {});
  return output;
}

function listRecoverable() {
  if (rec) return [];
  return fs
    .readdirSync(recDir)
    .filter((f) => f.endsWith(".mkv"))
    .map((f) => {
      const p = path.join(recDir, f);
      const s = fs.statSync(p);
      return { path: p, size: s.size, mtime: s.mtimeMs };
    })
    .filter((f) => f.size > 0);
}

function discardRecording(p) {
  if (isRecordingPath(p)) fs.unlink(p, () => {});
}

// ---- media tools used by the chat
async function thumbnail(file) {
  const out = path.join(os.tmpdir(), `duo-thumb-${Date.now()}.jpg`);
  const args = isImage(file) ? ["-i", file] : ["-ss", "0.5", "-i", file];
  await run([...args, "-frames:v", "1", "-vf", "scale=320:-2", out]);
  const data = fs.readFileSync(out).toString("base64");
  fs.unlink(out, () => {});
  return `data:image/jpeg;base64,${data}`;
}

async function compress(file, onSeconds) {
  const out = path.join(os.tmpdir(), `duo-compressed-${Date.now()}.mp4`);
  await run(
    [
      "-i",
      file,
      "-vf",
      "scale=min(1280\\,iw):-2",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "28",
      "-c:a",
      "aac",
      "-b:a",
      "96k",
      "-movflags",
      "+faststart",
      out,
    ],
    onSeconds,
  );
  return out;
}

module.exports = {
  startRecording,
  writeChunk,
  stopRecording,
  exportMp4,
  listRecoverable,
  discardRecording,
  thumbnail,
  compress,
  isRecordingPath,
};
