import React from 'react';
import { Download, ListOrdered, History, Settings, ShieldCheck } from 'lucide-react';

export type TabId = 'downloader' | 'queue' | 'history' | 'settings';

interface SidebarProps {
  currentTab: TabId;
  onTabChange: (tab: TabId) => void;
  activeCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onTabChange, activeCount }) => {
  const navItems = [
    { id: 'downloader', label: 'Download', icon: Download },
    { id: 'queue', label: 'Active Queue', icon: ListOrdered, badge: activeCount > 0 ? activeCount : null },
    { id: 'history', label: 'History', icon: History },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-56 bg-slate-900 border-r border-slate-800 flex flex-col justify-between p-3 select-none">
      <div className="space-y-6">
        {/* Navigation list */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id as TabId)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== null && item.badge !== undefined && (
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    isActive ? 'bg-white text-blue-600' : 'bg-blue-600 text-white'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Info badge */}
      <div className="pt-4 border-t border-slate-800/60">
        <div className="flex items-center space-x-2 text-[11px] text-slate-400 px-2 py-1.5 rounded bg-slate-800/30">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <div className="truncate">
            <span className="block font-medium text-slate-300">Local-First</span>
            <span className="text-[10px] text-slate-500">AntVerse Privacy Standard</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
