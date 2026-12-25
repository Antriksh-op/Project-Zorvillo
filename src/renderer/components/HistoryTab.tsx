import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Trash2, 
  FolderOpen, 
  Play, 
  FileVideo, 
  FileAudio, 
  Calendar, 
  CheckCircle, 
  AlertCircle,
  HardDrive
} from 'lucide-react';
import { DownloadJob } from '../../shared/types';

export const HistoryTab: React.FC = () => {
  const [historyItems, setHistoryItems] = useState<DownloadJob[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const items = await window.zorviloApi.getHistory({
        query: searchQuery,
        status: statusFilter
      });
      setHistoryItems(items);
    } catch (e) {
      console.error('Failed to load history:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [searchQuery, statusFilter]);

  const handleDeleteItem = async (jobId: string) => {
    await window.zorviloApi.deleteHistoryItem(jobId, false);
    loadHistory();
  };

  const handleClearAll = async () => {
    if (confirm('Are you sure you want to clear your entire download history? (Downloaded files will NOT be deleted).')) {
      await window.zorviloApi.clearHistory();
      loadHistory();
    }
  };

  const handleOpenFile = async (filePath: string) => {
    await window.zorviloApi.openFile(filePath);
  };

  const handleReveal = async (filePath: string) => {
    await window.zorviloApi.revealInExplorer(filePath);
  };

  return (
    <div className="h-full flex flex-col p-6 overflow-y-auto space-y-5">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">
            Download History
          </h1>
          <p className="text-xs text-slate-400">
            Persistent local record of processed media files stored in SQLite.
          </p>
        </div>

        {historyItems.length > 0 && (
          <button
            onClick={handleClearAll}
            className="px-3 py-1.5 bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 border border-slate-700/60 rounded-lg text-xs font-medium transition flex items-center space-x-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex items-center space-x-3">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search completed media or titles..."
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
        >
          <option value="all">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* History List */}
      {historyItems.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-slate-800/80 rounded-2xl bg-slate-900/30">
          <HardDrive className="w-10 h-10 text-slate-600 mb-2" />
          <p className="text-xs text-slate-400">No records found matching your filters.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {historyItems.map((item) => {
            const isAudio = item.outputMode === 'audio';
            const dateStr = new Date(item.createdAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            });

            return (
              <div
                key={item.id}
                className="bg-slate-900 border border-slate-800/80 rounded-xl p-3.5 flex items-center justify-between hover:border-slate-700 transition space-x-4"
              >
                <div className="flex items-center space-x-3 min-w-0 flex-1">
                  <div className="p-2 rounded-lg bg-slate-800 text-blue-400 shrink-0">
                    {isAudio ? <FileAudio className="w-4 h-4" /> : <FileVideo className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-semibold text-slate-200 truncate" title={item.title}>
                      {item.title}
                    </h4>
                    <div className="flex items-center space-x-2 text-[11px] text-slate-500 mt-0.5">
                      <span className="text-slate-400">{item.sourceHostname}</span>
                      <span>•</span>
                      <span>{item.selectedExtension.toUpperCase()}</span>
                      <span>•</span>
                      <span className="flex items-center space-x-1">
                        <Calendar className="w-3 h-3 text-slate-600" />
                        <span>{dateStr}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right controls */}
                <div className="flex items-center space-x-2 shrink-0">
                  {item.status === 'completed' && (
                    <>
                      <button
                        onClick={() => handleOpenFile(item.fullOutputPath)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-medium transition flex items-center space-x-1"
                        title="Play"
                      >
                        <Play className="w-3 h-3" />
                        <span>Play</span>
                      </button>
                      <button
                        onClick={() => handleReveal(item.fullOutputPath)}
                        className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
                        title="Reveal in Explorer"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    className="p-1.5 rounded hover:bg-slate-800 text-slate-500 hover:text-rose-400 transition"
                    title="Delete record from history"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
