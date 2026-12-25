import { describe, it, expect } from 'vitest';
import { MediaService } from '../src/main/mediaService';

describe('MediaService URL Validation', () => {
  it('accepts valid HTTPS media URLs', () => {
    const res = MediaService.validateUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(res.valid).toBe(true);
    expect(res.hostname).toBe('www.youtube.com');
  });

  it('accepts valid HTTP URLs and normalizes', () => {
    const res = MediaService.validateUrl('http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4');
    expect(res.valid).toBe(true);
    expect(res.hostname).toBe('commondatastorage.googleapis.com');
  });

  it('rejects unsupported protocols like file:// or ftp://', () => {
    const res = MediaService.validateUrl('file:///C:/Windows/System32/calc.exe');
    expect(res.valid).toBe(false);
    expect(res.error).toContain('not supported');
  });

  it('rejects malformed or empty URLs', () => {
    const res1 = MediaService.validateUrl('');
    expect(res1.valid).toBe(false);

    const res2 = MediaService.validateUrl('not-a-url');
    expect(res2.valid).toBe(false);
  });
});

describe('MediaService Filename Sanitization', () => {
  it('replaces Windows illegal characters with underscores', () => {
    const raw = 'AntVerse: The Future / Zorvilo * Media? <Awesome> | Test "File"';
    const sanitized = MediaService.sanitizeFilename(raw);
    expect(sanitized).toBe('AntVerse_ The Future _ Zorvilo _ Media_ _Awesome_ _ Test _File_');
    expect(/[\\/:*?"<>|]/.test(sanitized)).toBe(false);
  });

  it('prevents Windows reserved device filenames', () => {
    const sanitized = MediaService.sanitizeFilename('CON');
    expect(sanitized).toBe('file_CON');

    const sanitizedAux = MediaService.sanitizeFilename('AUX.mp4');
    expect(sanitizedAux).toBe('file_AUX.mp4');
  });

  it('falls back to default if string is empty or spaces', () => {
    const sanitized = MediaService.sanitizeFilename('    ');
    expect(sanitized).toBe('media');
  });
});
