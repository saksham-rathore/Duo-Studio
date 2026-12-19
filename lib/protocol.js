export const CHUNK_SIZE = 16 * 1024;
export const HIGH_WATER = 4 * 1024 * 1024;
export const LOW_WATER = 1024 * 1024;
export const BROWSER_FILE_LIMIT = 500 * 1024 * 1024;
export const DESKTOP_FILE_LIMIT = 2 * 1024 * 1024 * 1024;
const id = (x) => typeof x === "string" && /^[a-zA-Z0-9-]{1,50}$/.test(x);
export function validateMessage(x) {
  if (
    !x ||
    typeof x !== "object" ||
    Array.isArray(x) ||
    typeof x.type !== "string"
  )
    return null;
  if (x.type === "hello" && typeof x.name === "string" && x.name.length <= 24)
    return { type: "hello", name: x.name };
  if (
    x.type === "chat" &&
    id(x.id) &&
    typeof x.text === "string" &&
    x.text.length <= 4000
  )
    return { type: "chat", id: x.id, text: x.text };
  if (
    x.type === "file-offer" &&
    id(x.id) &&
    typeof x.name === "string" &&
    x.name.length <= 120 &&
    x.name.length > 0 &&
    Number.isSafeInteger(x.size) &&
    x.size >= 0 &&
    x.size <= DESKTOP_FILE_LIMIT &&
    typeof x.mime === "string" &&
    x.mime.length <= 100
  )
    return { type: x.type, id: x.id, name: x.name, size: x.size, mime: x.mime };
  if (
    ["file-accept", "file-reject", "file-done", "file-cancel"].includes(
      x.type,
    ) &&
    id(x.id)
  )
    return { type: x.type, id: x.id };
  if (x.type === "rec-state" && typeof x.active === "boolean")
    return { type: x.type, active: x.active };
  return null;
}
export function parseMessage(raw) {
  try {
    return validateMessage(JSON.parse(raw));
  } catch {
    return null;
  }
}
export function chunks(buffer, size = CHUNK_SIZE) {
  const out = [];
  for (let offset = 0; offset < buffer.byteLength; offset += size)
    out.push(buffer.slice(offset, offset + size));
  return out;
}
export function waitForBuffer(channel) {
  if (channel.bufferedAmount <= HIGH_WATER) return Promise.resolve();
  channel.bufferedAmountLowThreshold = LOW_WATER;
  return new Promise((resolve, reject) => {
    const done = () => {
      channel.removeEventListener("bufferedamountlow", done);
      channel.removeEventListener("close", fail);
      resolve();
    };
    const fail = () => {
      channel.removeEventListener("bufferedamountlow", done);
      channel.removeEventListener("close", fail);
      reject(new Error("Connection closed"));
    };
    channel.addEventListener("bufferedamountlow", done);
    channel.addEventListener("close", fail);
  });
}
