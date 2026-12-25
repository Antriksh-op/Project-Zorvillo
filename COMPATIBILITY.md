# Source Compatibility Matrix — Zorvilo v1.0.0

Zorvilo uses a direct-extraction and format-muxing architecture based on `yt-dlp` and `FFmpeg`. Below is the verified test status for media platforms:

| Source | Metadata Resolution | Video Download | Audio MP3 Conversion | Notes |
| :--- | :---: | :---: | :---: | :--- |
| **Wikimedia Commons** | ✅ Verified | ✅ Verified | ✅ Verified | Full support for open-source media (WebM, MP4, OGG, MP3). Tested with *Big Buck Bunny 4K*. |
| **YouTube (Public)** | ✅ Verified | ✅ Verified | ✅ Verified | Tested with public authorized videos using the latest yt-dlp client parser (2026.08.19). |
| **Direct HTTP/HTTPS Media** | ✅ Verified | ✅ Verified | ✅ Verified | MP4, MKV, WebM, MP3 direct links. |
| **Vimeo (Public)** | ⚠️ Dependent on API status | ⚠️ Partial | ⚠️ Partial | Some public links require non-rate-limited IP headers. |
| **DRM / Paywalled Content** | ❌ Unsupported | ❌ Unsupported | ❌ Unsupported | Zorvilo respects copyright and access restrictions. Does not bypass Widevine or FairPlay DRM. |
