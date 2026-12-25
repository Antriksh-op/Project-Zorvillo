import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Folder, 
  Cpu, 
  CheckCircle2, 
  Info, 
  ExternalLink,
  Shield,
  Layers
} from 'lucide-react';
import { AppSettings, SystemDiagnostics } from '../../shared/types';

export const SettingsTab: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [diagnostics, setDiagnostics] = useState<SystemDiagnostics | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    window.zorviloApi.getSettings().then(setSettings);
    window.zorviloApi.getDiagnostics().then(setDiagnostics);
  }, []);

  const handleUpdate = async (patch: Partial<AppSettings>) => {
    if (!settings) return;
    const updated = { ...settings, ...patch };
    setSettings(updated);
    await window.zorviloApi.saveSettings(patch);
    setSaveNotice('Settings saved.');
    setTimeout(() => setSaveNotice(null), 2000);
  };

  const handleSelectFolder = async () => {
    const chosen = await window.zorviloApi.selectDestinationFolder();
    if (chosen) {
      handleUpdate({ defaultDownloadPath: chosen });
    }
  };

  if (!settings) {
    return (
      <div className="h-full flex items-center justify-center text-slate-500 text-xs">
        Loading preferences...
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-6 overflow-y-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-100 flex items-center space-x-2">
          <span>Application Settings</span>
        </h1>
        <p className="text-xs text-slate-400">
          Configure default download folders, engine concurrency, and view system component status.
        </p>
      </div>

      {saveNotice && (
        <div className="flex items-center space-x-2 text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-lg text-xs">
          <CheckCircle2 className="w-4 h-4" />
          <span>{saveNotice}</span>
        </div>
      )}

      {/* Downloads Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <h2 className="text-xs font-semibold text-blue-400 uppercase tracking-wider flex items-center space-x-2">
          <Folder className="w-3.5 h-3.5" />
          <span>Download Preferences</span>
        </h2>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-slate-300 block mb-1">Default Storage Location</label>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                readOnly
                value={settings.defaultDownloadPath}
                className="flex-1 bg-slate-950 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-300 truncate focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSelectFolder}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium transition"
              >
                Change
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-300 block mb-1">Max Concurrent Downloads</label>
              <select
                value={settings.maxConcurrentDownloads}
                onChange={(e) => handleUpdate({ maxConcurrentDownloads: parseInt(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
              >
                <option value={1}>1 (Sequential)</option>
                <option value={2}>2 (Recommended)</option>
                <option value={3}>3 (Fast connection)</option>
                <option value={4}>4 (High speed)</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-300 block mb-1">Preferred Audio Output</label>
              <select
                value={settings.defaultAudioFormat}
                onChange={(e) => handleUpdate({ defaultAudioFormat: e.target.value as any })}
                className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
              >
                <option value="mp3">MP3 (320kbps Lossless Re-encode)</option>
                <option value="m4a">M4A (AAC Direct Stream)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Engine & Diagnostics */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <h2 className="text-xs font-semibold text-blue-400 uppercase tracking-wider flex items-center space-x-2">
          <Cpu className="w-3.5 h-3.5" />
          <span>Processing Engines & Diagnostics</span>
        </h2>

        {diagnostics ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-lg space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Media Extraction Core</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400">
                  {diagnostics.ytDlpAvailable ? 'Active' : 'Missing'}
                </span>
              </div>
              <p className="text-slate-300 font-mono text-[11px] truncate">
                {diagnostics.ytDlpVersion}
              </p>
            </div>

            <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-lg space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">FFmpeg Transcoder</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400">
                  {diagnostics.ffmpegAvailable ? 'Ready' : 'Missing'}
                </span>
              </div>
              <p className="text-slate-300 font-mono text-[11px] truncate">
                {diagnostics.ffmpegVersion}
              </p>
            </div>

            <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-lg space-y-1">
              <span className="text-slate-400 font-medium block">App Architecture</span>
              <p className="text-slate-300 font-mono text-[11px]">
                {diagnostics.platform} (Electron v{diagnostics.electronVersion})
              </p>
            </div>

            <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-lg space-y-1">
              <span className="text-slate-400 font-medium block">Database Layer</span>
              <p className="text-slate-300 font-mono text-[11px]">
                SQLite WebAssembly (Zero-rebuild persistent)
              </p>
            </div>
          </div>
        ) : (
          <div className="text-xs text-slate-500">Checking components...</div>
        )}
      </div>

      {/* About Zorvilo */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <h2 className="text-xs font-semibold text-blue-400 uppercase tracking-wider flex items-center space-x-2">
          <Shield className="w-3.5 h-3.5" />
          <span>About Zorvilo</span>
        </h2>
        <p className="text-xs text-slate-300 leading-relaxed">
          Zorvilo is a local-first, privacy-respecting Windows media downloader and audio transcoder built for the 
          <span className="font-semibold text-slate-100"> AntVerse</span> software ecosystem.
        </p>
        <div className="text-[11px] text-slate-500 pt-2 flex flex-wrap gap-4">
          <span>Tier: Free v1.0.0</span>
          <span>•</span>
          <span>License: MIT & Open Source Notices Included</span>
          <span>•</span>
          <span>No Cloud Tracking</span>
        </div>
      </div>
    </div>
  );
};
