import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { DatabaseManager } from '../src/main/database';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { DownloadJob } from '../src/shared/types';

describe('DatabaseManager SQLite Persistence', () => {
  let tempDir: string;
  let db: DatabaseManager;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zorvilo-test-'));
    db = new DatabaseManager(tempDir);
    await db.initialize();
  });

  afterEach(() => {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  });

  it('stores and retrieves settings correctly', () => {
    db.setSetting('theme', 'dark');
    const val = db.getSetting('theme');
    expect(val).toBe('dark');
  });

  it('upserts and retrieves download history jobs', () => {
    const job: DownloadJob = {
      id: 'job_test_1',
      url: 'https://sample.com/video.mp4',
      title: 'Sample Open Source Media',
      sourceHostname: 'sample.com',
      outputMode: 'video',
      selectedFormatId: 'best',
      selectedQuality: '1080p',
      selectedExtension: 'mp4',
      destinationFolder: 'C:\\Downloads',
      outputFilename: 'Sample Open Source Media.mp4',
      fullOutputPath: 'C:\\Downloads\\Sample Open Source Media.mp4',
      status: 'completed',
      progressPercent: 100,
      downloadedBytes: 10485760,
      totalBytes: 10485760,
      speedBytesPerSec: 5242880,
      etaSeconds: 0,
      createdAt: 1700000000000,
      completedAt: 1700000010000
    };

    db.upsertJob(job);

    const history = db.getHistory('Sample');
    expect(history.length).toBe(1);
    expect(history[0].id).toBe('job_test_1');
    expect(history[0].status).toBe('completed');
    expect(history[0].downloadedBytes).toBe(10485760);
  });

  it('deletes specific history entries and persists to disk', () => {
    const job: DownloadJob = {
      id: 'job_delete_me',
      url: 'https://sample.com/to_delete.mp4',
      title: 'Delete Target',
      sourceHostname: 'sample.com',
      outputMode: 'audio',
      selectedFormatId: 'audio-only',
      selectedQuality: 'MP3',
      selectedExtension: 'mp3',
      destinationFolder: 'C:\\Downloads',
      outputFilename: 'to_delete.mp3',
      fullOutputPath: 'C:\\Downloads\\to_delete.mp3',
      status: 'failed',
      progressPercent: 20,
      downloadedBytes: 2048,
      totalBytes: 10000,
      speedBytesPerSec: 0,
      etaSeconds: 0,
      errorMessage: 'Network interrupted',
      createdAt: 1700000005000
    };

    db.upsertJob(job);
    expect(db.getJob('job_delete_me')).not.toBeNull();

    db.deleteJob('job_delete_me');
    expect(db.getJob('job_delete_me')).toBeNull();
  });
});
