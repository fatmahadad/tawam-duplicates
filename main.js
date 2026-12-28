'use strict';

const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const crypto = require('crypto');

const MAX_FILES = 40000;
const PART = 8 * 1024 * 1024;
const FULL_LIMIT = 100 * 1024 * 1024;

async function walk(dir, out, depth) {
  if (out.length >= MAX_FILES || depth > 12) return out;
  let names;
  try {
    names = await fsp.readdir(dir, { withFileTypes: true });
  } catch (err) {
    return out;
  }
  for (const entry of names) {
    if (out.length >= MAX_FILES) break;
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') continue;
      await walk(full, out, depth + 1);
    } else if (entry.isFile()) {
      try {
        const stat = await fsp.stat(full);
        out.push({ path: full, size: stat.size });
      } catch (err) { /* a file we cannot read is not a candidate */ }
    }
  }
  return out;
}

function hashFile(file) {
  return new Promise((resolve, reject) => {
    const stat = fs.statSync(file);
    const hash = crypto.createHash('sha256');
    if (stat.size <= FULL_LIMIT) {
      const stream = fs.createReadStream(file);
      stream.on('data', (chunk) => hash.update(chunk));
      stream.on('error', reject);
      stream.on('end', () => resolve(hash.digest('hex')));
      return;
    }
    // Huge files: first and last 8 MB plus the exact size, which is what the window says.
    const head = Buffer.alloc(PART);
    const tail = Buffer.alloc(PART);
    const fd = fs.openSync(file, 'r');
    try {
      fs.readSync(fd, head, 0, PART, 0);
      fs.readSync(fd, tail, 0, PART, Math.max(0, stat.size - PART));
    } finally {
      fs.closeSync(fd);
    }
    const sizeBuffer = Buffer.alloc(8);
    sizeBuffer.writeDoubleBE(stat.size, 0);
    hash.update(head).update(tail).update(sizeBuffer);
    resolve(hash.digest('hex'));
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 820,
    backgroundColor: '#0b1220',
    webPreferences: {
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'index.html'));

  if (process.env.SHOT) {
    win.webContents.once('did-finish-load', async () => {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      const image = await win.webContents.capturePage();
      fs.writeFileSync(process.env.SHOT, image.toPNG());
      app.quit();
    });
  }
}

ipcMain.handle('pick-folder', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  if (result.canceled || !result.filePaths.length) return null;
  return result.filePaths[0];
});

ipcMain.handle('scan', async (event, dir) => {
  if (!dir || typeof dir !== 'string') return [];
  return walk(dir, [], 0);
});

ipcMain.handle('hash', async (event, file) => hashFile(file));

ipcMain.handle('remove', async (event, paths) => {
  let deleted = 0;
  let failed = 0;
  for (const file of paths || []) {
    try {
      await fsp.unlink(file);
      deleted += 1;
    } catch (err) {
      failed += 1;
    }
  }
  return { deleted, failed };
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
