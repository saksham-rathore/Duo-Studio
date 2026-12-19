// Exposes a small, fixed API to the UI as window.duo. Nothing else from Node is reachable.
const { contextBridge, ipcRenderer, webUtils } = require("electron");
const invoke = (ch, ...a) => ipcRenderer.invoke(ch, ...a);
const on = (ch, cb) => {
  const h = (_e, p) => cb(p);
  ipcRenderer.on(ch, h);
  return () => ipcRenderer.removeListener(ch, h);
};

contextBridge.exposeInMainWorld("duo", {
  isElectron: true,
  version: () => invoke("app:version"),
  screens: {
    list: () => invoke("screen:list"),
    select: (id) => ipcRenderer.send("screen:select", id),
  },
  rec: {
    start: () => invoke("rec:start"),
    chunk: (buf) => ipcRenderer.send("rec:chunk", buf),
    stop: () => invoke("rec:stop"),
    exportMp4: (p) => invoke("rec:export", p),
    recoverable: () => invoke("rec:recoverable"),
    discard: (p) => invoke("rec:discard", p),
  },
  files: {
    openWrite: (meta) => invoke("file:open-write", meta),
    write: (id, buf) => ipcRenderer.send("file:write", id, buf),
    close: (id) => invoke("file:close", id),
    cancel: (id) => invoke("file:cancel", id),
    reveal: (p) => invoke("file:reveal", p),
    pathFor: (file) => webUtils.getPathForFile(file),
  },
  media: {
    thumbnail: (p) => invoke("media:thumbnail", p),
    compress: (p) => invoke("media:compress", p),
    compressForSend: (p) => invoke("media:compress-for-send", p),
    readCompressed: (id, offset) => invoke("media:read-compressed", id, offset),
    releaseCompressed: (id) => invoke("media:release-compressed", id),
    onProgress: (cb) => on("media:progress", cb),
  },
  settings: {
    get: () => invoke("settings:get"),
    set: (k, v) => invoke("settings:set", k, v),
  },
  history: {
    add: (row) => invoke("history:add", row),
    list: (limit) => invoke("history:list", limit),
    summary: (days) => invoke("history:summary", days),
    clear: () => invoke("history:clear"),
  },
  recordings: {
    list: () => invoke("recordings:list"),
    thumbnail: (id) => invoke("recordings:thumbnail", id),
    open: (id) => invoke("recordings:open", id),
    reveal: (id) => invoke("recordings:reveal", id),
    delete: (id) => invoke("recordings:delete", id),
  },
  onUpdate: (cb) => on("app:update-status", cb),
});
