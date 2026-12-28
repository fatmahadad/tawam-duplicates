'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tawam', {
  pickFolder: () => ipcRenderer.invoke('pick-folder'),
  scan: (dir) => ipcRenderer.invoke('scan', dir),
  hash: (file) => ipcRenderer.invoke('hash', file),
  remove: (paths) => ipcRenderer.invoke('remove', paths)
});
