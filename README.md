# Zorvilo v1.0.0 — AntVerse Professional Windows Media Downloader

**Zorvilo** is a modern, high-performance Windows desktop application built for the **AntVerse** ecosystem. It provides a reliable media extraction and transcoding pipeline with a native Windows desktop user experience.

---

## 🌟 Key Features

- **Direct Media Resolution**: Instant metadata inspection including high-resolution thumbnails, stream formats, available audio channels, authors, and duration.
- **Selective Quality & Format Choice**: Select between maximum quality automatic stream merging or pick specific resolution containers.
- **Dedicated Audio & MP3 Transcoder**: Extract audio streams directly or transcode to high-fidelity 320kbps MP3 via FFmpeg.
- **Concurrent Download Queue Manager**: Live progress tracking, speed calculation, accurate byte transfer measurement, remaining ETA estimates, and safe cancellation.
- **Collision Protection**: Automatic, deterministic Windows filename sanitization and conflict avoidance.
- **Persistent Local History**: Full SQLite-backed history tracking with search, status filtering, one-click file reveal in Windows Explorer, and local playback launch.
- **Custom AntVerse Windows Design**: Dark and Light themes with custom header controls, responsive views, and fluid animations.
- **Local-First & Privacy Preserving**: Zero telemetries, no login required, zero cloud accounts, and zero cookie extraction.

---

## 💻 Tech Stack & Architecture

- **Shell**: Electron v34
- **UI & Presentation**: React 19, TypeScript, Tailwind CSS, Lucide Icons
- **Database & Storage**: SQLite WebAssembly (`sql.js`) with persistent file-system flushing to `%APPDATA%/Zorvilo/zorvilo.sqlite`
- **Engines**: Bundled `yt-dlp` (2026.08.19) and `FFmpeg` / `FFprobe` (Lavf 62.1.101)
- **Installer**: NSIS Windows x64 Installer

---

## 🚀 Installation & Running

### Option 1: Official Windows Installer
Run the generated NSIS installer:
```
dist-package\Zorvilo Setup 1.0.0.exe
```
This installs Zorvilo with Start Menu and Desktop shortcuts, clean uninstaller support, and bundled FFmpeg/yt-dlp binaries.

### Option 2: Portable Unpacked Run
You can launch the pre-packaged standalone executable directly without installation:
```
dist-package\win-unpacked\Zorvilo.exe
```

### Option 3: Development Mode
```powershell
npm install
npm run dev
# in a separate terminal:
npm run build:electron
npx electron .
```

---

## 🧪 Testing

Run the automated Vitest test suite:
```powershell
npm test
```
The suite verifies:
1. URL validation, protocol security filters, and rejection of unsupported schemes (`file://`, `ftp://`).
2. Windows illegal character sanitization (`\ / : * ? " < > |`) and reserved device name safety (`CON`, `PRN`, `AUX`, `NUL`).
3. SQLite table creation, settings persistence, job upserts, and filtered queries.

---

## 🛡️ Security & Privacy Notice

- **No Remote Telemetry**: Zorvilo makes network calls strictly to resolve user-provided media links and download requested files.
- **No DRM Circumvention**: Zorvilo does not evade paywalls, crack access controls, or bypass DRM-protected content.
- **Code Signing**: The Free v1.0.0 build is self-packaged. If Windows SmartScreen displays a warning, click *More info* -> *Run anyway*.
