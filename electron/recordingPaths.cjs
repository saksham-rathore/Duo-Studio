const fs = require("fs");
function resolveTracked(items, id) {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id))
    throw new Error("Invalid recording id");
  const item = items.find((x) => x.id === id);
  if (!item || !fs.existsSync(item.path) || !fs.statSync(item.path).isFile())
    throw new Error("Recording not found");
  return item;
}
module.exports = { resolveTracked };
