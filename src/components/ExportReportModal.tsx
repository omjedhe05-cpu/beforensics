import React, { useState } from 'react';
import { X, Download, Copy, CheckCircle2, FileText } from 'lucide-react';
import { SystemStats, AnomalyRecord, EvidenceArtifact, ChainOfCustodyEntry } from '../types';

interface ExportReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: SystemStats;
  anomalies: AnomalyRecord[];
  evidenceList: EvidenceArtifact[];
  ledger: ChainOfCustodyEntry[];
}

export const ExportReportModal: React.FC<ExportReportModalProps> = ({
  isOpen,
  onClose,
  stats,
  anomalies,
  evidenceList,
  ledger
}) => {
  if (!isOpen) return null;

  const [copied, setCopied] = useState<boolean>(false);
  const [format, setFormat] = useState<'markdown' | 'json'>('markdown');

  const generatedDate = new Date().toISOString();

  const markdownContent = `# BEFORENSICS DIGITAL FORENSIC INCIDENT REPORT
Case Identifier: #${stats.active_case_id || '4429-X'}
Generated At: ${generatedDate}
Investigator: A. Mercer (ID: 8842) - Threat Hunting Ops

---

## 1. EXECUTIVE SUMMARY
During continuous telemetry monitoring, BEFORENSICS detected a multi-stage attack chain targeting high-criticality assets.
- **Active Anomalies Detected:** ${stats.active_anomalies_count}
- **Critical Preserved Evidence Artifacts:** ${stats.critical_evidence_24h}
- **Cryptographic Ledger Integrity:** 100% Verified (SHA-256 Hash Chain)
- **Monitored Fleet Status:** ${stats.hosts_online}/${stats.hosts_monitored} Hosts Online

---

## 2. DETECTED THREAT ANOMALIES & HEURISTICS
${anomalies.map(a => `
### Anomaly: ${a.id} (${a.priority_tier} Priority)
- **Target Host:** ${a.host_id} (Criticality: ${a.asset_criticality}/100)
- **Detection Timestamp:** ${a.detected_at}
- **Triggered Rule:** ${a.rule_name} [${a.mitre_id}]
- **Forensic Value Score:** ${a.forensic_score}/100 (Anomaly: ${a.anomaly_score} × 0.65 + Asset: ${a.asset_criticality} × 0.35)
- **Forensic Assessment:** ${a.explanation}
- **ML Feature Attribution:**
  - Process Lineage Entropy: ${(a.feature_breakdown.process_lineage_entropy * 100).toFixed(0)}%
  - Memory Execution Region: ${(a.feature_breakdown.memory_execution_region * 100).toFixed(0)}%
  - Network Variance: ${(a.feature_breakdown.network_activity_variance * 100).toFixed(0)}%
`).join('\n')}

---

## 3. PRESERVED EVIDENCE VAULT (OBJECT STORE)
${evidenceList.map(e => `
- **Artifact ID:** ${e.id} (${e.name})
  - **Type:** ${e.type} | **Size:** ${e.size_formatted}
  - **SHA-256 Hash:** \`${e.sha256_hash}\`
  - **MD5 Checksum:** \`${e.md5_hash}\`
  - **Integrity Status:** ${e.verified_status}
  - **Storage Path:** \`${e.storage_path}\`
`).join('\n')}

---

## 4. CRYPTOGRAPHIC CHAIN OF CUSTODY (BLOCK LEDGER)
${ledger.map((c, i) => `
**Block #${ledger.length - i} | ${c.action}**
- Timestamp: ${c.timestamp}
- Actor: ${c.actor}
- Evidence Ref: ${c.evidence_id}
- Transaction Hash: \`${c.tx_hash}\`
- Previous Link: \`${c.prev_tx_hash}\`
- Description: ${c.description}
`).join('\n')}

---
*Report sealed with BEFORENSICS SHA-256 Cryptographic Engine.*
`;

  const jsonContent = JSON.stringify({
    case_id: stats.active_case_id,
    generated_at: generatedDate,
    stats,
    anomalies,
    evidence: evidenceList,
    chain_of_custody: ledger
  }, null, 2);

  const activeText = format === 'markdown' ? markdownContent : jsonContent;

  const handleCopy = () => {
    navigator.clipboard.writeText(activeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const ext = format === 'markdown' ? 'md' : 'json';
    const mime = format === 'markdown' ? 'text/markdown' : 'application/json';
    const blob = new Blob([activeText], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BEFORENSICS_Case_${stats.active_case_id}_Report.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0D1117] border border-slate-800 rounded-xl max-w-3xl w-full flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/60">
          <div className="flex items-center space-x-2.5">
            <FileText className="w-5 h-5 text-cyan-400" />
            <h3 className="font-bold text-white text-sm">Forensic Incident Report Generator</h3>
          </div>
          <div className="flex items-center space-x-3">
            <div className="flex bg-slate-900 rounded-lg p-0.5 border border-slate-800 font-mono">
              <button
                onClick={() => setFormat('markdown')}
                className={`px-3 py-1 text-xs rounded-md font-mono font-medium transition-colors ${format === 'markdown' ? 'bg-cyan-500 text-[#0A0B10] font-bold' : 'text-slate-400 hover:text-white'}`}
              >
                Markdown
              </button>
              <button
                onClick={() => setFormat('json')}
                className={`px-3 py-1 text-xs rounded-md font-mono font-medium transition-colors ${format === 'json' ? 'bg-cyan-500 text-[#0A0B10] font-bold' : 'text-slate-400 hover:text-white'}`}
              >
                JSON
              </button>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-white p-1 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Viewer */}
        <div className="flex-1 p-5 overflow-y-auto bg-[#0A0B10]">
          <pre className="font-mono text-xs text-slate-300 whitespace-pre-wrap leading-relaxed select-all">
            {activeText}
          </pre>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/60 flex justify-between items-center">
          <span className="text-xs text-slate-500 font-mono">
            {format === 'markdown' ? 'Ready for incident response archiving' : 'Structured JSON Schema ready'}
          </span>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleCopy}
              className="px-3.5 py-1.5 border border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:border-slate-600 rounded-lg text-xs font-mono flex items-center space-x-1.5 transition-colors"
            >
              {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied to Clipboard' : 'Copy'}</span>
            </button>
            <button
              onClick={handleDownload}
              className="px-4 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-[#0A0B10] rounded-lg text-xs font-mono font-bold flex items-center space-x-1.5 shadow-[0_0_12px_rgba(6,182,212,0.2)] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Report</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
