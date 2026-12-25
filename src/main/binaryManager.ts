import * as path from 'path';
import * as fs from 'fs';
import { app } from 'electron';

export interface BinaryLocations {
  ytDlpPath: string;
  ffmpegPath: string;
  ffprobePath: string;
}

export class BinaryManager {
  private static cachedPaths: BinaryLocations | null = null;

  public static getBinaries(): BinaryLocations {
    if (this.cachedPaths) {
      return this.cachedPaths;
    }

    // Check potential locations:
    // 1. Packaged app resources (resources/bin)
    // 2. Dev mode project root /bin
    // 3. System installed PATH fallback
    const isPackaged = app ? app.isPackaged : false;
    const baseDir = isPackaged
      ? path.join(process.resourcesPath, 'bin')
      : path.join(__dirname, '../../bin');

    const localYtDlp = path.join(baseDir, 'yt-dlp.exe');
    const localFfmpeg = path.join(baseDir, 'ffmpeg.exe');
    const localFfprobe = path.join(baseDir, 'ffprobe.exe');

    const ytDlpPath = fs.existsSync(localYtDlp) ? localYtDlp : 'yt-dlp';
    const ffmpegPath = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
    const ffprobePath = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';

    this.cachedPaths = {
      ytDlpPath,
      ffmpegPath,
      ffprobePath
    };

    return this.cachedPaths;
  }
}
