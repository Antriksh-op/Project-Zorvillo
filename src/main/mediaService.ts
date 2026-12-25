import { spawn } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import { MediaInfo, MediaFormatOption } from '../shared/types';
import { BinaryManager } from './binaryManager';

export class MediaService {
  /**
   * Validates and normalizes user input URL
   */
  public static validateUrl(inputUrl: string): { valid: boolean; normalizedUrl?: string; hostname?: string; error?: string } {
    if (!inputUrl || typeof inputUrl !== 'string') {
      return { valid: false, error: 'Please enter a valid URL.' };
    }

    const trimmed = inputUrl.trim();
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return { valid: false, error: 'Malformed URL format. Please ensure it begins with https:// or http://' };
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: `Protocol "${parsed.protocol}" is not supported. Use HTTPS or HTTP.` };
    }

    const hostname = parsed.hostname.toLowerCase();
    return {
      valid: true,
      normalizedUrl: parsed.toString(),
      hostname
    };
  }

  /**
   * Sanitizes a title for safe use as a Windows filename
   */
  public static sanitizeFilename(rawName: string, fallback: string = 'media'): string {
    if (!rawName) return fallback;
    // Replace illegal Windows characters: \ / : * ? " < > |
    let sanitized = rawName.replace(/[\\/:*?"<>|]/g, '_');
    // Remove control characters
    sanitized = sanitized.replace(/[\x00-\x1f\x80-\x9f]/g, '');
    // Reserved Windows names
    const reservedNames = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\..*)?$/i;
    if (reservedNames.test(sanitized)) {
      sanitized = `file_${sanitized}`;
    }
    // Trim spaces and periods
    sanitized = sanitized.trim().replace(/^\.+|\.+$/g, '');
    if (sanitized.length > 180) {
      sanitized = sanitized.substring(0, 180).trim();
    }
    return sanitized || fallback;
  }

  /**
   * Resolves media metadata using yt-dlp safely with JSON output
   */
  public static async resolveMedia(url: string): Promise<{ success: boolean; data?: MediaInfo; error?: string }> {
    const val = this.validateUrl(url);
    if (!val.valid || !val.normalizedUrl) {
      return { success: false, error: val.error || 'Invalid URL' };
    }

    const { ytDlpPath } = BinaryManager.getBinaries();

    return new Promise((resolve) => {
      const args = [
        '--dump-single-json',
        '--no-playlist',
        '--no-warnings',
        '--skip-download',
        val.normalizedUrl!
      ];

      const proc = spawn(ytDlpPath, args, { windowsHide: true });
      let stdoutData = '';
      let stderrData = '';

      const timeout = setTimeout(() => {
        try {
          proc.kill('SIGKILL');
        } catch {}
        resolve({ success: false, error: 'Request timed out while analyzing media. Please check your network.' });
      }, 30000);

      proc.stdout.on('data', (chunk) => {
        stdoutData += chunk.toString();
      });

      proc.stderr.on('data', (chunk) => {
        stderrData += chunk.toString();
      });

      proc.on('close', (code) => {
        clearTimeout(timeout);
        if (code !== 0) {
          const errMessage = stderrData.trim() || `Media resolution failed with exit code ${code}`;
          // Clean sensitive query parameters if present
          const sanitizedErr = errMessage.replace(/([?&])(key|token|auth|sig)=[^&\s]+/gi, '$1$2=REDACTED');
          resolve({ success: false, error: sanitizedErr });
          return;
        }

        try {
          const json = JSON.parse(stdoutData);
          const rawFormats = Array.isArray(json.formats) ? json.formats : [];
          
          const formats: MediaFormatOption[] = [];

          // Group and extract notable format combinations
          for (const f of rawFormats) {
            const ext = f.ext || 'mp4';
            const hasVideo = f.vcodec && f.vcodec !== 'none';
            const hasAudio = f.acodec && f.acodec !== 'none';
            const res = f.resolution || (f.height ? `${f.height}p` : undefined);
            const qualityLabel = res || (hasAudio && !hasVideo ? `${Math.round(f.abr || 128)} kbps Audio` : f.format_note || f.format_id);

            formats.push({
              formatId: f.format_id,
              extension: ext,
              resolution: res,
              fps: f.fps,
              videoCodec: f.vcodec,
              audioCodec: f.acodec,
              fileSizeEstimate: f.filesize || f.filesize_approx,
              qualityLabel,
              isVideoOnly: hasVideo && !hasAudio,
              isAudioOnly: !hasVideo && hasAudio
            });
          }

          // If no separate formats array was provided, generate single direct format
          if (formats.length === 0) {
            formats.push({
              formatId: json.format_id || 'default',
              extension: json.ext || 'mp4',
              resolution: json.resolution || (json.height ? `${json.height}p` : 'Standard Definition'),
              qualityLabel: json.format || 'Standard Quality',
              fileSizeEstimate: json.filesize || json.filesize_approx
            });
          }

          // Add standard friendly presets
          const mediaInfo: MediaInfo = {
            url: val.normalizedUrl!,
            title: json.title || 'Untitled Media',
            author: json.uploader || json.channel || json.creator,
            duration: json.duration,
            thumbnailUrl: json.thumbnail,
            hostname: val.hostname || '',
            sourceName: json.extractor_key || json.extractor || val.hostname || 'Web',
            availableFormats: formats,
            description: json.description ? json.description.substring(0, 300) : undefined
          };

          resolve({ success: true, data: mediaInfo });
        } catch (e: any) {
          resolve({ success: false, error: `Failed to parse media information: ${e.message}` });
        }
      });

      proc.on('error', (err) => {
        clearTimeout(timeout);
        resolve({ success: false, error: `Failed to launch media extractor: ${err.message}` });
      });
    });
  }
}
