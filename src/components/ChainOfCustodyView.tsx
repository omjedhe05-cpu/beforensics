import React, { useState } from 'react';
import { Link2, ShieldCheck, CheckCircle2, AlertOctagon, Lock, Copy, Hash, User, Clock } from 'lucide-react';
import { ChainOfCustodyEntry } from '../types';

interface ChainOfCustodyViewProps {
  ledger: ChainOfCustodyEntry[];
  chainValid: boolean;
  onRefresh: () => void;
}

export const ChainOfCustodyView: React.FC<ChainOfCustodyViewProps> = ({
  ledger,
  chainValid,
  onRefresh
}) => {
  const [copiedTx, setCopiedTx] = useState<string | null>(null);

  const handleCopy = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedTx(hash);
    setTimeout(() => setCopiedTx(null), 1500);
  };

  return (
    <div id="chain-of-custody-view" className="flex-1 flex flex-col overflow-y-auto bg-[#0A0B10] p-6 select-text">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5 tracking-tight">
            <Link2 className="w-7 h-7 text-cyan-400" />
            <span>Cryptographic Chain of Custody</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-mono">
            Tamper-evident, hash-chained ledger verifying the lifecycle of all preserved digital artifacts.
          </p>
        </div>

        {/* Global Chain Status Badge */}
        <div className="flex items-center space-x-3">
          <div className={`px-3.5 py-1.5 rounded-lg border flex items-center space-x-2 font-mono text-xs ${
            chainValid
              ? 'bg-green-500/10 border-green-500/30 text-green-400'
              : 'bg-red-500/10 border-red-500/40 text-red-400'
          }`}>
            {chainValid ? <CheckCircle2 className="w-4 h-4" /> : <AlertOctagon className="w-4 h-4" />}
            <span className="font-bold">{chainValid ? 'LEDGER INTEGRITY: 100% VERIFIED' : 'INTEGRITY COMPROMISED'}</span>
          </div>
        </div>
      </div>

      {/* Chain Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-[#0D1117] p-5 rounded-xl border border-slate-800">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Total Cryptographic Blocks</div>
          <div className="text-2xl font-bold text-white font-mono">{ledger.length} Blocks</div>
        </div>

        <div className="bg-[#0D1117] p-5 rounded-xl border border-slate-800">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Hashing Standard</div>
          <div className="text-2xl font-bold text-cyan-400 font-mono">SHA-256 (FIPS 180-4)</div>
        </div>

        <div className="bg-[#0D1117] p-5 rounded-xl border border-slate-800">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Chain State</div>
          <div className="text-2xl font-bold text-green-400 font-mono">Immutable Linked</div>
        </div>
      </div>

      {/* Ledger Block List */}
      <div className="space-y-4 font-mono">
        {ledger.map((entry, index) => {
          const isGenesis = entry.prev_tx_hash === '0'.repeat(64) || index === 0;

          return (
            <div
              key={entry.id}
              className="bg-[#0D1117] border border-slate-800 rounded-xl p-5 relative overflow-hidden transition-all hover:border-slate-700"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-800/80">
                <div className="flex items-center space-x-3">
                  <span className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center font-bold text-xs text-cyan-400">
                    #{ledger.length - index}
                  </span>
                  <div>
                    <span className="font-bold text-white text-sm">{entry.action}</span>
                    <span className="text-xs text-slate-500 ml-3">Evidence ID: <span className="text-cyan-400 font-semibold">{entry.evidence_id}</span></span>
                  </div>
                </div>

                <div className="flex items-center space-x-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {entry.timestamp}</span>
                  <span className="flex items-center gap-1.5 text-slate-300"><User className="w-3.5 h-3.5" /> {entry.actor}</span>
                </div>
              </div>

              <p className="text-xs text-slate-300 mb-4 leading-relaxed font-sans">
                {entry.description}
              </p>

              {/* Cryptographic Linkage Data */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-bold mb-1 flex items-center justify-between">
                    <span>Block Hash (tx_hash)</span>
                    {copiedTx === entry.tx_hash && <span className="text-green-400 font-bold">Copied!</span>}
                  </div>
                  <div
                    onClick={() => handleCopy(entry.tx_hash)}
                    className="text-cyan-400 text-[11px] truncate cursor-pointer hover:underline"
                    title="Click to copy hash"
                  >
                    {entry.tx_hash}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">
                    Previous Block Link (prev_tx_hash)
                  </div>
                  <div className="text-slate-400 text-[11px] truncate">
                    {isGenesis ? 'GENESIS_BLOCK_ROOT' : entry.prev_tx_hash}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
