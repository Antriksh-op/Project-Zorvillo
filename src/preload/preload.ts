import { contextBridge, ipcRenderer } from 'electron';
import { IpcApi, DownloadJob, MediaInfo, OutputMode, AppSettings, SystemDiagnostics } from '../shared/types';

const api: IpcApi = {
  resolveMedia: (url: string) => ipcRenderer.invoke('media:resolve', url),
  validateUrl: (url: string) => ipcRenderer.invoke('media:validateUrl', url),

  startDownload: (options) => ipcRenderer.invoke('download:start', options),
  cancelDownload: (jobId: string) => ipcRenderer.invoke('download:cancel', jobId),
  retryDownload: (jobId: string) => ipcRenderer.invoke('download:retry', jobId),
  getActiveJobs: () => ipcRenderer.invoke('download:getActive'),
  
  onQueueUpdate: (callback: (jobs: DownloadJob[]) => void) => {
    const handler = (_event: any, jobs: DownloadJob[]) => callback(jobs);
    ipcRenderer.on('queue:update', handler);
    return () => {
      ipcRenderer.removeListener('queue:update', handler);
    };
  },

  selectDestinationFolder: () => ipcRenderer.invoke('fs:selectFolder'),
  openFolder: (folderPath: string) => ipcRenderer.invoke('fs:openFolder', folderPath),
  revealInExplorer: (filePath: string) => ipcRenderer.invoke('fs:revealInExplorer', filePath),
  openFile: (filePath: string) => ipcRenderer.invoke('fs:openFile', filePath),

  getHistory: (filter) => ipcRenderer.invoke('history:get', filter),
  deleteHistoryItem: (jobId: string, deleteFileToo?: boolean) => 
    ipcRenderer.invoke('history:delete', { jobId, deleteFileToo }),
  clearHistory: () => ipcRenderer.invoke('history:clear'),

  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings: Partial<AppSettings>) => ipcRenderer.invoke('settings:save', settings),
  getDiagnostics: () => ipcRenderer.invoke('system:getDiagnostics'),

  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized')
};

contextBridge.exposeInMainWorld('zorviloApi', api);
