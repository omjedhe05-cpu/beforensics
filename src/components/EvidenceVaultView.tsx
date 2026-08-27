import React, { useState } from 'react';
import { 
  Archive, 
  Cpu, 
  FileText, 
  Wifi, 
  ListOrdered, 
  CheckCircle2, 
  AlertOctagon, 
  Download, 
  ShieldCheck, 
  Link2, 
  Copy, 
  Filter, 
  RefreshCw,
  Bug
} from 'lucide-react';
import { EvidenceArtifact, ChainOfCustodyEntry } from '../types';
import { api } from '../api';

interface EvidenceVaultViewProps {
  evidenceList: EvidenceArtifact[];
  selectedEvidenceId: string | null;
  setSelectedEvidenceId: (id: string) => void;
  onRefresh: () => void;
}

export const EvidenceVaultView: React.FC<EvidenceVaultViewProps> = ({
  evidenceList,
  selectedEvidenceId,
  setSelectedEvidenceId,
  onRefresh
}) => {
  const activeArtifact = evidenceList.find(e => e.id === selectedEvidenceId) || evidenceList[0];
  const [verifying, setVerifying] = useState<boolean>(false);
  const [verificationResult, setVerificationResult] = useState<any | null>(null);
  const [copiedSha, setCopiedSha] = useState<boolean>(false);
  const [copiedMd5, setCopiedMd5] = useState<boolean>(false);
  const [tampering, setTampering] = useState<boolean>(false);

  const handleVerify = async (id: string) => {
    setVerifying(true);
    try {
      const res = await api.verifyEvidence(id);
      setVerificationResult(res);
      onRefresh();
    } catch (err: any) {
      alert('Verification request failed: ' + err.message);
    } finally {
      setVerifying(false);
    }
  };

  const handleSimulateTamper = async (id: string) => {
    setTampering(true);
    try {
      await api.tamperEvidence(id);
      // Run verify immediately to show the violation
      await handleVerify(id);
    } finally {
      setTampering(false);
    }
  };

  const handleRestore = async (id: string) => {
    setTampering(true);
    try {
      await api.restoreEvidence(id);
      await handleVerify(id);
    } finally {
      setTampering(false);
    }
  };

  const handleDownload = (artifact: EvidenceArtifact) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(artifact.content_json || JSON.stringify(artifact, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${artifact.id}_${artifact.name}`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleCopy = (text: string, type: 'sha' | 'md5') => {
    navigator.clipboard.writeText(text);
    if (type === 'sha') {
      setCopiedSha(true);
      setTimeout(() => setCopiedSha(false), 2000);
    } else {
      setCopiedMd5(true);
      setTimeout(() => setCopiedMd5(false), 2000);
    }
  };

  const getTypeIcon = (type: EvidenceArtifact['type']) => {
    switch (type) {
      case 'Memory Dump':
        return <Cpu className="w-4 h-4 text-[#3081f7]" title="Memory Dump" />;
      case 'File':
        return <FileText className="w-4 h-4 text-[#c6c6cb]" title="File" />;
      case 'PCAP':
        return <Wifi className="w-4 h-4 text-[#8f9095]" title="Network PCAP" />;
      case 'Log File':
      default:
        return <ListOrdered className="w-4 h-4 text-[#8f9095]" title="Log File" />;
    }
  };

  return (
    <div id="evidence-vault-view" className="flex-1 flex flex-col md:flex-row overflow-hidden bg-[#0A0B10]">
      {/* Left / Center Table Panel */}
      <div className="flex-1 flex flex-col p-6 overflow-y-auto min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 shrink-0 pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2.5 tracking-tight">
              <Archive className="w-7 h-7 text-cyan-400" />
              <span>Evidence Vault</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1 font-mono">
              Preserved artifacts for Case #4429-X. Cryptographic SHA-256 integrity verification active.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onRefresh}
              className="p-2 border border-slate-800 bg-slate-900 rounded-lg text-slate-400 hover:text-white hover:border-slate-700 transition-colors"
              title="Refresh Vault"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-[#0D1117] border border-slate-800 rounded-xl overflow-hidden flex flex-col min-h-[450px]">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead className="bg-slate-900/90 backdrop-blur-sm sticky top-0 z-10 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 w-12 text-center">Type</th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Artifact ID / Name</th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">SHA-256 Hash</th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Capture Timestamp (UTC)</th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Priority</th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs divide-y divide-slate-800/40">
                {evidenceList.map(artifact => {
                  const isSelected = activeArtifact?.id === artifact.id;
                  let priorityBadge = (
                    <span className="px-2 py-0.5 bg-slate-800 text-slate-400 text-[10px] font-bold rounded uppercase tracking-wider">
                      {artifact.priority}
                    </span>
                  );
                  if (artifact.priority === 'Critical') {
                    priorityBadge = (
                      <span className="px-2 py-0.5 bg-red-500 text-white text-[10px] font-bold rounded uppercase tracking-wider shadow-[0_0_8px_rgba(239,68,68,0.4)]">
                        Critical
                      </span>
                    );
                  } else if (artifact.priority === 'High') {
                    priorityBadge = (
                      <span className="px-2 py-0.5 bg-amber-600 text-black text-[10px] font-bold rounded uppercase tracking-wider">
                        High
                      </span>
                    );
                  } else if (artifact.priority === 'Medium') {
                    priorityBadge = (
                      <span className="px-2 py-0.5 bg-slate-700 text-slate-300 text-[10px] font-bold rounded uppercase tracking-wider">
                        Med
                      </span>
                    );
                  }

                  return (
                    <tr
                      key={artifact.id}
                      id={`evidence-row-${artifact.id}`}
                      onClick={() => setSelectedEvidenceId(artifact.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-slate-800/60 border-l-2 border-l-cyan-400 text-white'
                          : 'hover:bg-slate-800/30 text-slate-300 border-l-2 border-l-transparent'
                      }`}
                    >
                      <td className="px-4 py-3 text-center">{getTypeIcon(artifact.type)}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">{artifact.id}</div>
                        <div className="text-[11px] text-slate-500">{artifact.name}</div>
                      </td>
                      <td className="px-4 py-3 text-cyan-400">
                        {artifact.sha256_hash.slice(0, 8)}...{artifact.sha256_hash.slice(-4)}
                      </td>
                      <td className="px-4 py-3 text-slate-400">{artifact.capture_timestamp}</td>
                      <td className="px-4 py-3">
                        {priorityBadge}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleVerify(artifact.id);
                          }}
                          className="bg-slate-900 border border-slate-700 text-slate-300 hover:border-cyan-500 hover:text-cyan-400 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded transition-colors"
                        >
                          Verify Integrity
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-900/60 border-t border-slate-800 px-5 py-2.5 text-[11px] text-slate-500 flex justify-between items-center">
            <span>Showing {evidenceList.length} preserved artifacts</span>
            <span className="font-mono text-green-400 flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" /> Immutable Store Ready
            </span>
          </div>
        </div>
      </div>

      {/* Right Detail / Inspector Panel */}
      {activeArtifact && (
        <aside id="evidence-detail-panel" className="w-full md:w-[420px] bg-[#0D1117] border-l border-slate-800 flex flex-col shrink-0 overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/50">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400 mb-1">Artifact Details</div>
            <h3 className="text-lg font-bold text-white font-mono">{activeArtifact.id}</h3>
            <p className="text-xs font-mono text-slate-400 mt-0.5">{activeArtifact.name}</p>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {/* Meta Grid */}
            <div className="grid grid-cols-2 gap-4 font-mono">
              <div>
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Size</div>
                <div className="text-sm font-semibold text-white">{activeArtifact.size_formatted}</div>
              </div>

              <div>
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Status</div>
                <div className="flex items-center gap-1.5">
                  {activeArtifact.verified_status === 'Verified Intact' ? (
                    <span className="text-green-400 flex items-center gap-1 font-bold">
                      <CheckCircle2 className="w-4 h-4" /> Verified Intact
                    </span>
                  ) : (
                    <span className="text-red-400 flex items-center gap-1 font-bold">
                      <AlertOctagon className="w-4 h-4" /> TAMPER DETECTED
                    </span>
                  )}
                </div>
              </div>

              {/* MD5 */}
              <div className="col-span-2">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">MD5 Checksum</span>
                  {copiedMd5 && <span className="text-[10px] text-green-400">Copied!</span>}
                </div>
                <div
                  onClick={() => handleCopy(activeArtifact.md5_hash, 'md5')}
                  className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 break-all select-all cursor-pointer hover:border-cyan-500 transition-colors"
                >
                  {activeArtifact.md5_hash}
                </div>
              </div>

              {/* SHA-256 */}
              <div className="col-span-2">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">SHA-256 Hash</span>
                  {copiedSha && <span className="text-[10px] text-green-400">Copied!</span>}
                </div>
                <div
                  onClick={() => handleCopy(activeArtifact.sha256_hash, 'sha')}
                  className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-cyan-400 break-all select-all cursor-pointer hover:border-cyan-500 transition-colors font-mono"
                >
                  {activeArtifact.sha256_hash}
                </div>
              </div>
            </div>

            {/* Live Verification Diagnostic Alert if tested */}
            {verificationResult && (
              <div className={`p-3.5 rounded-lg border font-mono text-xs ${
                verificationResult.verified 
                  ? 'bg-green-500/10 border-green-500/30 text-green-400' 
                  : 'bg-red-500/10 border-red-500/40 text-red-400'
              }`}>
                <div className="font-bold flex items-center gap-1.5 mb-1">
                  {verificationResult.verified ? <CheckCircle2 className="w-4 h-4" /> : <AlertOctagon className="w-4 h-4" />}
                  {verificationResult.status}
                </div>
                <div className="text-[11px] text-slate-300 space-y-0.5">
                  <div>Stored SHA: {verificationResult.expected_sha256.slice(0, 20)}...</div>
                  <div>Recomputed: {verificationResult.computed_sha256.slice(0, 20)}...</div>
                </div>
              </div>
            )}

            <div className="w-full h-px bg-slate-800"></div>

            {/* Chain of Custody Timeline */}
            <div>
              <h4 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-cyan-400" />
                <span>Chain of Custody</span>
              </h4>

              <div className="relative pl-5 space-y-5 before:absolute before:inset-y-0 before:left-[9px] before:w-px before:bg-slate-800">
                {/* Event 1: System Integrity Check */}
                <div className="relative">
                  <div className="absolute -left-5 w-2.5 h-2.5 rounded-full bg-[#0D1117] border-2 border-cyan-400 top-1"></div>
                  <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 font-mono">
                    <div className="flex justify-between items-start mb-1 text-[11px]">
                      <span className="text-cyan-400 font-semibold">System Integrity Check</span>
                      <span className="text-slate-500">14:55:02 UTC</span>
                    </div>
                    <p className="text-slate-300 text-xs">Automated scheduled hash verification. Hash matches original acquisition record.</p>
                    <div className="mt-2 text-[10px] text-slate-500 flex items-center gap-1">
                      <span>Tx: <span className="text-cyan-300 hover:underline cursor-pointer">0x8a9b...c3d4</span></span>
                    </div>
                  </div>
                </div>

                {/* Event 2: Access Granted */}
                <div className="relative">
                  <div className="absolute -left-5 w-2.5 h-2.5 rounded-full bg-[#0D1117] border-2 border-slate-600 top-1"></div>
                  <div className="bg-slate-900/40 border border-slate-800/80 rounded-lg p-3 font-mono">
                    <div className="flex justify-between items-start mb-1 text-[11px]">
                      <span className="text-white font-semibold">Access Granted (Read-Only)</span>
                      <span className="text-slate-500">14:30:15 UTC</span>
                    </div>
                    <p className="text-slate-400 text-xs">Analyst A. Mercer (ID: 8842) viewed artifact metadata.</p>
                    <div className="mt-2 text-[10px] text-slate-500 flex items-center gap-1">
                      <span>Tx: <span className="text-cyan-300 hover:underline cursor-pointer">0x7f2e...9a1b</span></span>
                    </div>
                  </div>
                </div>

                {/* Event 3: Acquisition Completed (Genesis) */}
                <div className="relative">
                  <div className="absolute -left-5 w-2.5 h-2.5 rounded-full bg-[#0D1117] border-2 border-cyan-500 top-1"></div>
                  <div className="bg-slate-900/70 border border-cyan-500/30 rounded-lg p-3 relative overflow-hidden font-mono">
                    <div className="absolute top-0 left-0 w-1 h-full bg-cyan-500"></div>
                    <div className="flex justify-between items-start mb-1 text-[11px]">
                      <span className="text-white font-semibold">Acquisition Completed</span>
                      <span className="text-slate-500">14:22:01 UTC</span>
                    </div>
                    <p className="text-slate-300 text-xs">Memory dumped from endpoint {activeArtifact.host_id} via Agent v4.2. File sealed and hashed.</p>
                    <div className="mt-2 text-[10px] text-slate-500 flex items-center gap-1">
                      <span>Tx: <span className="text-cyan-300 hover:underline cursor-pointer">Genesis Block</span></span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Forensics Lab Tamper Sandbox Test */}
            <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-lg space-y-2 font-mono">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Bug className="w-3.5 h-3.5 text-amber-400" /> Forensics Lab: Tamper Test Sandbox
              </div>
              <p className="text-[11px] text-slate-500">
                Modify 1 byte in MinIO object storage to test cryptographic mismatch detection:
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => handleSimulateTamper(activeArtifact.id)}
                  disabled={tampering}
                  className="flex-1 bg-red-950/40 hover:bg-red-900/50 text-red-400 border border-red-500/30 text-[11px] py-1.5 rounded-lg transition-colors font-mono"
                >
                  Simulate Tamper
                </button>
                <button
                  onClick={() => handleRestore(activeArtifact.id)}
                  disabled={tampering}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-[11px] py-1.5 rounded-lg transition-colors font-mono"
                >
                  Restore Genuine
                </button>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex gap-3">
            <button
              onClick={() => handleDownload(activeArtifact)}
              className="flex-1 bg-slate-900 border border-slate-700 text-slate-200 hover:border-slate-600 hover:text-white font-semibold text-xs py-2 rounded-lg transition-colors flex justify-center items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download</span>
            </button>

            <button
              onClick={() => handleVerify(activeArtifact.id)}
              disabled={verifying}
              className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-[#0A0B10] font-bold uppercase tracking-wider text-xs py-2 rounded-lg transition-all flex justify-center items-center gap-2 shadow-[0_0_12px_rgba(6,182,212,0.25)]"
            >
              <ShieldCheck className={`w-4 h-4 ${verifying ? 'animate-spin' : ''}`} />
              <span>{verifying ? 'Verifying...' : 'Verify Now'}</span>
            </button>
          </div>
        </aside>
      )}
    </div>
  );
};
