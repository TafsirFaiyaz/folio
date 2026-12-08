const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('folioDesktop', {
  isDesktop: true,
  platform: process.platform,
  getVersion: () => ipcRenderer.invoke('folio:version'),
  openDataDir: () => ipcRenderer.invoke('folio:openDataDir'),
});
