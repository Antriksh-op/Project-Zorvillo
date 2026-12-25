import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { execSync } from 'child_process';
import { DatabaseManager } from './database';
import { QueueManager } from './queueManager';
import { MediaService } from './mediaService';
import { BinaryManager } from './binaryManager';
import { AppSettings, SystemDiagnostics } from '../shared/types';

let mainWindow: BrowserWindow | null = null;
let db: DatabaseManager;
let queue: QueueManager;

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 900,
    minHeight: 600,
    frame: false, // Custom modern AntVerse header
    titleBarStyle: 'hidden',
    backgroundColor: '#0f172a',
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    icon: path.join(__dirname, '../../public/icon.png')
  });

  // Load renderer
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    const candidatePaths = [
      path.join(__dirname, '../../dist-renderer/index.html'),
      path.join(__dirname, '../dist-renderer/index.html'),
      path.join(__dirname, '../renderer/index.html'),
      path.join(app.getAppPath(), 'dist-renderer/index.html')
    ];
    const resolvedPath = candidatePaths.find(p => fs.existsSync(p)) || candidatePaths[0];
    mainWindow.loadFile(resolvedPath);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Listen to queue changes and push to renderer
  queue.setUpdateCallback((jobs) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('queue:update', jobs);
    }
  });
}

async function initApp() {
  const userData = app.getPath('userData');
  db = new DatabaseManager(userData);
  await db.initialize();
  queue = new QueueManager(db);

  setupIpc();
  await createWindow();
}

function setupIpc() {
  // Window controls
  ipcMain.on('window:minimize', () => {
    mainWindow?.minimize();
  });
  ipcMain.on('window:maximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow?.maximize();
    }
  });
  ipcMain.on('window:close', () => {
    mainWindow?.close();
  });
  ipcMain.handle('window:isMaximized', () => {
    return mainWindow?.isMaximized() || false;
  });

  // Media Inspection & Validation
  ipcMain.handle('media:validateUrl', async (_, url: string) => {
    return MediaService.validateUrl(url);
  });

  ipcMain.handle('media:resolve', async (_, url: string) => {
    return await MediaService.resolveMedia(url);
  });

  // Downloads Queue
  ipcMain.handle('download:start', async (_, options) => {
    return await queue.addJob(options);
  });

  ipcMain.handle('download:cancel', async (_, jobId: string) => {
    return { success: queue.cancelJob(jobId) };
  });

  ipcMain.handle('download:retry', async (_, jobId: string) => {
    return { success: queue.retryJob(jobId) };
  });

  ipcMain.handle('download:getActive', async () => {
    return queue.getJobs();
  });

  // Destination and File System Management
  ipcMain.handle('fs:selectFolder', async () => {
    if (!mainWindow) return null;
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory', 'createDirectory']
    });
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });

  ipcMain.handle('fs:openFolder', async (_, folderPath: string) => {
    if (fs.existsSync(folderPath)) {
      await shell.openPath(folderPath);
      return true;
    }
    return false;
  });

  ipcMain.handle('fs:revealInExplorer', async (_, filePath: string) => {
    if (fs.existsSync(filePath)) {
      shell.showItemInFolder(filePath);
      return true;
    }
    return false;
  });

  ipcMain.handle('fs:openFile', async (_, filePath: string) => {
    if (fs.existsSync(filePath)) {
      await shell.openPath(filePath);
      return true;
    }
    return false;
  });

  // History
  ipcMain.handle('history:get', async (_, filter) => {
    return db.getHistory(filter?.query, filter?.status);
  });

  ipcMain.handle('history:delete', async (_, { jobId, deleteFileToo }) => {
    const job = db.getJob(jobId);
    if (job && deleteFileToo && job.fullOutputPath && fs.existsSync(job.fullOutputPath)) {
      try {
        fs.unlinkSync(job.fullOutputPath);
      } catch (e) {
        console.error('Failed to delete media file:', e);
      }
    }
    return db.deleteJob(jobId);
  });

  ipcMain.handle('history:clear', async () => {
    return db.clearAllJobs();
  });

  // Settings
  ipcMain.handle('settings:get', async (): Promise<AppSettings> => {
    const defaultDownload = path.join(app.getPath('downloads'));
    const saved = db.getSetting('app_settings');
    if (saved) {
      try {
        return {
          theme: 'dark',
          defaultDownloadPath: defaultDownload,
          defaultOutputMode: 'video',
          defaultAudioFormat: 'mp3',
          maxConcurrentDownloads: 2,
          collisionPolicy: 'auto_rename',
          closeToTray: false,
          notifyOnCompletion: true,
          ...JSON.parse(saved)
        };
      } catch {}
    }
    return {
      theme: 'dark',
      defaultDownloadPath: defaultDownload,
      defaultOutputMode: 'video',
      defaultAudioFormat: 'mp3',
      maxConcurrentDownloads: 2,
      collisionPolicy: 'auto_rename',
      closeToTray: false,
      notifyOnCompletion: true
    };
  });

  ipcMain.handle('settings:save', async (_, newSettings: Partial<AppSettings>) => {
    const current = await (async () => {
      const raw = db.getSetting('app_settings');
      return raw ? JSON.parse(raw) : {};
    })();
    const merged = { ...current, ...newSettings };
    db.setSetting('app_settings', JSON.stringify(merged));
    if (merged.maxConcurrentDownloads) {
      queue.setMaxConcurrency(merged.maxConcurrentDownloads);
    }
    return true;
  });

  // Diagnostics
  ipcMain.handle('system:getDiagnostics', async (): Promise<SystemDiagnostics> => {
    const bins = BinaryManager.getBinaries();
    let ytDlpVer = 'Not found';
    let ffmpegVer = 'Not found';

    try {
      ytDlpVer = execSync(`"${bins.ytDlpPath}" --version`).toString().trim();
    } catch {}

    try {
      const lines = execSync(`"${bins.ffmpegPath}" -version`).toString().split('\n');
      ffmpegVer = lines[0] || 'Available';
    } catch {}

    return {
      ytDlpAvailable: ytDlpVer !== 'Not found',
      ytDlpVersion: ytDlpVer,
      ffmpegAvailable: ffmpegVer !== 'Not found',
      ffmpegVersion: ffmpegVer,
      ffprobeAvailable: fs.existsSync(bins.ffprobePath),
      appVersion: app.getVersion(),
      platform: process.platform,
      electronVersion: process.versions.electron,
      nodeVersion: process.versions.node,
      defaultDownloadDir: app.getPath('downloads')
    };
  });
}

app.whenReady().then(initApp);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
