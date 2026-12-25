import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Sidebar, TabId } from './components/Sidebar';
import { DownloaderTab } from './components/DownloaderTab';
import { QueueTab } from './components/QueueTab';
import { HistoryTab } from './components/HistoryTab';
import { SettingsTab } from './components/SettingsTab';
import { DownloadJob, AppSettings } from '../shared/types';

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<TabId>('downloader');
  const [jobs, setJobs] = useState<DownloadJob[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  useEffect(() => {
    // Initial fetch of active queue & settings
    window.zorviloApi.getActiveJobs().then(setJobs);
    window.zorviloApi.getSettings().then(setSettings);

    // Subscribe to live queue changes from main process
    const unsubscribe = window.zorviloApi.onQueueUpdate((updatedJobs) => {
      setJobs(updatedJobs);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const activeCount = jobs.filter(
    (j) => j.status === 'downloading' || j.status === 'processing' || j.status === 'queued'
  ).length;

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 font-sans">
      {/* Custom Windows Application Header */}
      <Header />

      {/* Main Container */}
      <div className="flex flex-1 overflow-hidden">
        {/* Navigation Sidebar */}
        <Sidebar
          currentTab={currentTab}
          onTabChange={setCurrentTab}
          activeCount={activeCount}
        />

        {/* Content Area */}
        <main className="flex-1 bg-slate-950 overflow-hidden relative">
          {currentTab === 'downloader' && (
            <DownloaderTab
              onQueueNavigate={() => setCurrentTab('queue')}
              defaultFolder={settings?.defaultDownloadPath || ''}
            />
          )}
          {currentTab === 'queue' && <QueueTab jobs={jobs} />}
          {currentTab === 'history' && <HistoryTab />}
          {currentTab === 'settings' && <SettingsTab />}
        </main>
      </div>
    </div>
  );
};
