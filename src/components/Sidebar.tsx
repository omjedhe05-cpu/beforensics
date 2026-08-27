import React from 'react';
import { 
  LayoutDashboard, 
  ShieldAlert, 
  AlertTriangle, 
  Archive, 
  Link2, 
  Server, 
  FileCode, 
  Settings, 
  Download, 
  Radio
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onExportReport: () => void;
  simulatorActive: boolean;
  onToggleSimulator: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  onExportReport,
  simulatorActive,
  onToggleSimulator
}) => {
  const navItems = [
    { id: 'dashboard', num: '01', label: 'Monitor', icon: LayoutDashboard },
    { id: 'live-events', num: '02', label: 'Live Stream', icon: ShieldAlert },
    { id: 'anomalies', num: '03', label: 'Anomalies', icon: AlertTriangle },
    { id: 'evidence-vault', num: '04', label: 'Evidence Vault', icon: Archive },
    { id: 'chain-of-custody', num: '05', label: 'Chain of Custody', icon: Link2 },
    { id: 'assets', num: '06', label: 'Assets', icon: Server },
    { id: 'rules', num: '07', label: 'Rule Engine', icon: FileCode },
    { id: 'settings', num: '08', label: 'Settings', icon: Settings },
  ];

  return (
    <aside id="sidebar-nav" className="w-64 bg-[#0D1117] border-r border-slate-800 flex flex-col h-screen shrink-0 z-30 select-none">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-cyan-500 rounded flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(6,182,212,0.35)]">
            <div className="w-4 h-4 border-2 border-[#0A0B10] rotate-45"></div>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tighter text-white">BEFORENSICS</h1>
            <p className="text-[10px] font-mono text-cyan-400/80 uppercase tracking-widest">Forensics Node 01</p>
          </div>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-slate-800/60 text-white border border-slate-700/60 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/30 border border-transparent'
              }`}
            >
              <span className={`text-[11px] font-mono uppercase tracking-widest ${isActive ? 'text-cyan-400 font-bold' : 'opacity-40'}`}>
                {item.num}
              </span>
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Simulator Quick Status Widget */}
      <div className="px-4 py-3 mx-4 mb-3 bg-slate-900/60 border border-slate-800 rounded-lg">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-400 font-mono text-[10px] uppercase tracking-wider">Telemetry Stream</span>
          <button
            onClick={onToggleSimulator}
            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase transition-colors ${
              simulatorActive 
                ? 'bg-green-500/15 text-green-400 border border-green-500/30' 
                : 'bg-slate-800 text-slate-500 border border-slate-700'
            }`}
          >
            {simulatorActive ? 'ACTIVE' : 'PAUSED'}
          </button>
        </div>
        <div className="text-[10px] text-slate-500 font-mono mt-1 flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${simulatorActive ? 'bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.7)] animate-pulse' : 'bg-slate-600'}`}></span>
          <span>{simulatorActive ? 'Ingesting ~1 evt / 4s' : 'Ingestion halted'}</span>
        </div>
      </div>

      {/* Footer Actions / Sys Node Status */}
      <div className="p-4 border-t border-slate-800 space-y-3">
        <button
          id="btn-export-report-sidebar"
          onClick={onExportReport}
          className="w-full bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 rounded text-xs font-semibold tracking-wide border border-slate-700 transition-all flex items-center justify-center gap-2"
        >
          <Download className="w-3.5 h-3.5 text-cyan-400" />
          <span>EXPORT REPORT</span>
        </button>

        <div className="flex items-center gap-3 pt-2 border-t border-slate-800/60">
          <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-[10px] border border-slate-700 font-mono text-slate-400">
            SYS
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">Forensic_Node_01</p>
            <p className="text-[10px] text-green-500 font-mono uppercase tracking-widest flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span> Active Stream
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
};

