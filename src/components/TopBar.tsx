import React from 'react';
import { Search, Bell, Plus, Pause, Flame, Shield } from 'lucide-react';

interface TopBarProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  activeCaseId: string;
  simulatorActive: boolean;
  onToggleSimulator: () => void;
  onTriggerAttackChain: () => void;
  onCreateIncident: () => void;
  activeAnomaliesCount: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  searchTerm,
  setSearchTerm,
  activeCaseId,
  simulatorActive,
  onToggleSimulator,
  onTriggerAttackChain,
  onCreateIncident,
  activeAnomaliesCount
}) => {
  return (
    <header id="top-navbar" className="h-16 bg-[#0A0B10]/90 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between shrink-0 z-20">
      {/* Left: Quick Search */}
      <div className="flex-1 max-w-md relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="global-search-input"
          type="text"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder="Search hosts, hashes, processes, users..."
          className="w-full bg-slate-900/80 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 pl-9 pr-4 py-1.5 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/40 transition-all placeholder:text-slate-600"
        />
      </div>

      {/* Right Controls & Quick Metrics */}
      <div className="flex items-center space-x-3 ml-4">
        {/* Trigger Demo Attack Chain */}
        <button
          id="btn-simulate-attack-chain"
          onClick={onTriggerAttackChain}
          title="Simulate 4-stage cyber attack scenario"
          className="flex items-center space-x-1.5 bg-red-950/30 hover:bg-red-900/40 text-red-400 border border-red-500/30 text-xs font-mono px-3 py-1.5 rounded transition-all shadow-sm"
        >
          <Flame className="w-3.5 h-3.5 text-red-400 animate-pulse" />
          <span className="hidden sm:inline">Simulate Attack</span>
        </button>

        {/* Live Simulator Toggle */}
        <button
          id="btn-toggle-telemetry"
          onClick={onToggleSimulator}
          className={`flex items-center space-x-1.5 text-xs font-mono px-3 py-1.5 rounded border transition-colors ${
            simulatorActive
              ? 'bg-slate-800 text-green-400 border-slate-700 hover:bg-slate-700'
              : 'bg-slate-900 text-slate-500 border-slate-800 hover:bg-slate-800'
          }`}
        >
          {simulatorActive ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_6px_rgba(34,197,94,0.6)]"></span>
              <span className="hidden md:inline">Feed: ACTIVE</span>
            </>
          ) : (
            <>
              <Pause className="w-3 h-3 text-slate-500" />
              <span className="hidden md:inline">Feed: PAUSED</span>
            </>
          )}
        </button>

        {/* Active Case Tag */}
        <div className="hidden lg:flex items-center space-x-2 border-l border-r border-slate-800 px-3.5 py-1 text-xs font-mono text-slate-300">
          <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.5)] animate-pulse"></span>
          <span>Case: #{activeCaseId}</span>
        </div>

        {/* Notifications */}
        <div className="relative">
          <button 
            id="btn-top-notifications"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-lg transition-colors border border-transparent hover:border-slate-700"
          >
            <Bell className="w-4 h-4" />
            {activeAnomaliesCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full shadow-[0_0_6px_rgba(239,68,68,0.8)]"></span>
            )}
          </button>
        </div>

        {/* Create Incident Button */}
        <button
          id="btn-create-incident-header"
          onClick={onCreateIncident}
          className="bg-cyan-500 hover:bg-cyan-400 text-[#0A0B10] text-xs font-bold uppercase tracking-wider px-3.5 py-1.5 rounded transition-all shadow-[0_0_12px_rgba(6,182,212,0.25)] flex items-center space-x-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Incident</span>
        </button>

        {/* Analyst Avatar */}
        <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-white overflow-hidden ml-1 font-mono">
          AM
        </div>
      </div>
    </header>
  );
};

