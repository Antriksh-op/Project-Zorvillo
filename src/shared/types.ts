export type DownloadStatus = 
  | 'queued' 
  | 'resolving' 
  | 'ready' 
  | 'downloading' 
  | 'processing' 
  | 'completed' 
  | 'failed' 
  | 'cancelled';

export type OutputMode = 'video' | 'audio';

export interface MediaFormatOption {
  formatId: string;
  extension: string;
  resolution?: string;
  fps?: number;
  videoCodec?: string;
  audioCodec?: string;
  fileSizeEstimate?: number; // bytes
  qualityLabel: string;
  isAudioOnly?: boolean;
  isVideoOnly?: boolean;
}

export interface MediaInfo {
  url: string;
  title: string;
  author?: string;
  duration?: number; // seconds
  thumbnailUrl?: string;
  hostname: string;
  sourceName: string;
  availableFormats: MediaFormatOption[];
  description?: string;
}

export interface DownloadJob {
  id: string;
  url: string;
  title: string;
  thumbnailUrl?: string;
  sourceHostname: string;
  outputMode: OutputMode;
  selectedFormatId: string;
  selectedQuality: string;
  selectedExtension: string;
  destinationFolder: string;
  outputFilename: string;
  fullOutputPath: string;
  status: DownloadStatus;
  progressPercent: number; // 0 to 100
  downloadedBytes: number;
  totalBytes: number;
  speedBytesPerSec: number;
  etaSeconds: number;
  errorMessage?: string;
  createdAt: number;
  completedAt?: number;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  defaultDownloadPath: string;
  defaultOutputMode: OutputMode;
  defaultAudioFormat: 'mp3' | 'm4a' | 'original';
  maxConcurrentDownloads: number;
  collisionPolicy: 'auto_rename' | 'overwrite' | 'ask';
  closeToTray: boolean;
  notifyOnCompletion: boolean;
}

export interface SystemDiagnostics {
  ytDlpAvailable: boolean;
  ytDlpVersion: string;
  ffmpegAvailable: boolean;
  ffmpegVersion: string;
  ffprobeAvailable: boolean;
  appVersion: string;
  platform: string;
  electronVersion: string;
  nodeVersion: string;
  defaultDownloadDir: string;
}

export interface IpcApi {
  // Media inspection & resolution
  resolveMedia: (url: string) => Promise<{ success: boolean; data?: MediaInfo; error?: string }>;
  validateUrl: (url: string) => Promise<{ valid: boolean; normalizedUrl?: string; hostname?: string; error?: string }>;
  
  // Download Queue orchestration
  startDownload: (options: {
    url: string;
    mediaInfo: MediaInfo;
    outputMode: OutputMode;
    formatId: string;
    audioFormat?: 'mp3' | 'm4a' | 'original';
    destinationFolder?: string;
    customFilename?: string;
  }) => Promise<{ success: boolean; jobId?: string; error?: string }>;
  cancelDownload: (jobId: string) => Promise<{ success: boolean }>;
  retryDownload: (jobId: string) => Promise<{ success: boolean; error?: string }>;
  getActiveJobs: () => Promise<DownloadJob[]>;
  onQueueUpdate: (callback: (jobs: DownloadJob[]) => void) => () => void;
  
  // File & Folder native operations
  selectDestinationFolder: () => Promise<string | null>;
  openFolder: (folderPath: string) => Promise<boolean>;
  revealInExplorer: (filePath: string) => Promise<boolean>;
  openFile: (filePath: string) => Promise<boolean>;
  
  // History
  getHistory: (filter?: { query?: string; status?: string }) => Promise<DownloadJob[]>;
  deleteHistoryItem: (jobId: string, deleteFileToo?: boolean) => Promise<boolean>;
  clearHistory: () => Promise<boolean>;
  
  // Settings & System
  getSettings: () => Promise<AppSettings>;
  saveSettings: (settings: Partial<AppSettings>) => Promise<boolean>;
  getDiagnostics: () => Promise<SystemDiagnostics>;
  
  // Window controls
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  closeWindow: () => void;
  isMaximized: () => Promise<boolean>;
}

declare global {
  interface Window {
    zorviloApi: IpcApi;
  }
}
