import React, { useState } from 'react';
import { 
  Search, 
  Sparkles, 
  Video, 
  Music, 
  Folder, 
  Clock, 
  User, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { MediaInfo, OutputMode } from '../../shared/types';

interface DownloaderTabProps {
  onQueueNavigate: () => void;
  defaultFolder: string;
}

export const DownloaderTab: React.FC<DownloaderTabProps> = ({ onQueueNavigate, defaultFolder }) => {
  const [url, setUrl] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  const [mediaInfo, setMediaInfo] = useState<MediaInfo | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form options
  const [outputMode, setOutputMode] = useState<OutputMode>('video');
  const [selectedFormatId, setSelectedFormatId] = useState<string>('best');
  const [audioFormat, setAudioFormat] = useState<'mp3' | 'm4a'>('mp3');
  const [customDestination, setCustomDestination] = useState<string>(defaultFolder);
  const [customFilename, setCustomFilename] = useState<string>('');
  const [isStartingDownload, setIsStartingDownload] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text);
        resolveUrl(text);
      }
    } catch {
      // Ignore clipboard read error
    }
  };

  const resolveUrl = async (inputUrlToTest?: string) => {
    const targetUrl = (inputUrlToTest || url).trim();
    if (!targetUrl) {
      setErrorMsg('Please enter or paste a media URL.');
      return;
    }

    setErrorMsg(null);
    setSuccessNotice(null);
    setIsResolving(true);

    try {
      const res = await window.zorviloApi.resolveMedia(targetUrl);
      if (res.success && res.data) {
        setMediaInfo(res.data);
        setCustomFilename(res.data.title);
        // Default to best format
        setSelectedFormatId('best');
      } else {
        setErrorMsg(res.error || 'Failed to retrieve media information.');
        setMediaInfo(null);
      }
    } catch (e: any) {
      setErrorMsg(`Unexpected resolution error: ${e.message}`);
      setMediaInfo(null);
    } finally {
      setIsResolving(false);
    }
  };

  const handleSelectFolder = async () => {
    const chosen = await window.zorviloApi.selectDestinationFolder();
    if (chosen) {
      setCustomDestination(chosen);
    }
  };

  const handleStartDownload = async () => {
    if (!mediaInfo) return;

    setIsStartingDownload(true);
    setErrorMsg(null);

    try {
      const res = await window.zorviloApi.startDownload({
        url: mediaInfo.url,
        mediaInfo,
        outputMode,
        formatId: selectedFormatId,
        audioFormat,
        destinationFolder: customDestination || defaultFolder,
        customFilename: customFilename.trim() || undefined
      });

      if (res.success) {
        setSuccessNotice('Download queued successfully!');
        setTimeout(() => {
          onQueueNavigate();
        }, 800);
      } else {
        setErrorMsg(res.error || 'Failed to start download job.');
      }
    } catch (e: any) {
      setErrorMsg(`Could not enqueue download: ${e.message}`);
    } finally {
      setIsStartingDownload(false);
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'Unknown';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="h-full flex flex-col p-6 overflow-y-auto space-y-6">
      {/* Intro hero / Title */}
      <div className="flex flex-col space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-slate-100 flex items-center space-x-2">
          <span>Media Downloader</span>
          <span className="text-xs bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full font-normal">
            Direct & Lossless
          </span>
        </h1>
        <p className="text-xs text-slate-400">
          Paste supported media URLs from authorized platforms to download video or extract high-fidelity audio.
        </p>
      </div>

      {/* URL Input Bar Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') resolveUrl();
              }}
              placeholder="Paste media link here (e.g. YouTube, Vimeo, Soundcloud, Wikimedia)..."
              disabled={isResolving}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition disabled:opacity-50"
            />
          </div>

          <button
            onClick={handlePasteClipboard}
            type="button"
            className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition shrink-0"
            title="Paste from Windows Clipboard"
          >
            Paste
          </button>

          <button
            onClick={() => resolveUrl()}
            disabled={isResolving || !url.trim()}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 text-white rounded-lg text-xs font-semibold shadow-sm transition flex items-center space-x-2 shrink-0"
          >
            {isResolving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Analyzing...</span>
              </>
            ) : (
              <>
                <Search className="w-3.5 h-3.5" />
                <span>Analyze</span>
              </>
            )}
          </button>
        </div>

        {/* Error notification */}
        {errorMsg && (
          <div className="flex items-start space-x-2 text-rose-400 bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-lg text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1">{errorMsg}</div>
          </div>
        )}

        {/* Success notification */}
        {successNotice && (
          <div className="flex items-center space-x-2 text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-lg text-xs">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <div>{successNotice}</div>
          </div>
        )}
      </div>

      {/* Resolved Media Details & Options Card */}
      {mediaInfo && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-6 animate-fadeIn">
          {/* Metadata banner */}
          <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-5">
            {mediaInfo.thumbnailUrl ? (
              <img
                src={mediaInfo.thumbnailUrl}
                alt={mediaInfo.title}
                className="w-full md:w-56 h-32 object-cover rounded-lg border border-slate-800 shadow"
              />
            ) : (
              <div className="w-full md:w-56 h-32 bg-slate-800 rounded-lg flex items-center justify-center text-slate-500">
                <Video className="w-8 h-8" />
              </div>
            )}

            <div className="flex-1 space-y-2">
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  {mediaInfo.sourceName}
                </span>
                <span className="text-xs text-slate-400">{mediaInfo.hostname}</span>
              </div>

              <h2 className="text-sm font-semibold text-slate-100 line-clamp-2">
                {mediaInfo.title}
              </h2>

              <div className="flex flex-wrap gap-4 text-xs text-slate-400 pt-1">
                {mediaInfo.author && (
                  <div className="flex items-center space-x-1">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>{mediaInfo.author}</span>
                  </div>
                )}
                {mediaInfo.duration && (
                  <div className="flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <span>{formatDuration(mediaInfo.duration)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <hr className="border-slate-800" />

          {/* Download Configuration Form */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Output Mode Switcher */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Format Type</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setOutputMode('video')}
                  className={`flex items-center justify-center space-x-2 py-2.5 rounded-lg border text-xs font-medium transition ${
                    outputMode === 'video'
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Video (MP4)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOutputMode('audio')}
                  className={`flex items-center justify-center space-x-2 py-2.5 rounded-lg border text-xs font-medium transition ${
                    outputMode === 'audio'
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>Audio Only</span>
                </button>
              </div>
            </div>

            {/* Quality or Audio Presets Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">
                {outputMode === 'video' ? 'Select Resolution / Format' : 'Audio Codec'}
              </label>

              {outputMode === 'video' ? (
                <select
                  value={selectedFormatId}
                  onChange={(e) => setSelectedFormatId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  <option value="best">Optimal Quality (Best Available)</option>
                  {mediaInfo.availableFormats
                    .filter((f) => f.resolution)
                    .map((f) => (
                      <option key={f.formatId} value={f.formatId}>
                        {f.qualityLabel} ({f.extension.toUpperCase()})
                        {f.fileSizeEstimate ? ` ~${(f.fileSizeEstimate / (1024 * 1024)).toFixed(1)} MB` : ''}
                      </option>
                    ))}
                </select>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAudioFormat('mp3')}
                    className={`py-2 rounded-lg border text-xs font-medium text-center transition ${
                      audioFormat === 'mp3'
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    MP3 (High 320kbps)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudioFormat('m4a')}
                    className={`py-2 rounded-lg border text-xs font-medium text-center transition ${
                      audioFormat === 'm4a'
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    M4A (AAC Stream)
                  </button>
                </div>
              )}
            </div>

            {/* Custom Filename */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">File Name</label>
              <input
                type="text"
                value={customFilename}
                onChange={(e) => setCustomFilename(e.target.value)}
                placeholder="Enter custom filename..."
                className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Destination Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Save Destination</label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  readOnly
                  value={customDestination}
                  className="flex-1 bg-slate-950 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-300 truncate focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSelectFolder}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium transition flex items-center space-x-1"
                >
                  <Folder className="w-3.5 h-3.5" />
                  <span>Browse</span>
                </button>
              </div>
            </div>
          </div>

          {/* Action button */}
          <div className="pt-2 flex justify-end">
            <button
              onClick={handleStartDownload}
              disabled={isStartingDownload}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-md shadow-blue-600/20 transition flex items-center space-x-2"
            >
              {isStartingDownload ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Enqueuing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Download Now</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
