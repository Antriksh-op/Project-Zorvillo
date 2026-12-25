import { ChildProcess, spawn } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import { DownloadJob, OutputMode, MediaInfo } from '../shared/types';
import { DatabaseManager } from './database';
import { BinaryManager } from './binaryManager';
import { MediaService } from './mediaService';

export class QueueManager {
  private activeJobs: Map<string, DownloadJob> = new Map();
  private runningProcesses: Map<string, ChildProcess> = new Map();
  private maxConcurrency: number = 2;
  private db: DatabaseManager;
  private onUpdateCallback?: (jobs: DownloadJob[]) => void;

  constructor(db: DatabaseManager) {
    this.db = db;
  }

  public setUpdateCallback(cb: (jobs: DownloadJob[]) => void): void {
    this.onUpdateCallback = cb;
  }

  public setMaxConcurrency(val: number): void {
    this.maxConcurrency = Math.max(1, Math.min(6, val));
  }

  public getJobs(): DownloadJob[] {
    return Array.from(this.activeJobs.values());
  }

  public notifyUpdate(): void {
    if (this.onUpdateCallback) {
      this.onUpdateCallback(this.getJobs());
    }
  }

  public async addJob(params: {
    url: string;
    mediaInfo: MediaInfo;
    outputMode: OutputMode;
    formatId: string;
    audioFormat?: 'mp3' | 'm4a' | 'original';
    destinationFolder?: string;
    customFilename?: string;
  }): Promise<{ success: boolean; jobId?: string; error?: string }> {
    const id = `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const destination = params.destinationFolder || path.join(process.env.USERPROFILE || 'C:\\', 'Downloads');

    if (!fs.existsSync(destination)) {
      try {
        fs.mkdirSync(destination, { recursive: true });
      } catch (e: any) {
        return { success: false, error: `Destination folder is not writable or cannot be created: ${e.message}` };
      }
    }

    const ext = params.outputMode === 'audio' 
      ? (params.audioFormat === 'mp3' ? 'mp3' : 'm4a') 
      : 'mp4';

    const safeTitle = MediaService.sanitizeFilename(params.customFilename || params.mediaInfo.title);
    
    // Collision policy auto rename
    let finalFilename = `${safeTitle}.${ext}`;
    let counter = 1;
    while (fs.existsSync(path.join(destination, finalFilename))) {
      finalFilename = `${safeTitle} (${counter}).${ext}`;
      counter++;
    }

    const fullPath = path.join(destination, finalFilename);

    const job: DownloadJob = {
      id,
      url: params.url,
      title: params.mediaInfo.title,
      thumbnailUrl: params.mediaInfo.thumbnailUrl,
      sourceHostname: params.mediaInfo.hostname,
      outputMode: params.outputMode,
      selectedFormatId: params.formatId,
      selectedQuality: params.outputMode === 'audio' ? (params.audioFormat || 'mp3').toUpperCase() : params.formatId,
      selectedExtension: ext,
      destinationFolder: destination,
      outputFilename: finalFilename,
      fullOutputPath: fullPath,
      status: 'queued',
      progressPercent: 0,
      downloadedBytes: 0,
      totalBytes: 0,
      speedBytesPerSec: 0,
      etaSeconds: 0,
      createdAt: Date.now()
    };

    this.activeJobs.set(id, job);
    this.db.upsertJob(job);
    this.notifyUpdate();

    // Trigger queue processing
    this.processQueue();

    return { success: true, jobId: id };
  }

  public cancelJob(jobId: string): boolean {
    const job = this.activeJobs.get(jobId);
    if (!job) return false;

    const proc = this.runningProcesses.get(jobId);
    if (proc) {
      try {
        proc.kill('SIGTERM');
      } catch {}
      this.runningProcesses.delete(jobId);
    }

    job.status = 'cancelled';
    this.db.upsertJob(job);
    this.notifyUpdate();

    // Clean up temporary files
    try {
      const partFile = `${job.fullOutputPath}.part`;
      if (fs.existsSync(partFile)) {
        fs.unlinkSync(partFile);
      }
    } catch {}

    this.processQueue();
    return true;
  }

  public retryJob(jobId: string): boolean {
    let job = this.activeJobs.get(jobId);
    if (!job) {
      job = this.db.getJob(jobId) || undefined;
      if (job) {
        this.activeJobs.set(job.id, job);
      }
    }

    if (!job) return false;

    job.status = 'queued';
    job.progressPercent = 0;
    job.downloadedBytes = 0;
    job.errorMessage = undefined;
    job.createdAt = Date.now();
    job.completedAt = undefined;

    this.db.upsertJob(job);
    this.notifyUpdate();
    this.processQueue();
    return true;
  }

  private processQueue(): void {
    let currentlyRunning = 0;
    for (const job of this.activeJobs.values()) {
      if (job.status === 'downloading' || job.status === 'processing') {
        currentlyRunning++;
      }
    }

    if (currentlyRunning >= this.maxConcurrency) {
      return;
    }

    for (const job of this.activeJobs.values()) {
      if (job.status === 'queued') {
        this.startJobExecution(job);
        currentlyRunning++;
        if (currentlyRunning >= this.maxConcurrency) break;
      }
    }
  }

  private startJobExecution(job: DownloadJob): void {
    const { ytDlpPath, ffmpegPath } = BinaryManager.getBinaries();
    job.status = 'downloading';
    this.db.upsertJob(job);
    this.notifyUpdate();

    const ffmpegDir = path.dirname(ffmpegPath);

    // Build arguments
    const args: string[] = [
      '--newline',
      '--no-playlist',
      '--ffmpeg-location', ffmpegDir,
      '-o', job.fullOutputPath,
    ];

    if (job.outputMode === 'audio') {
      args.push('-x');
      args.push('--audio-format', job.selectedExtension === 'mp3' ? 'mp3' : 'm4a');
      args.push('--audio-quality', '0'); // best quality
    } else {
      if (job.selectedFormatId === 'best') {
        args.push('-f', 'bestvideo+bestaudio/best');
      } else {
        // combine selected format with best audio if needed
        args.push('-f', `${job.selectedFormatId}+bestaudio/best`);
      }
      args.push('--merge-output-format', 'mp4');
    }

    args.push(job.url);

    const proc = spawn(ytDlpPath, args, { windowsHide: true });
    this.runningProcesses.set(job.id, proc);

    proc.stdout.on('data', (chunk) => {
      const text = chunk.toString();
      this.parseProgress(job, text);
    });

    let stderrBuffer = '';
    proc.stderr.on('data', (chunk) => {
      stderrBuffer += chunk.toString();
    });

    proc.on('close', (code) => {
      this.runningProcesses.delete(job.id);

      if (code === 0) {
        // Verify output file existence
        if (fs.existsSync(job.fullOutputPath) && fs.statSync(job.fullOutputPath).size > 0) {
          job.status = 'completed';
          job.progressPercent = 100;
          job.completedAt = Date.now();
        } else {
          // Check if yt-dlp appended extension differently
          const parentDir = path.dirname(job.fullOutputPath);
          const baseNameWithoutExt = path.basename(job.fullOutputPath, path.extname(job.fullOutputPath));
          const files = fs.readdirSync(parentDir);
          const matched = files.find(f => f.startsWith(baseNameWithoutExt));
          if (matched) {
            job.fullOutputPath = path.join(parentDir, matched);
            job.outputFilename = matched;
            job.status = 'completed';
            job.progressPercent = 100;
            job.completedAt = Date.now();
          } else {
            job.status = 'failed';
            job.errorMessage = 'Downloaded file could not be verified on disk.';
          }
        }
      } else if (job.status !== 'cancelled') {
        job.status = 'failed';
        job.errorMessage = stderrBuffer.trim() || `Download process exited with error code ${code}`;
      }

      this.db.upsertJob(job);
      this.notifyUpdate();
      this.processQueue();
    });

    proc.on('error', (err) => {
      this.runningProcesses.delete(job.id);
      job.status = 'failed';
      job.errorMessage = `Process execution error: ${err.message}`;
      this.db.upsertJob(job);
      this.notifyUpdate();
      this.processQueue();
    });
  }

  private parseProgress(job: DownloadJob, output: string): void {
    // Examples:
    // [download]  45.2% of  120.50MiB at 4.25MiB/s ETA 00:15
    // [download] Destination: ...
    // [ExtractAudio] Destination: ...
    const match = output.match(/\[download\]\s+([\d.]+)%\s+of\s+~?([\d.]+)([KMGT]?i?B)\s+at\s+([\d.]+)([KMGT]?i?B\/s)\s+ETA\s+([\d:]+)/i);
    if (match) {
      job.progressPercent = Math.min(100, parseFloat(match[1]));
      
      const totalNum = parseFloat(match[2]);
      const totalUnit = match[3].toUpperCase();
      job.totalBytes = this.convertToBytes(totalNum, totalUnit);
      job.downloadedBytes = Math.round((job.progressPercent / 100) * job.totalBytes);

      const speedNum = parseFloat(match[4]);
      const speedUnit = match[5].toUpperCase().replace('/S', '');
      job.speedBytesPerSec = this.convertToBytes(speedNum, speedUnit);

      const etaStr = match[6];
      job.etaSeconds = this.parseEta(etaStr);
      this.notifyUpdate();
    } else if (output.includes('[ExtractAudio]') || output.includes('[Merger]')) {
      job.status = 'processing';
      this.notifyUpdate();
    }
  }

  private convertToBytes(val: number, unit: string): number {
    if (unit.startsWith('K')) return val * 1024;
    if (unit.startsWith('M')) return val * 1024 * 1024;
    if (unit.startsWith('G')) return val * 1024 * 1024 * 1024;
    if (unit.startsWith('T')) return val * 1024 * 1024 * 1024 * 1024;
    return val;
  }

  private parseEta(etaStr: string): number {
    const parts = etaStr.split(':').map(Number);
    if (parts.length === 2) {
      return (parts[0] * 60) + parts[1];
    } else if (parts.length === 3) {
      return (parts[0] * 3600) + (parts[1] * 60) + parts[2];
    }
    return 0;
  }
}
