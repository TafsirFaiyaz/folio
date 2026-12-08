import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isDev = !app.isPackaged;
const devServerUrl = process.env.ELECTRON_START_URL || 'http://localhost:5173';

let mainWindow = null;
let serverHandle = null;

function resolveAppPath(...segments) {
  const base = app.isPackaged ? app.getAppPath() : path.resolve(__dirname, '..');
  return path.join(base, ...segments);
}

function resolveIconPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'icon.png');
  }
  return path.resolve(__dirname, '..', 'build', 'icon.png');
}

async function ensureLocalServer() {
  if (serverHandle) return serverHandle;

  const dataDir = path.join(app.getPath('userData'), 'data');
  await fs.mkdir(dataDir, { recursive: true });
  process.env.FOLIO_DATA_DIR = dataDir;
  process.env.FOLIO_DESKTOP = '1';

  const serverEntry = resolveAppPath('server', 'index.js');
  const { startServer } = await import(pathToFileURL(serverEntry).href);
  // Use port 0 in packaged mode so the OS guarantees an available localhost port.
  const requestedPort = isDev ? Number(process.env.PORT) || 3000 : 0;
  serverHandle = await startServer({ port: requestedPort, host: '127.0.0.1' });
  return serverHandle;
}

function createWindow(targetUrl) {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#0c0d11',
    title: 'Folio — Local-First Document Studio',
    icon: resolveIconPath(),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  void mainWindow.loadURL(targetUrl);
}

ipcMain.handle('folio:version', () => app.getVersion());
ipcMain.handle('folio:openDataDir', async () => {
  const dir = path.join(app.getPath('userData'), 'data');
  await fs.mkdir(dir, { recursive: true });
  await shell.openPath(dir);
  return dir;
});

const singleInstanceLock = app.requestSingleInstanceLock();
if (!singleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      const handle = await ensureLocalServer();
      const targetUrl = isDev ? devServerUrl : `http://127.0.0.1:${handle.port}`;
      createWindow(targetUrl);
    } catch (error) {
      dialog.showErrorBox(
        'Folio failed to start',
        `Could not initialize the local document server.\n\n${String(error?.stack || error)}`
      );
      app.quit();
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0 && serverHandle) {
        const targetUrl = isDev ? devServerUrl : `http://127.0.0.1:${serverHandle.port}`;
        createWindow(targetUrl);
      }
    });
  });

  app.on('before-quit', async () => {
    if (serverHandle) {
      const handle = serverHandle;
      serverHandle = null;
      await handle.close();
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
