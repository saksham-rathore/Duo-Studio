const Store = require("electron-store");
const { app, shell } = require("electron");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ffmpeg = require("./ffmpeg");
const { resolveTracked } = require("./recordingPaths.cjs");
const db = new Store({ name: "recordings", defaults: { items: [] } });
function register(file, durationSec) {
  if (
    typeof file !== "string" ||
    !path.isAbsolute(file) ||
    path.extname(file).toLowerCase() !== ".mp4" ||
    !fs.existsSync(file)
  )
    throw new Error("Invalid export");
  const item = {
    id: crypto.randomUUID(),
    path: file,
    createdAt: Date.now(),
    durationSec: Math.max(0, Math.floor(durationSec || 0)),
    size: fs.statSync(file).size,
  };
  db.set("items", [item, ...db.get("items")]);
  return { id: item.id };
}
function list() {
  const items = db.get("items").filter((x) => fs.existsSync(x.path));
  db.set("items", items);
  return items.map(({ path: _path, ...rest }) => rest);
}
function tracked(id) {
  return resolveTracked(db.get("items"), id);
}
async function thumbnail(id) {
  const item = tracked(id),
    dir = path.join(app.getPath("userData"), "thumbs"),
    file = path.join(dir, item.id + ".txt");
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(file))
    fs.writeFileSync(file, await ffmpeg.thumbnail(item.path));
  return fs.readFileSync(file, "utf8");
}
const open = (id) => shell.openPath(tracked(id).path);
const reveal = (id) => shell.showItemInFolder(tracked(id).path);
async function remove(id) {
  const item = tracked(id);
  await shell.trashItem(item.path);
  db.set(
    "items",
    db.get("items").filter((x) => x.id !== id),
  );
}
module.exports = {
  register,
  list,
  thumbnail,
  open,
  reveal,
  remove,
  resolveTracked,
};
