// Receives files from the other person and writes them to Downloads/DuoStudio.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { app } = require("electron");

const MAX_BYTES = 2 * 1024 ** 3; // 2 GB
const RISKY = new Set([
  ".exe",
  ".bat",
  ".cmd",
  ".msi",
  ".ps1",
  ".vbs",
  ".js",
  ".jar",
  ".scr",
  ".com",
  ".lnk",
  ".hta",
  ".reg",
]);
const transfers = new Map();
const dir = () => path.join(app.getPath("downloads"), "DuoStudio");

function safeName(name) {
  let n = path
    .basename(String(name || "file"))
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 120);
  if (!n) n = "file";
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(n)) n = "_" + n;
  return n;
}

function uniquePath(name) {
  fs.mkdirSync(dir(), { recursive: true });
  const ext = path.extname(name),
    base = path.basename(name, ext);
  let p = path.join(dir(), name),
    i = 1;
  while (fs.existsSync(p)) p = path.join(dir(), `${base} (${i++})${ext}`);
  return p;
}

function openWrite({ name, size }) {
  size = Number(size);
  if (!Number.isFinite(size) || size < 0 || size > MAX_BYTES)
    throw new Error("File too large (max 2 GB).");
  const file = uniquePath(safeName(name));
  const id = crypto.randomUUID();
  transfers.set(id, {
    file,
    stream: fs.createWriteStream(file),
    written: 0,
    size,
  });
  return {
    id,
    name: path.basename(file),
    risky: RISKY.has(path.extname(file).toLowerCase()),
  };
}

function write(id, buf) {
  const t = transfers.get(id);
  if (!t) return;
  t.written += buf.length;
  if (t.written > t.size) return cancel(id); // sender is lying about the size
  t.stream.write(buf);
}

async function close(id) {
  const t = transfers.get(id);
  if (!t) throw new Error("Transfer was cancelled");
  transfers.delete(id);
  await new Promise((res) => t.stream.end(res));
  if (t.written !== t.size) {
    fs.unlink(t.file, () => {});
    throw new Error("Incomplete file");
  }
  return { path: t.file };
}

function cancel(id) {
  const t = transfers.get(id);
  if (!t) return;
  transfers.delete(id);
  t.stream.destroy();
  fs.unlink(t.file, () => {});
}

const isDownloadPath = (p) => path.resolve(p).startsWith(dir() + path.sep);

module.exports = { openWrite, write, close, cancel, isDownloadPath };
