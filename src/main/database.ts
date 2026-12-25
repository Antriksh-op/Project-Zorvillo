import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import * as fs from 'fs';
import * as path from 'path';
import { DownloadJob, AppSettings } from '../shared/types';

export class DatabaseManager {
  private SQL: SqlJsStatic | null = null;
  private db: Database | null = null;
  private dbPath: string;

  constructor(userDataPath: string) {
    this.dbPath = path.join(userDataPath, 'zorvilo.sqlite');
  }

  public async initialize(): Promise<void> {
    try {
      this.SQL = await initSqlJs();
      
      let fileBuffer: Buffer | null = null;
      if (fs.existsSync(this.dbPath)) {
        fileBuffer = fs.readFileSync(this.dbPath);
      }

      this.db = fileBuffer ? new this.SQL.Database(fileBuffer) : new this.SQL.Database();

      this.runMigrations();
      this.persist();
    } catch (err) {
      console.error('Failed to initialize SQLite database:', err);
      throw err;
    }
  }

  private runMigrations(): void {
    if (!this.db) return;

    this.db.run(`
      CREATE TABLE IF NOT EXISTS downloads (
        id TEXT PRIMARY KEY,
        url TEXT NOT NULL,
        title TEXT NOT NULL,
        thumbnailUrl TEXT,
        sourceHostname TEXT NOT NULL,
        outputMode TEXT NOT NULL,
        selectedFormatId TEXT NOT NULL,
        selectedQuality TEXT NOT NULL,
        selectedExtension TEXT NOT NULL,
        destinationFolder TEXT NOT NULL,
        outputFilename TEXT NOT NULL,
        fullOutputPath TEXT NOT NULL,
        status TEXT NOT NULL,
        progressPercent REAL DEFAULT 0,
        downloadedBytes INTEGER DEFAULT 0,
        totalBytes INTEGER DEFAULT 0,
        speedBytesPerSec REAL DEFAULT 0,
        etaSeconds INTEGER DEFAULT 0,
        errorMessage TEXT,
        createdAt INTEGER NOT NULL,
        completedAt INTEGER
      );
    `);

    this.db.run(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);

    this.db.run(`CREATE INDEX IF NOT EXISTS idx_downloads_createdAt ON downloads (createdAt DESC);`);
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_downloads_status ON downloads (status);`);
  }

  public persist(): void {
    if (!this.db) return;
    try {
      const data = this.db.export();
      const buffer = Buffer.from(data);
      const dir = path.dirname(this.dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.dbPath, buffer);
    } catch (err) {
      console.error('Error persisting database:', err);
    }
  }

  public upsertJob(job: DownloadJob): void {
    if (!this.db) return;
    const stmt = this.db.prepare(`
      INSERT INTO downloads (
        id, url, title, thumbnailUrl, sourceHostname, outputMode,
        selectedFormatId, selectedQuality, selectedExtension,
        destinationFolder, outputFilename, fullOutputPath, status,
        progressPercent, downloadedBytes, totalBytes, speedBytesPerSec,
        etaSeconds, errorMessage, createdAt, completedAt
      ) VALUES (
        $id, $url, $title, $thumbnailUrl, $sourceHostname, $outputMode,
        $selectedFormatId, $selectedQuality, $selectedExtension,
        $destinationFolder, $outputFilename, $fullOutputPath, $status,
        $progressPercent, $downloadedBytes, $totalBytes, $speedBytesPerSec,
        $etaSeconds, $errorMessage, $createdAt, $completedAt
      )
      ON CONFLICT(id) DO UPDATE SET
        title=excluded.title,
        status=excluded.status,
        progressPercent=excluded.progressPercent,
        downloadedBytes=excluded.downloadedBytes,
        totalBytes=excluded.totalBytes,
        speedBytesPerSec=excluded.speedBytesPerSec,
        etaSeconds=excluded.etaSeconds,
        errorMessage=excluded.errorMessage,
        completedAt=excluded.completedAt,
        fullOutputPath=excluded.fullOutputPath;
    `);

    stmt.run({
      $id: job.id,
      $url: job.url,
      $title: job.title,
      $thumbnailUrl: job.thumbnailUrl || null,
      $sourceHostname: job.sourceHostname,
      $outputMode: job.outputMode,
      $selectedFormatId: job.selectedFormatId,
      $selectedQuality: job.selectedQuality,
      $selectedExtension: job.selectedExtension,
      $destinationFolder: job.destinationFolder,
      $outputFilename: job.outputFilename,
      $fullOutputPath: job.fullOutputPath,
      $status: job.status,
      $progressPercent: job.progressPercent,
      $downloadedBytes: job.downloadedBytes,
      $totalBytes: job.totalBytes,
      $speedBytesPerSec: job.speedBytesPerSec,
      $etaSeconds: job.etaSeconds,
      $errorMessage: job.errorMessage || null,
      $createdAt: job.createdAt,
      $completedAt: job.completedAt || null,
    });

    stmt.free();
    this.persist();
  }

  public getHistory(query?: string, status?: string): DownloadJob[] {
    if (!this.db) return [];
    let sql = 'SELECT * FROM downloads WHERE 1=1';
    const params: Record<string, string> = {};

    if (status && status !== 'all') {
      sql += ' AND status = $status';
      params['$status'] = status;
    }

    if (query && query.trim()) {
      sql += ' AND (title LIKE $query OR url LIKE $query OR outputFilename LIKE $query)';
      params['$query'] = `%${query.trim()}%`;
    }

    sql += ' ORDER BY createdAt DESC LIMIT 200';

    const stmt = this.db.prepare(sql);
    stmt.bind(params);

    const results: DownloadJob[] = [];
    while (stmt.step()) {
      const row = stmt.getAsObject() as unknown as Record<string, any>;
      results.push({
        id: row.id,
        url: row.url,
        title: row.title,
        thumbnailUrl: row.thumbnailUrl || undefined,
        sourceHostname: row.sourceHostname,
        outputMode: row.outputMode,
        selectedFormatId: row.selectedFormatId,
        selectedQuality: row.selectedQuality,
        selectedExtension: row.selectedExtension,
        destinationFolder: row.destinationFolder,
        outputFilename: row.outputFilename,
        fullOutputPath: row.fullOutputPath,
        status: row.status,
        progressPercent: Number(row.progressPercent || 0),
        downloadedBytes: Number(row.downloadedBytes || 0),
        totalBytes: Number(row.totalBytes || 0),
        speedBytesPerSec: Number(row.speedBytesPerSec || 0),
        etaSeconds: Number(row.etaSeconds || 0),
        errorMessage: row.errorMessage || undefined,
        createdAt: Number(row.createdAt),
        completedAt: row.completedAt ? Number(row.completedAt) : undefined,
      });
    }

    stmt.free();
    return results;
  }

  public getJob(id: string): DownloadJob | null {
    if (!this.db) return null;
    const stmt = this.db.prepare('SELECT * FROM downloads WHERE id = $id');
    stmt.bind({ $id: id });
    if (stmt.step()) {
      const row = stmt.getAsObject() as Record<string, any>;
      stmt.free();
      return {
        id: row.id,
        url: row.url,
        title: row.title,
        thumbnailUrl: row.thumbnailUrl || undefined,
        sourceHostname: row.sourceHostname,
        outputMode: row.outputMode,
        selectedFormatId: row.selectedFormatId,
        selectedQuality: row.selectedQuality,
        selectedExtension: row.selectedExtension,
        destinationFolder: row.destinationFolder,
        outputFilename: row.outputFilename,
        fullOutputPath: row.fullOutputPath,
        status: row.status,
        progressPercent: Number(row.progressPercent || 0),
        downloadedBytes: Number(row.downloadedBytes || 0),
        totalBytes: Number(row.totalBytes || 0),
        speedBytesPerSec: Number(row.speedBytesPerSec || 0),
        etaSeconds: Number(row.etaSeconds || 0),
        errorMessage: row.errorMessage || undefined,
        createdAt: Number(row.createdAt),
        completedAt: row.completedAt ? Number(row.completedAt) : undefined,
      };
    }
    stmt.free();
    return null;
  }

  public deleteJob(id: string): boolean {
    if (!this.db) return false;
    const stmt = this.db.prepare('DELETE FROM downloads WHERE id = $id');
    stmt.run({ $id: id });
    stmt.free();
    this.persist();
    return true;
  }

  public clearAllJobs(): boolean {
    if (!this.db) return false;
    this.db.run('DELETE FROM downloads');
    this.persist();
    return true;
  }

  public getSetting(key: string, defaultValue: string = ''): string {
    if (!this.db) return defaultValue;
    const stmt = this.db.prepare('SELECT value FROM settings WHERE key = $key');
    stmt.bind({ $key: key });
    if (stmt.step()) {
      const val = stmt.getAsObject().value as string;
      stmt.free();
      return val;
    }
    stmt.free();
    return defaultValue;
  }

  public setSetting(key: string, value: string): void {
    if (!this.db) return;
    const stmt = this.db.prepare(`
      INSERT INTO settings (key, value) VALUES ($key, $value)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value
    `);
    stmt.run({ $key: key, $value: value });
    stmt.free();
    this.persist();
  }
}
