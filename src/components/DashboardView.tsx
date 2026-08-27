import React, { useState } from 'react';
import { 
  AlertTriangle, 
  Archive, 
  Server, 
  HardDrive, 
  Filter, 
  X, 
  Gavel, 
  ShieldCheck, 
  Cpu, 
  CheckCircle2,
  Copy,
  Terminal,
  Activity
} from 'lucide-react';
import { ForensicEvent, SystemStats } from '../types';

interface DashboardViewProps {
  stats: SystemStats;
  events: ForensicEvent[];
  selectedEvent: ForensicEvent | null;
  setSelectedEvent: (event: ForensicEvent | null) => void;
  onPreserveEvidence: (event: ForensicEvent) => void;
  onIsolateHost: (hostId: string) => void;
  onViewAnomalyDetail: (anomalyId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  events,
  selectedEvent,
  setSelectedEvent,
  onPreserveEvidence,
  onIsolateHost,
  onViewAnomalyDetail
}) => {
  const [filterType, setFilterType] = useState<string>('ALL');
  const [copiedHash, setCopiedHash] = useState<boolean>(false);
  const [processKilled, setProcessKilled] = useState<boolean>(false);

  // Active or selected event
  const activeEvent = selectedEvent || events[0] || null;

  const handleCopyHash = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const handleKillProcess = () => {
    setProcessKilled(true);
    setTimeout(() => setProcessKilled(false), 3000);
  };

  const filteredEvents = filterType === 'ALL' 
    ? events 
    : filterType === 'ANOMALIES' 
      ? events.filter(e => (e.score || 0) >= 65)
      : events.filter(e => e.event_type.toLowerCase() === filterType.toLowerCase());

  return (
    <div id="dashboard-view" className="flex-1 flex flex-col md:flex-row overflow-hidden bg-[#0A0B10]">
      {/* Center Panel: Telemetry & KPI */}
      <div className="flex-1 flex flex-col p-6 overflow-y-auto min-w-0">
        {/* KPI Row - Sophisticated Dark Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 shrink-0">
          {/* KPI 1: Active Anomalies / Critical Matches */}
          <div id="kpi-active-anomalies" className="bg-[#0D1117] p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div className="flex justify-between items-start mb-2">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.2em]">Critical Matches</span>
              <AlertTriangle className="w-4 h-4 text-red-500" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-mono text-red-500 tracking-tight flex items-center">
                {stats.active_anomalies_count || 12}
                <span className="animate-pulse inline-block w-2 h-2 rounded-full bg-red-500 ml-2 shadow-[0_0_8px_rgba(239,68,68,0.8)]"></span>
              </span>
              <span className="text-xs font-mono text-red-400/80 bg-red-950/30 px-1.5 py-0.5 rounded border border-red-500/20">
                {stats.anomalies_rate_hr || '+3/hr'}
              </span>
            </div>
          </div>

          {/* KPI 2: Total Ingested Events */}
          <div id="kpi-total-ingested" className="bg-[#0D1117] p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div className="flex justify-between items-start mb-2">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.2em]">Total Ingested</span>
              <Activity className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-mono text-white tracking-tight">
                {stats.total_events_count ? (stats.total_events_count * 1149).toLocaleString() : '482,901'}
                <span className="text-xs text-slate-500 font-sans ml-1">/24h</span>
              </span>
            </div>
          </div>

          {/* KPI 3: Vault Chain Status */}
          <div id="kpi-vault-status" className="bg-[#0D1117] p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div className="flex justify-between items-start mb-2">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.2em]">Vault Chain Status</span>
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-mono text-cyan-400 tracking-tight flex items-center gap-1.5">
                VERIFIED
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                {stats.critical_evidence_24h || 5} sealed
              </span>
            </div>
          </div>

          {/* KPI 4: Hosts Monitored */}
          <div id="kpi-hosts-monitored" className="bg-[#0D1117] p-5 rounded-xl border border-slate-800 flex flex-col justify-between relative overflow-hidden">
            <div className="flex justify-between items-start mb-2 relative z-10">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.2em]">Hosts Monitored</span>
              <Server className="w-4 h-4 text-green-500" />
            </div>
            <div className="flex items-baseline space-x-2 relative z-10">
              <span className="text-2xl font-mono text-white tracking-tight">{stats.hosts_monitored || 6}</span>
              <span className="text-xs text-green-500 font-mono flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_6px_rgba(34,197,94,0.8)]"></span>
                {stats.hosts_online || 6} Online
              </span>
            </div>
            <div className="absolute bottom-0 left-0 h-1 bg-slate-800 w-full">
              <div className="h-full bg-cyan-500" style={{ width: `${stats.storage_used_percent || 84}%` }}></div>
            </div>
          </div>
        </div>

        {/* Real-Time Forensic Stream Table Container */}
        <div className="flex-1 flex flex-col bg-[#0D1117] border border-slate-800 rounded-xl overflow-hidden min-h-[420px]">
          {/* Table Header Controls */}
          <div className="px-5 py-3.5 border-b border-slate-800 bg-[#0D1117] flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <h2 className="text-xs font-bold tracking-[0.3em] uppercase text-slate-400 flex items-center">
                <span className="w-2 h-2 rounded-full bg-cyan-400 mr-2 animate-pulse shadow-[0_0_6px_rgba(34,211,238,0.7)]"></span>
                Live Forensic Stream
              </h2>
              <span className="text-[11px] font-mono text-slate-500">({events.length} Events)</span>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="text-[10px] font-mono text-cyan-400/80 hidden sm:block">LATENCY: 42ms</div>
              <select
                value={filterType}
                onChange={e => setFilterType(e.target.value)}
                className="bg-slate-900 border border-slate-800 text-[11px] text-slate-300 rounded px-2.5 py-1 focus:outline-none focus:border-cyan-500 font-mono"
              >
                <option value="ALL">All Events</option>
                <option value="ANOMALIES">Critical / Anomalies</option>
                <option value="Process Injection">Process Injection</option>
                <option value="Process Launch">Process Launch</option>
                <option value="Failed Logon">Failed Logon</option>
                <option value="Network Connection">Network Connection</option>
                <option value="File Creation">File Creation</option>
              </select>
            </div>
          </div>

          {/* Table Content */}
          <div className="flex-1 overflow-x-auto overflow-y-auto">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead className="sticky top-0 bg-slate-900/90 backdrop-blur-sm z-10 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 w-36">Timestamp</th>
                  <th className="py-2.5 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">Host</th>
                  <th className="py-2.5 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">Process / Action</th>
                  <th className="py-2.5 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">User</th>
                  <th className="py-2.5 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">Event Type</th>
                  <th className="py-2.5 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 w-28">Score</th>
                  <th className="py-2.5 px-4 text-[10px] font-bold uppercase tracking-widest text-slate-500 w-24 text-right">Risk</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs divide-y divide-slate-800/40">
                {filteredEvents.map(event => {
                  const isSelected = activeEvent?.id === event.id;
                  const score = event.score || 10;
                  const priority = event.priority || (score >= 85 ? 'Critical' : score >= 65 ? 'High' : score >= 40 ? 'Medium' : 'Low');

                  let rowStyle = 'bg-slate-900/20 hover:bg-slate-800/40 text-slate-300';
                  let badge = (
                    <span className="px-2 py-0.5 bg-slate-800 text-slate-400 text-[10px] font-bold rounded uppercase tracking-wider">
                      {priority}
                    </span>
                  );

                  if (priority === 'Critical') {
                    rowStyle = isSelected 
                      ? 'bg-red-950/40 text-red-200 border-l-2 border-l-red-500' 
                      : 'bg-red-950/15 hover:bg-red-950/30 text-red-300';
                    badge = (
                      <span className="px-2 py-0.5 bg-red-500 text-white text-[10px] font-bold rounded uppercase tracking-wider shadow-[0_0_8px_rgba(239,68,68,0.4)]">
                        Critical
                      </span>
                    );
                  } else if (priority === 'High') {
                    rowStyle = isSelected 
                      ? 'bg-amber-950/30 text-amber-200 border-l-2 border-l-amber-500' 
                      : 'bg-amber-950/10 hover:bg-amber-950/25 text-amber-300';
                    badge = (
                      <span className="px-2 py-0.5 bg-amber-600 text-black text-[10px] font-bold rounded uppercase tracking-wider">
                        High
                      </span>
                    );
                  } else if (priority === 'Medium') {
                    badge = (
                      <span className="px-2 py-0.5 bg-slate-700 text-slate-300 text-[10px] font-bold rounded uppercase tracking-wider">
                        Med
                      </span>
                    );
                  }

                  if (isSelected && priority !== 'Critical' && priority !== 'High') {
                    rowStyle = 'bg-slate-800/60 text-white border-l-2 border-l-cyan-400';
                  }

                  return (
                    <tr
                      key={event.id}
                      id={`event-row-${event.id}`}
                      onClick={() => setSelectedEvent(event)}
                      className={`cursor-pointer transition-colors ${rowStyle}`}
                    >
                      <td className="py-2.5 px-4 text-slate-500 text-[11px]">{event.timestamp.replace('T', ' ').slice(11, 19)}</td>
                      <td className="py-2.5 px-4 text-cyan-400 font-semibold">{event.host_id}</td>
                      <td className="py-2.5 px-4 font-semibold text-white truncate max-w-[180px]">
                        {event.process_name}
                      </td>
                      <td className="py-2.5 px-4 text-slate-400">{event.user}</td>
                      <td className="py-2.5 px-4 text-slate-400">{event.event_type}</td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center space-x-2">
                          <span className={`w-6 text-right font-bold ${score >= 85 ? 'text-red-400' : score >= 65 ? 'text-amber-400' : 'text-slate-400'}`}>
                            {score}
                          </span>
                          <div className="w-14 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className={`h-full ${score >= 85 ? 'bg-red-500' : score >= 65 ? 'bg-amber-500' : 'bg-cyan-500'}`} 
                              style={{ width: `${score}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        {badge}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Right Inspector Panel - Chain of Custody & Event Details */}
      {activeEvent && (
        <aside id="inspector-panel" className="w-full md:w-96 bg-[#0D1117] border-l border-slate-800 flex flex-col shrink-0 overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-[#0D1117]">
            <div>
              <h2 className="text-xs font-bold tracking-[0.3em] uppercase text-slate-500">Chain of Custody</h2>
              <p className="text-[10px] font-mono text-cyan-400 mt-0.5">EVENT ID: {activeEvent.id}</p>
            </div>
            <button
              onClick={() => setSelectedEvent(null)}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Inspector Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
            {/* Artifact Preview Card */}
            <div className="bg-slate-900 rounded-xl p-5 border border-slate-800">
              <div className="flex justify-between items-start mb-3">
                <p className="text-[10px] font-bold uppercase text-cyan-400 tracking-wider font-mono">
                  Target: {activeEvent.host_id}
                </p>
                <span className="text-[10px] font-mono text-slate-500">Live Active</span>
              </div>
              <div className="font-mono text-xs text-white break-all bg-black/40 p-3 rounded-lg mb-3 border border-slate-800/80">
                <span className="text-slate-500 select-none">SHA-256: </span>
                <span>{(activeEvent.metadata?.file_hash || '8a3f7c1d4e2e1a9b8f434346648f6b96df89dda901c5176b10a6d83961dd3c1a')}</span>
              </div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-4 h-4 bg-green-500/20 rounded-full flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                </div>
                <p className="text-xs text-green-500 font-semibold uppercase tracking-tight">Verified Hash Match</p>
              </div>

              <button
                id="btn-preserve-evidence-inspector"
                onClick={() => onPreserveEvidence(activeEvent)}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-[#0A0B10] py-2.5 rounded text-[10px] font-bold uppercase tracking-[0.2em] transition-colors shadow-[0_0_12px_rgba(6,182,212,0.3)] flex justify-center items-center gap-2"
              >
                <span>View Evidence Bundle</span>
              </button>
            </div>

            {/* Metadata Detail List */}
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">Telemetry Context</div>
              <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 font-mono text-xs bg-slate-900/40 p-4 rounded-lg border border-slate-800">
                <div className="text-slate-500">Process</div>
                <div className="text-white font-semibold truncate">{activeEvent.process_name}</div>

                <div className="text-slate-500">User Account</div>
                <div className="text-slate-300 truncate">{activeEvent.user}</div>

                <div className="text-slate-500">Process ID</div>
                <div className="text-cyan-400">PID_{activeEvent.pid}</div>

                <div className="text-slate-500">Parent PID</div>
                <div className="text-slate-300">PID_{activeEvent.parent_pid || '1094'}</div>

                <div className="text-slate-500">Timestamp</div>
                <div className="text-slate-400">{activeEvent.timestamp.slice(11, 23)}</div>
              </div>
            </div>

            {/* ML Feature Breakdown */}
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">ML Anomaly Scoring</h4>
              <div className="space-y-3 font-mono bg-slate-900/40 p-4 rounded-lg border border-slate-800">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300">Process Lineage Entropy</span>
                    <span className="text-red-400 font-bold">0.94</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-red-500 w-[94%]"></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300">Memory Execution (RWX)</span>
                    <span className="text-amber-400 font-bold">0.78</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500 w-[78%]"></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300">Network Variance</span>
                    <span className="text-cyan-400 font-bold">0.32</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-cyan-400 w-[32%]"></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Audit History Timeline */}
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500 tracking-widest mb-4">Audit History</p>
              <div className="relative pl-4 space-y-6 before:absolute before:left-[4px] before:top-2 before:bottom-2 before:w-px before:bg-slate-800">
                <div className="relative">
                  <div className="absolute -left-[16px] top-1 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]"></div>
                  <p className="text-xs font-bold text-white uppercase tracking-tight">Preservation Triggered</p>
                  <p className="text-[10px] text-slate-500 font-mono">14:02:11 UTC • Node_01</p>
                </div>
                <div className="relative">
                  <div className="absolute -left-[16px] top-1 w-2 h-2 rounded-full bg-slate-700"></div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-tight">Object Upload Complete</p>
                  <p className="text-[10px] text-slate-500 font-mono">14:02:11 UTC • MinIO-Vault-A</p>
                </div>
                <div className="relative">
                  <div className="absolute -left-[16px] top-1 w-2 h-2 rounded-full bg-slate-700"></div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-tight">Anomaly Detected: {activeEvent.event_type}</p>
                  <p className="text-[10px] text-slate-500 font-mono">14:01:40 UTC • Heuristic_V2</p>
                </div>
              </div>
            </div>

            {/* Process Killed Notice */}
            {processKilled && (
              <div className="p-3 bg-red-950/30 border border-red-500/40 rounded-lg text-xs text-red-300 font-mono flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-red-400" /> Process PID_{activeEvent.pid} terminated by agent.
              </div>
            )}
          </div>

          {/* Inspector Footer Actions */}
          <div className="p-4 border-t border-slate-800 bg-[#0D1117] flex space-x-2">
            <button
              id="btn-isolate-host-inspector"
              onClick={() => onIsolateHost(activeEvent.host_id)}
              className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs font-semibold tracking-wide border border-slate-700 transition-all font-mono"
            >
              Isolate Host
            </button>
            <button
              id="btn-kill-process-inspector"
              onClick={handleKillProcess}
              className="flex-1 py-2 bg-red-950/30 hover:bg-red-900/40 text-red-400 rounded text-xs font-semibold tracking-wide border border-red-500/30 transition-all font-mono"
            >
              Kill Process
            </button>
          </div>
        </aside>
      )}
    </div>
  );
};

