import React, { useEffect, useState } from 'react';
import { Minus, Square, Copy, X } from 'lucide-react';

export const Header: React.FC = () => {
  const [isMax, setIsMax] = useState(false);

  useEffect(() => {
    window.zorviloApi?.isMaximized?.().then(setIsMax);
  }, []);

  const handleMinimize = () => window.zorviloApi?.minimizeWindow?.();
  const handleMaximize = async () => {
    window.zorviloApi?.maximizeWindow?.();
    const state = await window.zorviloApi?.isMaximized?.();
    setIsMax(state);
  };
  const handleClose = () => window.zorviloApi?.closeWindow?.();

  return (
    <header className="draggable h-10 w-full bg-slate-900/90 backdrop-blur border-b border-slate-800/80 flex items-center justify-between px-3 select-none z-50">
      {/* Brand logo & title */}
      <div className="flex items-center space-x-2 non-draggable">
        <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-sm">
          <span className="text-[11px] font-bold text-white tracking-wider">Z</span>
        </div>
        <span className="text-xs font-semibold tracking-wide text-slate-200">
          ZORVILO
        </span>
        <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
          AntVerse Free v1.0
        </span>
      </div>

      {/* Centered window drag hint or title */}
      <div className="text-[11px] text-slate-400 font-medium hidden sm:block pointer-events-none">
        AntVerse Media Studio
      </div>

      {/* Windows Native-like Window Controls */}
      <div className="flex items-center space-x-1 non-draggable">
        <button
          onClick={handleMinimize}
          className="w-8 h-7 flex items-center justify-center rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
          title="Minimize"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleMaximize}
          className="w-8 h-7 flex items-center justify-center rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
          title="Maximize"
        >
          {isMax ? <Copy className="w-3 h-3 rotate-180" /> : <Square className="w-3 h-3" />}
        </button>
        <button
          onClick={handleClose}
          className="w-8 h-7 flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-red-600 transition"
          title="Close"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
