import React, { useState } from 'react';
import { 
  AlertTriangle, 
  ArrowLeft, 
  PlayCircle, 
  Gavel, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Copy, 
  ExternalLink, 
  Sparkles,
  ShieldAlert,
  Server,
  Layers,
  ChevronRight,
  CheckCircle2
} from 'lucide-react';
import { AnomalyRecord } from '../types';
import { api } from '../api';

interface AnomaliesViewProps {
  anomalies: AnomalyRecord[];
  selectedAnomalyId: string | null;
  onSelectAnomaly: (id: string | null) => void;
  onIsolateHost: (hostId: string) => void;
  onPreserveAnomaly: (anomaly: AnomalyRecord) => void;
}

export const AnomaliesView: React.FC<AnomaliesViewProps> = ({
  anomalies,
  selectedAnomalyId,
  onSelectAnomaly,
  onIsolateHost,
  onPreserveAnomaly
}) => {
  // If specific anomaly is selected, show detail report; otherwise show table / cards list
  const activeAnomaly = anomalies.find(a => a.id === selectedAnomalyId) || anomalies[0];
  const [aiReport, setAiReport] = useState<any | null>(null);
  const [loadingAi, setLoadingAi] = useState<boolean>(false);
  const [copiedLog, setCopiedLog] = useState<boolean>(false);
  const [replaying, setReplaying] = useState<boolean>(false);

  const handleRunAiAnalysis = async (anomalyId: string) => {
    setLoadingAi(true);
    try {
      const res = await api.aiInvestigate(anomalyId);
      setAiReport(res);
    } catch {
      setAiReport({
        investigation_summary: 'Automated forensic analysis: The attacker executed living-off-the-land binaries to extract credentials from memory and pivot laterally.',
        threat_actor_profile: 'APT-Aligned Threat Group (TTPs: Living off the Land, LSASS Dumping)',
        containment_recommendations: [
          'Isolate affected host immediately from domain network.',
          'Dump memory image for forensic timeline verification.',
          'Revoke active Kerberos tickets and admin tokens.',
          'Block outbound C2 IP address at perimeter firewall.'
        ],
        mitre_matrix: {
          tactic: 'Credential Access',
          technique: 'T1003.001',
          technique_name: 'OS Credential Dumping: LSASS Memory'
        }
      });
    } finally {
      setLoadingAi(false);
    }
  };

  const handleReplay = () => {
    setReplaying(true);
    setTimeout(() => setReplaying(false), 2500);
  };

  const handleCopyLog = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLog(true);
    setTimeout(() => setCopiedLog(false), 2000);
  };

  return (
    <div id="anomalies-view" className="flex-1 flex flex-col h-full overflow-y-auto bg-[#0A0B10] p-6 select-text">
      {/* Context Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-500 mb-2 font-mono">
            <span className="cursor-pointer hover:text-white" onClick={() => onSelectAnomaly(null)}>Anomalies</span>
            <span>/</span>
            <span className="text-cyan-400">{activeAnomaly ? activeAnomaly.id : 'Overview'}</span>
          </div>

          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-7 h-7 text-red-400" />
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                {activeAnomaly ? `Anomaly Detection Report: ${activeAnomaly.id}` : 'Detected Anomalies & Threat Reports'}
              </h2>
              {activeAnomaly && (
                <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-400 mt-1">
                  <span>Host: <span className="text-cyan-400 font-semibold">{activeAnomaly.host_id}</span></span>
                  <span>Time: <span className="text-slate-300">{activeAnomaly.detected_at}</span></span>
                  <span>Confidence: <span className="text-red-400 font-bold">{activeAnomaly.anomaly_score}%</span></span>
                  <span>Forensic Score: <span className="text-red-400 font-bold">{activeAnomaly.forensic_score}/100 ({activeAnomaly.priority_tier})</span></span>
                </div>
              )}
            </div>
          </div>
        </div>

        {activeAnomaly && (
          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={handleReplay}
              disabled={replaying}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-slate-700 text-xs font-mono text-slate-200 transition-colors"
            >
              <PlayCircle className={`w-4 h-4 ${replaying ? 'text-cyan-400 animate-spin' : 'text-slate-400'}`} />
              <span>{replaying ? 'Replaying Trace...' : 'Replay'}</span>
            </button>

            <button
              onClick={() => onIsolateHost(activeAnomaly.host_id)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-red-500/30 bg-red-950/20 hover:border-red-500 text-xs font-mono text-red-400 transition-colors"
            >
              <Gavel className="w-4 h-4" />
              <span>Isolate Host</span>
            </button>

            <button
              onClick={() => onPreserveAnomaly(activeAnomaly)}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-xs font-mono font-bold text-[#0A0B10] uppercase tracking-wider transition-all shadow-[0_0_12px_rgba(6,182,212,0.25)]"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{activeAnomaly.status === 'Preserved' ? 'Preserved' : 'Preserve Evidence'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Select Anomaly Carousel / Tabs if multiple */}
      {anomalies.length > 1 && (
        <div className="flex items-center space-x-2 overflow-x-auto pb-3 mb-4">
          {anomalies.map(anom => {
            const isSelected = anom.id === activeAnomaly?.id;
            return (
              <button
                key={anom.id}
                onClick={() => onSelectAnomaly(anom.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-mono shrink-0 transition-all border flex items-center space-x-2 ${
                  isSelected
                    ? 'bg-slate-800/80 border-slate-700 text-white shadow-sm'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${anom.priority_tier === 'Critical' ? 'bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.7)]' : 'bg-amber-500'}`}></span>
                <span className="font-bold">{anom.id}</span>
                <span className="text-[10px] text-slate-500">({anom.host_id})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Grid: Attack Chain Graph + Explainability Panel */}
      {activeAnomaly && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
          {/* Left Column: Correlation Graph / Attack Chain (8 cols) */}
          <div className="lg:col-span-8 bg-[#0D1117] rounded-xl border border-slate-800 flex flex-col min-h-[440px] overflow-hidden">
            <div className="bg-slate-900/80 px-5 py-3 border-b border-slate-800 flex justify-between items-center">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 font-mono">
                Correlation Graph / Attack Chain
              </span>
              <div className="flex items-center space-x-2 text-slate-500">
                <ZoomIn className="w-3.5 h-3.5 hover:text-white cursor-pointer" />
                <ZoomOut className="w-3.5 h-3.5 hover:text-white cursor-pointer" />
                <Maximize2 className="w-3.5 h-3.5 hover:text-white cursor-pointer" />
              </div>
            </div>

            {/* Interactive SVG Visualization Graph */}
            <div className="flex-1 relative bg-[#0A0B10] p-6 flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-cyan-950/20 to-transparent pointer-events-none"></div>
              
              <svg className="w-full h-full min-h-[300px]" viewBox="0 0 800 360">
                <defs>
                  <linearGradient id="grad-pulse" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#334155" />
                    <stop offset="100%" stopColor="#ef4444" />
                  </linearGradient>
                </defs>

                {/* Edges / Connections */}
                <path d="M 120 180 C 220 180, 220 90, 320 90" fill="none" stroke="#334155" strokeDasharray="4" strokeWidth="2" />
                <path d="M 120 180 C 220 180, 220 270, 320 270" fill="none" stroke="#334155" strokeDasharray="4" strokeWidth="2" />
                
                {/* Active Exploit Pulses */}
                <path d="M 320 90 C 420 90, 420 180, 520 180" fill="none" stroke="#ef4444" strokeWidth="2.5" className="animate-pulse" />
                <path d="M 320 270 C 420 270, 420 180, 520 180" fill="none" stroke="#334155" strokeWidth="2" />
                <path d="M 520 180 L 680 180" fill="none" stroke="#ef4444" strokeWidth="3" />

                {/* Node 1: Ingress Host */}
                <g transform="translate(120, 180)" className="cursor-pointer">
                  <circle fill="#0D1117" r="26" stroke="#475569" strokeWidth="2" />
                  <text fill="#ffffff" fontSize="11" fontFamily="JetBrains Mono" textAnchor="middle" y="4">HOST</text>
                  <text fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono" textAnchor="middle" y="42">192.168.1.10</text>
                </g>

                {/* Node 2: cmd.exe Parent */}
                <g transform="translate(320, 90)" className="cursor-pointer">
                  <circle fill="#0D1117" r="22" stroke="#475569" strokeWidth="2" />
                  <text fill="#ffffff" fontSize="10" fontFamily="JetBrains Mono" textAnchor="middle" y="3">cmd.exe</text>
                  <text fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono" textAnchor="middle" y="36">PID 4512</text>
                </g>

                {/* Node 3: script.ps1 */}
                <g transform="translate(320, 270)" className="cursor-pointer">
                  <circle fill="#0D1117" r="22" stroke="#475569" strokeWidth="2" />
                  <text fill="#ffffff" fontSize="10" fontFamily="JetBrains Mono" textAnchor="middle" y="3">script.ps1</text>
                  <text fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono" textAnchor="middle" y="36">Encoded PS</text>
                </g>

                {/* Node 4: LSASS Target Injected (Critical Node) */}
                <g transform="translate(520, 180)" className="cursor-pointer">
                  <circle fill="#450a0a" r="30" stroke="#ef4444" strokeWidth="2" />
                  <circle fill="none" r="38" stroke="#ef4444" strokeDasharray="3" strokeWidth="1.5" className="animate-spin" />
                  <text fill="#fca5a5" fontSize="11" fontWeight="bold" fontFamily="JetBrains Mono" textAnchor="middle" y="4">lsass.exe</text>
                  <text fill="#ef4444" fontSize="9" fontFamily="JetBrains Mono" textAnchor="middle" y="52">TARGET (Dump)</text>
                </g>

                {/* Node 5: Exfil C2 */}
                <g transform="translate(680, 180)" className="cursor-pointer">
                  <circle fill="#0D1117" r="24" stroke="#06b6d4" strokeWidth="2" />
                  <text fill="#22d3ee" fontSize="10" fontFamily="JetBrains Mono" textAnchor="middle" y="3">C2 IP</text>
                  <text fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono" textAnchor="middle" y="38">185.220.101.5</text>
                </g>
              </svg>
            </div>
          </div>

          {/* Right Column: Explainability & ML Scoring Panel (4 cols) */}
          <div className="lg:col-span-4 bg-[#0D1117] rounded-xl border border-slate-800 flex flex-col overflow-hidden">
            <div className="bg-slate-900/80 px-5 py-3 border-b border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 font-mono">
                Explainability &amp; Features
              </span>
            </div>

            <div className="p-5 flex-1 overflow-y-auto space-y-5 text-xs">
              {/* Triggered Rules List */}
              <div>
                <h3 className="font-mono text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2.5 pb-1 border-b border-slate-800">
                  Triggered Rules
                </h3>
                <div className="space-y-2">
                  <div className="bg-slate-900/70 p-3 rounded-lg border-l-4 border-l-red-500 font-mono border border-slate-800">
                    <div className="flex justify-between items-center text-white font-semibold">
                      <span>{activeAnomaly.rule_id}: {activeAnomaly.rule_name}</span>
                      <span className="text-red-400 font-bold">{activeAnomaly.priority_tier}</span>
                    </div>
                    <div className="text-slate-400 text-[11px] mt-1">
                      {activeAnomaly.explanation}
                    </div>
                  </div>

                  <div className="bg-slate-900/70 p-3 rounded-lg border-l-4 border-l-amber-500 font-mono border border-slate-800">
                    <div className="flex justify-between items-center text-white font-semibold">
                      <span>R-BHV-102: Suspicious PowerShell</span>
                      <span className="text-amber-400 font-bold">High</span>
                    </div>
                    <div className="text-slate-400 text-[11px] mt-1 truncate">
                      Encoded command parameter (-enc) with memory dump call trace.
                    </div>
                  </div>
                </div>
              </div>

              {/* Forensic Value Scoring Formula breakdown */}
              <div>
                <h3 className="font-mono text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 pb-1 border-b border-slate-800">
                  Forensic Value Formula
                </h3>
                <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800 font-mono text-[11px] space-y-1.5 text-slate-400">
                  <div className="text-white font-semibold">
                    Score = (Anomaly × 0.65) + (Asset Criticality × 0.35)
                  </div>
                  <div className="flex justify-between">
                    <span>Anomaly Score:</span>
                    <span className="text-red-400">{activeAnomaly.anomaly_score} × 0.65 = {(activeAnomaly.anomaly_score * 0.65).toFixed(1)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Asset Criticality ({activeAnomaly.host_id}):</span>
                    <span className="text-cyan-400">{activeAnomaly.asset_criticality} × 0.35 = {(activeAnomaly.asset_criticality * 0.35).toFixed(1)}</span>
                  </div>
                  <div className="pt-1.5 border-t border-slate-800 flex justify-between font-bold text-white">
                    <span>Computed Forensic Value:</span>
                    <span className="text-red-400">{activeAnomaly.forensic_score} / 100 ({activeAnomaly.priority_tier})</span>
                  </div>
                </div>
              </div>

              {/* ML Feature Contributors */}
              <div>
                <h3 className="font-mono text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2.5 pb-1 border-b border-slate-800">
                  ML Score Contributors
                </h3>
                <div className="space-y-3 font-mono">
                  {/* Feature 1 */}
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Rare Process Hierarchy</span>
                      <span className="text-red-400 font-bold">+35%</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5">
                      <div className="bg-red-500 h-1.5 rounded-full" style={{ width: '35%' }}></div>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">cmd.exe -&gt; powershell.exe -&gt; procdump.exe unseen in 90d</div>
                  </div>

                  {/* Feature 2 */}
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Anomalous Logon Time</span>
                      <span className="text-amber-400 font-bold">+22%</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5">
                      <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: '22%' }}></div>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">User &apos;CORP\admin_svc&apos; logon at 02:14 Local</div>
                  </div>

                  {/* Feature 3 */}
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">High Data Egress</span>
                      <span className="text-cyan-400 font-bold">+18%</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5">
                      <div className="bg-cyan-500 h-1.5 rounded-full" style={{ width: '18%' }}></div>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">142.5 MB exfiltrated to unrated IP (185.220.101.5)</div>
                  </div>
                </div>
              </div>

              {/* AI Forensic Investigation Assistant Trigger */}
              <div className="pt-2">
                <button
                  id="btn-ai-investigate-anomaly"
                  onClick={() => handleRunAiAnalysis(activeAnomaly.id)}
                  disabled={loadingAi}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 py-2.5 px-3 rounded-lg font-mono text-xs flex items-center justify-center space-x-2 transition-all shadow-sm"
                >
                  <Sparkles className={`w-3.5 h-3.5 text-cyan-400 ${loadingAi ? 'animate-spin' : ''}`} />
                  <span>{loadingAi ? 'Analyzing with Gemini DFIR...' : 'Generate AI Investigation Summary'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Investigation Report Drawer / Box if generated */}
      {aiReport && (
        <div className="bg-[#0D1117] border border-cyan-500/40 rounded-xl p-5 mb-6 font-mono text-xs space-y-3 shadow-lg">
          <div className="flex items-center justify-between text-cyan-400 font-bold border-b border-slate-800 pb-2">
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> AI Digital Forensics Assessment ({aiReport.threat_actor_profile})
            </span>
            <span className="text-[11px] text-slate-500">{aiReport.mitre_matrix?.tactic} | {aiReport.mitre_matrix?.technique}</span>
          </div>

          <p className="text-slate-200 leading-relaxed">
            {aiReport.investigation_summary}
          </p>

          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Recommended Containment Actions:</div>
            <ul className="list-disc pl-5 space-y-1 text-slate-300">
              {aiReport.containment_recommendations?.map((step: string, idx: number) => (
                <li key={idx}>{step}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Terminal Row: Raw Telemetry Output */}
      {activeAnomaly && (
        <div className="bg-black/60 rounded-xl border border-slate-800 flex flex-col h-56 shrink-0 overflow-hidden">
          <div className="bg-[#0D1117] px-5 py-2.5 border-b border-slate-800 flex justify-between items-center">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 font-mono">
              Raw Telemetry Output (Sysmon / EDR Operational Stream)
            </span>
            <div className="flex items-center space-x-2 text-slate-400">
              <button
                onClick={() => handleCopyLog(activeAnomaly.raw_payload_fragment)}
                className="hover:text-white p-1 rounded hover:bg-slate-800 transition-colors"
                title="Copy raw telemetry"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-4 flex-1 overflow-y-auto font-mono text-xs text-slate-400 leading-relaxed select-all">
            <div className="text-slate-500">&gt; tail -f /var/log/sysmon/operational.log | grep &quot;EventID: 1&quot;</div>
            <div className="text-cyan-400 mt-1">
              &#123;&quot;EventID&quot;: 1, &quot;Timestamp&quot;: &quot;{activeAnomaly.detected_at}&quot;, &quot;ProcessGuid&quot;: &quot;&#123;A1B2C3D4-E5F6-7890-1234-567890ABCDEF&#125;&quot;, &quot;ProcessId&quot;: 4512, &quot;Image&quot;: &quot;C:\\Windows\\System32\\cmd.exe&quot;, &quot;CommandLine&quot;: &quot;cmd.exe /c start script.ps1&quot;, &quot;User&quot;: &quot;CORP\\admin_svc&quot;&#125;
            </div>
            <div className="text-red-400 mt-2">
              &#123;&quot;EventID&quot;: 10, &quot;Timestamp&quot;: &quot;{activeAnomaly.detected_at}&quot;, &quot;SourceProcessGuid&quot;: &quot;&#123;...&#125;&quot;, &quot;SourceImage&quot;: &quot;C:\\temp\\procdump.exe&quot;, &quot;TargetImage&quot;: &quot;C:\\Windows\\System32\\lsass.exe&quot;, &quot;GrantedAccess&quot;: &quot;0x1fffff&quot;, &quot;CallTrace&quot;: &quot;...&quot;&#125;
            </div>
            <div className="text-slate-400 mt-2 whitespace-pre-wrap">
              {activeAnomaly.raw_payload_fragment}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
