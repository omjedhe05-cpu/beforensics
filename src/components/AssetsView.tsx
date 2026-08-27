import React from 'react';
import { Server, ShieldAlert, Wifi, WifiOff, AlertTriangle, CheckCircle2, Lock, Shield } from 'lucide-react';
import { HostAsset } from '../types';

interface AssetsViewProps {
  assets: HostAsset[];
  onIsolateAsset: (hostId: string) => void;
  onFilterByHost: (hostId: string) => void;
}

export const AssetsView: React.FC<AssetsViewProps> = ({
  assets,
  onIsolateAsset,
  onFilterByHost
}) => {
  return (
    <div id="assets-view" className="flex-1 flex flex-col overflow-y-auto bg-[#0A0B10] p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5 tracking-tight">
            <Server className="w-7 h-7 text-cyan-400" />
            <span>Monitored Endpoint Assets</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-mono">
            Fleet inventory with asset criticality weights and emergency network isolation controls.
          </p>
        </div>

        <div className="text-xs font-mono text-slate-500">
          Total Assets: <span className="text-white font-bold">{assets.length}</span>
        </div>
      </div>

      {/* Asset Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {assets.map(asset => {
          const isIsolated = asset.status === 'Isolated';
          const hasAnomalies = asset.active_anomalies > 0;

          return (
            <div
              key={asset.host_id}
              className={`bg-[#0D1117] border rounded-xl p-5 flex flex-col justify-between transition-all ${
                isIsolated
                  ? 'border-red-500/50 bg-red-950/15'
                  : hasAnomalies
                    ? 'border-red-500/30 hover:border-red-500/60'
                    : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-cyan-400">
                      {asset.asset_type}
                    </span>
                    <h3 className="text-lg font-bold text-white font-mono mt-0.5">{asset.host_id}</h3>
                    <div className="text-xs text-slate-400 font-mono">{asset.hostname} ({asset.ip_address})</div>
                  </div>

                  <span className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase font-mono border ${
                    isIsolated
                      ? 'bg-red-500/10 text-red-400 border-red-500/40'
                      : 'bg-green-500/10 text-green-400 border-green-500/30'
                  }`}>
                    {asset.status}
                  </span>
                </div>

                {/* Criticality & OS */}
                <div className="bg-slate-900/60 p-3.5 rounded-lg border border-slate-800 font-mono text-xs space-y-2 mb-4">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Asset Criticality:</span>
                    <span className="text-red-400 font-bold">{asset.criticality} / 100</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full ${asset.criticality >= 90 ? 'bg-red-500' : 'bg-cyan-500'}`}
                      style={{ width: `${asset.criticality}%` }}
                    ></div>
                  </div>

                  <div className="flex justify-between text-[11px] pt-1">
                    <span className="text-slate-500">OS:</span>
                    <span className="text-slate-300">{asset.os}</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-500">Active Threats:</span>
                    <span className={hasAnomalies ? 'text-red-400 font-bold' : 'text-green-400 font-semibold'}>
                      {asset.active_anomalies} Anomalies
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-2 pt-3 border-t border-slate-800">
                <button
                  onClick={() => onFilterByHost(asset.host_id)}
                  className="flex-1 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-mono rounded-lg border border-slate-700 transition-colors"
                >
                  View Telemetry
                </button>

                <button
                  onClick={() => onIsolateAsset(asset.host_id)}
                  className={`flex-1 py-1.5 text-xs font-mono rounded-lg border font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                    isIsolated
                      ? 'bg-green-500/10 text-green-400 border-green-500/30 hover:bg-green-500/20'
                      : 'bg-red-500/10 text-red-400 border-red-500/30 hover:bg-red-500/20'
                  }`}
                >
                  {isIsolated ? (
                    <>
                      <Wifi className="w-3.5 h-3.5" /> Reconnect Host
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-3.5 h-3.5" /> Isolate Host
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
