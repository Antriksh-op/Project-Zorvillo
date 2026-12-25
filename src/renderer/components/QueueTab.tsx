import React from 'react';
import { 
  Play, 
  XCircle, 
  RotateCcw, 
  FolderOpen, 
  FileCheck, 
  Clock, 
  Activity, 
  AlertTriangle,
  FileVideo,
  FileAudio
} from 'lucide-react';
import { DownloadJob } from '../../shared/types';

interface QueueTabProps {
  jobs: DownloadJob[];
}

export const QueueTab: React.FC<QueueTabProps> = ({ jobs }) => {
  const handleCancel = async (jobId: string) => {
    await window.zorviloApi.cancelDownload(jobId);
  };

  const handleRetry = async (jobId: string) => {
    await window.zorviloApi.retryDownload(jobId);
  };

  const handleReveal = async (filePath: string) => {
    await window.zorviloApi.revealInExplorer(filePath);
  };

  const handleOpenFile = async (filePath: string) => {
    await window.zorviloApi.openFile(filePath);
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  const formatEta = (seconds: number) => {
    if (!seconds || seconds <= 0) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}m ${s < 10 ? '0' : ''}${s}s`;
  };

  return (
    <div className="h-full flex flex-col p-6 overflow-y-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">
            Active Download Queue
          </h1>
          <p className="text-xs text-slate-400">
            Monitor real-time download speeds, conversion stages, and manage ongoing transfers.
          </p>
        </div>
        <div className="text-xs bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-slate-300 font-medium">
          {jobs.length} Total {jobs.length === 1 ? 'Job' : 'Jobs'}
        </div>
      </div>

      {/* Empty State */}
      {jobs.length === 0 && (
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-slate-800/80 rounded-2xl bg-slate-900/30">
          <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
            <Activity className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-slate-200">Queue is currently empty</h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            Analyze a link from the Download tab to start your first video or audio download.
          </p>
        </div>
      )}

      {/* Queue items list */}
      <div className="space-y-3">
        {jobs.map((job) => {
          const isAudio = job.outputMode === 'audio';
          const isDone = job.status === 'completed';
          const isFailed = job.status === 'failed';
          const isCancelled = job.status === 'cancelled';
          const isProcessing = job.status === 'processing';
          const isDownloading = job.status === 'downloading';

          return (
            <div
              key={job.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm space-y-3 transition-all hover:border-slate-700/80"
            >
              {/* Top row info */}
              <div className="flex items-start justify-between space-x-3">
                <div className="flex items-start space-x-3 flex-1 min-w-0">
                  <div className="p-2.5 rounded-lg bg-slate-800 text-blue-400 shrink-0 mt-0.5">
                    {isAudio ? <FileAudio className="w-5 h-5" /> : <FileVideo className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-semibold text-slate-100 truncate" title={job.title}>
                      {job.title}
                    </h4>
                    <div className="flex items-center space-x-2 text-[11px] text-slate-400 mt-0.5">
                      <span className="font-medium text-slate-300">{job.sourceHostname}</span>
                      <span>•</span>
                      <span className="uppercase text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                        {job.selectedExtension}
                      </span>
                      <span>•</span>
                      <span>{job.selectedQuality}</span>
                    </div>
                  </div>
                </div>

                {/* Status Badge & Actions */}
                <div className="flex items-center space-x-2 shrink-0">
                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
                      isDone
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : isFailed
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        : isCancelled
                        ? 'bg-slate-700/30 text-slate-400'
                        : isProcessing
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                    }`}
                  >
                    {job.status}
                  </span>

                  {/* Actions */}
                  {isDownloading && (
                    <button
                      onClick={() => handleCancel(job.id)}
                      className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-400 transition"
                      title="Cancel download"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}

                  {(isFailed || isCancelled) && (
                    <button
                      onClick={() => handleRetry(job.id)}
                      className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-blue-400 transition"
                      title="Retry"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}

                  {isDone && (
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handleOpenFile(job.fullOutputPath)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-medium transition flex items-center space-x-1"
                        title="Open Media File"
                      >
                        <Play className="w-3 h-3" />
                        <span>Play</span>
                      </button>
                      <button
                        onClick={() => handleReveal(job.fullOutputPath)}
                        className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
                        title="Reveal in Explorer"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isDone
                        ? 'bg-emerald-500'
                        : isFailed
                        ? 'bg-rose-500'
                        : isProcessing
                        ? 'bg-amber-500 animate-pulse'
                        : 'bg-blue-500'
                    }`}
                    style={{ width: `${job.progressPercent}%` }}
                  />
                </div>

                {/* Progress details */}
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <div className="flex items-center space-x-2">
                    <span>{job.progressPercent.toFixed(1)}%</span>
                    {job.totalBytes > 0 && (
                      <span>
                        ({formatBytes(job.downloadedBytes)} / {formatBytes(job.totalBytes)})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-3">
                    {job.speedBytesPerSec > 0 && (
                      <span>{formatBytes(job.speedBytesPerSec)}/s</span>
                    )}
                    {job.etaSeconds > 0 && (
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>ETA {formatEta(job.etaSeconds)}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Failure error banner if failed */}
              {isFailed && job.errorMessage && (
                <div className="text-[11px] text-rose-400 bg-rose-500/10 p-2 rounded border border-rose-500/20 flex items-start space-x-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{job.errorMessage}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
