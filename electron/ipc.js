// The only doors between the UI (renderer) and your computer.
const { ipcMain, dialog, desktopCapturer, shell, app } = require('electron');
const fs = require('fs');
const ffmpeg = require('./ffmpeg');
const files = require('./files');

module.exports = function registerIpc({ getWindow, settings, allowedSettings, setSelectedSource }) {
  const send = (ch, payload) => getWindow()?.webContents.send(ch, payload);
  const assertFile = (p) => {
    if (typeof p !== 'string' || !fs.existsSync(p) || !fs.statSync(p).isFile()) throw new Error('File not found');
    return p;
  };

  ipcMain.handle('app:version', () => app.getVersion());

  // screen picker
  ipcMain.handle('screen:list', async () => {
    const list = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 320, height: 180 } });
    return list.map((s) => ({ id: s.id, name: s.name, thumb: s.thumbnail.toDataURL() }));
  });
  ipcMain.on('screen:select', (_e, id) => setSelectedSource(String(id)));

  // recording
  ipcMain.handle('rec:start', () => ffmpeg.startRecording());
  ipcMain.on('rec:chunk', (_e, buf) => ffmpeg.writeChunk(Buffer.from(buf)));
  ipcMain.handle('rec:stop', () => ffmpeg.stopRecording());
  ipcMain.handle('rec:export', async (_e, mkvPath) => {
    if (!ffmpeg.isRecordingPath(mkvPath)) throw new Error('Not a recording file');
    const r = await dialog.showSaveDialog(getWindow(), {
      defaultPath: 'duo-recording.mp4',
      filters: [{ name: 'MP4 video', extensions: ['mp4'] }],
    });
    if (r.canceled || !r.filePath) return null;
    await ffmpeg.exportMp4(mkvPath, r.filePath, (seconds) => send('media:progress', { job: 'export', seconds }));
    return r.filePath;
  });
  ipcMain.handle('rec:recoverable', () => ffmpeg.listRecoverable());
  ipcMain.handle('rec:discard', (_e, p) => ffmpeg.discardRecording(p));

  // incoming files
  ipcMain.handle('file:open-write', (_e, meta) => files.openWrite(meta));
  ipcMain.on('file:write', (_e, id, buf) => files.write(id, Buffer.from(buf)));
  ipcMain.handle('file:close', (_e, id) => files.close(id));
  ipcMain.handle('file:cancel', (_e, id) => files.cancel(id));
  ipcMain.handle('file:reveal', (_e, p) => { if (files.isDownloadPath(p)) shell.showItemInFolder(p); });

  // media tools
  ipcMain.handle('media:thumbnail', (_e, p) => ffmpeg.thumbnail(assertFile(p)));
  ipcMain.handle('media:compress', (_e, p) =>
    ffmpeg.compress(assertFile(p), (seconds) => send('media:progress', { job: 'compress', seconds })));

  // settings
  ipcMain.handle('settings:get', () => settings.store);
  ipcMain.handle('settings:set', (_e, key, value) => {
    if (!allowedSettings.has(key) || typeof value !== 'string') throw new Error('Bad setting');
    settings.set(key, value.slice(0, 200));
    return settings.store;
  });
};
