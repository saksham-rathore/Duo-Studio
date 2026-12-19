const {
  app,
  BrowserWindow,
  session,
  desktopCapturer,
  shell,
} = require("electron");
const path = require("path");
const Store = require("electron-store");
const { autoUpdater } = require("electron-updater");
const { startStaticServer } = require("./staticServer");
const registerIpc = require("./ipc");

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

const isDev = !app.isPackaged;
const settings = new Store({
  defaults: { displayName: "", cameraId: "", micId: "" },
});
const allowedSettings = new Set(["displayName", "cameraId", "micId"]);

let win = null;
let baseUrl = "";
let selectedSourceId = null;

async function createWindow() {
  baseUrl = isDev
    ? "http://localhost:3000"
    : await startStaticServer(path.join(__dirname, "..", "out"));

  win = new BrowserWindow({
    width: 1200,
    height: 780,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: "#14171d",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (!url.startsWith(baseUrl)) e.preventDefault();
  });
  win.on("closed", () => {
    win = null;
  });
  win.loadURL(baseUrl + "/dashboard/");
}

app.whenReady().then(async () => {
  // Only our own pages may use camera, mic and screen capture.
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) =>
    cb(
      ["media", "display-capture"].includes(permission) &&
        wc.getURL().startsWith(baseUrl),
    ),
  );

  // getDisplayMedia() uses the source the user picked in our own picker UI.
  session.defaultSession.setDisplayMediaRequestHandler(
    async (_req, callback) => {
      const sources = await desktopCapturer.getSources({
        types: ["screen", "window"],
      });
      const src = sources.find((s) => s.id === selectedSourceId) || sources[0];
      selectedSourceId = null;
      if (!src) return callback({});
      callback({ video: src, audio: "loopback" }); // 'loopback' = system audio on Windows
    },
  );

  registerIpc({
    getWindow: () => win,
    settings,
    allowedSettings,
    setSelectedSource: (id) => {
      selectedSourceId = id;
    },
  });

  await createWindow();

  if (!isDev) {
    const status = (s) => win?.webContents.send("app:update-status", s);
    autoUpdater.on("update-available", () => status("available"));
    autoUpdater.on("update-downloaded", () => status("downloaded"));
    autoUpdater.on("error", () => status("error"));
    autoUpdater.checkForUpdatesAndNotify().catch(() => {});
  }
});

app.on("second-instance", () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
