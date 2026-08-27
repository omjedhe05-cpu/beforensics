import React from 'react';
import { Settings, Database, HardDrive, Cpu, Terminal, Shield, RefreshCw } from 'lucide-react';

interface SettingsViewProps {
  simulatorActive: boolean;
  onToggleSimulator: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  simulatorActive,
  onToggleSimulator
}) => {
  return (
    <div id="settings-view" className="flex-1 flex flex-col overflow-y-auto bg-[#0d1117] p-6 select-text">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#45474b]/40">
        <div>
          <h2 className="text-2xl font-bold text-[#dae3ee] flex items-center gap-2">
            <Settings className="w-7 h-7 text-[#3081f7]" />
            <span>Platform Settings &amp; Architecture</span>
          </h2>
          <p className="text-xs text-[#8f9095] mt-1">
            System configuration, Docker infrastructure, and cryptographic pipeline parameters.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-mono text-xs">
        {/* Telemetry Simulator Settings */}
        <div className="bg-[#182028] border border-[#45474b]/50 rounded-lg p-5 space-y-4">
          <div className="flex items-center space-x-2 text-[#3081f7] font-bold text-sm">
            <Cpu className="w-5 h-5" />
            <span>Event Ingestion Engine</span>
          </div>
          <p className="text-[#8f9095] text-xs font-sans">
            Continuous background telemetry generation replicating active endpoint EDR and Sysmon agents.
          </p>
          <div className="bg-[#0d1117] p-3 rounded border border-[#45474b]/40 space-y-2">
            <div className="flex justify-between">
              <span className="text-[#8f9095]">Ingestion Mode:</span>
              <span className="text-[#dae3ee]">REST API / POST /events</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8f9095]">Cadence:</span>
              <span className="text-[#3fb950]">1 Event / 4.5 seconds</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8f9095]">Status:</span>
              <span className={simulatorActive ? 'text-[#3fb950] font-bold' : 'text-[#8f9095]'}>
                {simulatorActive ? 'RUNNING' : 'PAUSED'}
              </span>
            </div>
          </div>
          <button
            onClick={onToggleSimulator}
            className="w-full py-2 bg-[#222b33] hover:bg-[#2d363e] text-[#dae3ee] rounded border border-[#45474b] transition-colors font-bold"
          >
            {simulatorActive ? 'Pause Ingestion Engine' : 'Start Ingestion Engine'}
          </button>
        </div>

        {/* Database & Storage Architecture */}
        <div className="bg-[#182028] border border-[#45474b]/50 rounded-lg p-5 space-y-4">
          <div className="flex items-center space-x-2 text-[#3081f7] font-bold text-sm">
            <Database className="w-5 h-5" />
            <span>Storage &amp; Object Store</span>
          </div>
          <p className="text-[#8f9095] text-xs font-sans">
            PostgreSQL relational database for event metadata and MinIO for immutable evidence artifacts.
          </p>
          <div className="bg-[#0d1117] p-3 rounded border border-[#45474b]/40 space-y-2">
            <div className="flex justify-between">
              <span className="text-[#8f9095]">Metadata Store:</span>
              <span className="text-[#dae3ee]">PostgreSQL 16-Alpine</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8f9095]">Object Store:</span>
              <span className="text-[#dae3ee]">MinIO (S3-Compatible)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8f9095]">Hashing Standard:</span>
              <span className="text-[#3081f7] font-bold">FIPS 180-4 (SHA-256)</span>
            </div>
          </div>
        </div>

        {/* Docker Deployment Guide */}
        <div className="bg-[#182028] border border-[#45474b]/50 rounded-lg p-5 space-y-3 md:col-span-2">
          <div className="flex items-center space-x-2 text-[#3081f7] font-bold text-sm">
            <Terminal className="w-5 h-5" />
            <span>Docker Compose Local Deployment</span>
          </div>
          <p className="text-[#8f9095] text-xs font-sans">
            To run the complete 4-service stack locally with Docker Compose:
          </p>
          <div className="bg-[#010409] p-3 rounded border border-[#45474b]/60 text-[#c6c6cb] leading-relaxed select-all">
            # Clone and start full stack<br/>
            docker compose up -d<br/><br/>
            # Services launched:<br/>
            # - beforensics-app: http://localhost:3000 (Vite + Express Backend)<br/>
            # - beforensics-postgres: localhost:5432 (PostgreSQL metadata &amp; events)<br/>
            # - beforensics-minio: localhost:9000 (MinIO S3 Artifact Store)<br/>
            # - minio-console: http://localhost:9001 (MinIO Web UI)
          </div>
        </div>
      </div>
    </div>
  );
};
