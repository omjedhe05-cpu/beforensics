import React, { useState } from 'react';
import { 
  ShieldAlert, 
  Search, 
  Filter, 
  Play, 
  Pause, 
  Plus, 
  Flame, 
  CheckCircle2, 
  Copy,
  ExternalLink,
  ChevronDown
} from 'lucide-react';
import { ForensicEvent } from '../types';

interface LiveEventsViewProps {
  events: ForensicEvent[];
  simulatorActive: boolean;
  onToggleSimulator: () => void;
  onTriggerAttackChain: () => void;
  onOpenInjectModal: () => void;
  onSelectEvent: (event: ForensicEvent) => void;
}

export const LiveEventsView: React.FC<LiveEventsViewProps> = ({
  events,
  simulatorActive,
  onToggleSimulator,
  onTriggerAttackChain,
  onOpenInjectModal,
  onSelectEvent
}) => {
  const [hostFilter, setHostFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [search, setSearch] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const hosts = Array.from(new Set(events.map(e => e.host_id)));
  const types = Array.from(new Set(events.map(e => e.event_type)));

  const filtered = events.filter(e => {
    if (hostFilter !== 'ALL' && e.host_id !== hostFilter) return false;
    if (typeFilter !== 'ALL' && e.event_type !== typeFilter) return false;
    if (search) {
      const term = search.toLowerCase();
      return (
        e.process_name.toLowerCase().includes(term) ||
        e.host_id.toLowerCase().includes(term) ||
        e.user.toLowerCase().includes(term) ||
        e.event_type.toLowerCase().includes(term) ||
        (e.metadata?.command_line || '').toLowerCase().includes(term)
      );
    }
    return true;
  });

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div id="live-events-view" className="flex-1 flex flex-col overflow-hidden bg-[#0A0B10] p-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 shrink-0 pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5 tracking-tight">
            <ShieldAlert className="w-7 h-7 text-cyan-400" />
            <span>Live Security Telemetry</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-mono">
            Real-time operating system event stream ingestion pipeline (Sysmon / EDR agents).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Inject Event Modal Button */}
          <button
            onClick={onOpenInjectModal}
            className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-semibold px-3 py-1.5 rounded transition-all font-mono"
          >
            <Plus className="w-4 h-4 text-cyan-400" />
            <span>Inject Custom Event</span>
          </button>

          {/* Trigger Attack Chain */}
          <button
            onClick={onTriggerAttackChain}
            className="flex items-center space-x-1.5 bg-red-950/30 hover:bg-red-900/40 text-red-400 border border-red-500/30 text-xs font-mono px-3 py-1.5 rounded transition-all shadow-sm"
          >
            <Flame className="w-4 h-4 text-red-400 animate-pulse" />
            <span>Run 4-Stage Attack Scenario</span>
          </button>

          {/* Simulator Toggle */}
          <button
            onClick={onToggleSimulator}
            className={`flex items-center space-x-1.5 text-xs font-mono px-3 py-1.5 rounded border transition-colors ${
              simulatorActive
                ? 'bg-green-500/15 text-green-400 border-green-500/30'
                : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-300'
            }`}
          >
            {simulatorActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{simulatorActive ? 'Pause Ingestion' : 'Resume Ingestion'}</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-[#0D1117] border border-slate-800 rounded-xl p-3.5 mb-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search input */}
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Filter command lines, processes, users..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 pl-9 pr-3 py-1.5 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Host Filter */}
          <div className="flex items-center space-x-1.5 text-xs font-mono text-slate-400">
            <span>Host:</span>
            <select
              value={hostFilter}
              onChange={e => setHostFilter(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-slate-200 rounded-lg px-2.5 py-1 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Hosts</option>
              {hosts.map(h => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </div>

          {/* Type Filter */}
          <div className="flex items-center space-x-1.5 text-xs font-mono text-slate-400">
            <span>Type:</span>
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-slate-200 rounded-lg px-2.5 py-1 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Types</option>
              {types.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs font-mono text-slate-500">
          Showing <span className="text-white font-bold">{filtered.length}</span> of {events.length} events
        </div>
      </div>

      {/* Stream Table */}
      <div className="flex-1 bg-[#0D1117] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead className="bg-slate-900/90 backdrop-blur-sm sticky top-0 z-10 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 w-40">Timestamp</th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Host</th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Event Type</th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Process / Command Line</th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">User</th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">PID</th>
                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="font-mono text-xs divide-y divide-slate-800/40">
              {filtered.map(evt => {
                const score = evt.score || 10;
                const isSuspicious = score >= 65;

                return (
                  <tr
                    key={evt.id}
                    onClick={() => onSelectEvent(evt)}
                    className={`cursor-pointer transition-colors ${
                      isSuspicious
                        ? 'bg-red-950/20 hover:bg-red-950/35 text-red-200 border-l-2 border-l-red-500'
                        : 'bg-slate-900/20 hover:bg-slate-800/40 text-slate-300 border-l-2 border-l-transparent'
                    }`}
                  >
                    <td className="px-4 py-2.5 text-slate-500 text-[11px]">{evt.timestamp.replace('T', ' ').slice(0, 19)}</td>
                    <td className="px-4 py-2.5 text-cyan-400 font-semibold">{evt.host_id}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${
                        isSuspicious ? 'bg-red-950/40 text-red-400 border-red-500/30' : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}>
                        {evt.event_type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 max-w-md truncate">
                      <span className="font-semibold text-white mr-2">{evt.process_name}</span>
                      {evt.metadata?.command_line && (
                        <span className="text-slate-500 text-[11px]">{evt.metadata.command_line}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">{evt.user}</td>
                    <td className="px-4 py-2.5 text-slate-500">{evt.pid}</td>
                    <td className="px-4 py-2.5 text-right font-bold">
                      <span className={score >= 85 ? 'text-red-400' : score >= 65 ? 'text-amber-400' : 'text-slate-500'}>
                        {score}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
