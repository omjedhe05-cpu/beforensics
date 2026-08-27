import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { LiveEventsView } from './components/LiveEventsView';
import { AnomaliesView } from './components/AnomaliesView';
import { EvidenceVaultView } from './components/EvidenceVaultView';
import { ChainOfCustodyView } from './components/ChainOfCustodyView';
import { AssetsView } from './components/AssetsView';
import { RulesPoliciesView } from './components/RulesPoliciesView';
import { SettingsView } from './components/SettingsView';
import { ExportReportModal } from './components/ExportReportModal';
import { CreateIncidentModal } from './components/CreateIncidentModal';
import { InjectEventModal } from './components/InjectEventModal';
import { api } from './api';
import { 
  ForensicEvent, 
  AnomalyRecord, 
  EvidenceArtifact, 
  ChainOfCustodyEntry, 
  HostAsset, 
  Rule, 
  SystemStats 
} from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [searchTerm, setSearchTerm] = useState<string>('');
  
  // Data state
  const [stats, setStats] = useState<SystemStats>({
    active_anomalies_count: 12,
    anomalies_rate_hr: '+3/hr',
    critical_evidence_24h: 5,
    hosts_monitored: 6,
    hosts_online: 6,
    storage_used_percent: 84,
    total_events_count: 42,
    active_case_id: '4429-X'
  });
  const [events, setEvents] = useState<ForensicEvent[]>([]);
  const [anomalies, setAnomalies] = useState<AnomalyRecord[]>([]);
  const [evidenceList, setEvidenceList] = useState<EvidenceArtifact[]>([]);
  const [ledger, setLedger] = useState<ChainOfCustodyEntry[]>([]);
  const [assets, setAssets] = useState<HostAsset[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [chainValid, setChainValid] = useState<boolean>(true);
  const [simulatorActive, setSimulatorActive] = useState<boolean>(true);

  // Selection states
  const [selectedEvent, setSelectedEvent] = useState<ForensicEvent | null>(null);
  const [selectedAnomalyId, setSelectedAnomalyId] = useState<string | null>(null);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<string | null>(null);

  // Modals
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showIncidentModal, setShowIncidentModal] = useState<boolean>(false);
  const [showInjectModal, setShowInjectModal] = useState<boolean>(false);

  // Notification / toast banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Fetch all initial data
  const fetchData = useCallback(async () => {
    try {
      const [statsRes, eventsRes, anomaliesRes, evidenceRes, chainRes, assetsRes, rulesRes] = await Promise.all([
        api.getStats(),
        api.getEvents({ limit: 150 }),
        api.getAnomalies(),
        api.getEvidence(),
        api.getChainOfCustody(),
        api.getAssets(),
        api.getRules()
      ]);

      setStats(statsRes.stats);
      setSimulatorActive(statsRes.simulator_active);
      setEvents(eventsRes.events);
      setAnomalies(anomaliesRes.anomalies);
      setEvidenceList(evidenceRes.evidence);
      setLedger(chainRes.ledger);
      setChainValid(chainRes.chain_valid);
      setAssets(assetsRes.assets);
      setRules(rulesRes.rules);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Poll telemetry stream every 3.5 seconds
    const interval = setInterval(() => {
      fetchData();
    }, 3500);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Handlers
  const handleToggleSimulator = async () => {
    const res = await api.toggleSimulator();
    setSimulatorActive(res.simulator_active);
    showToast(res.simulator_active ? 'Telemetry stream simulator resumed' : 'Telemetry simulator paused');
  };

  const handleTriggerAttackChain = async () => {
    showToast('Executing 4-stage cyber attack scenario on SRV-PROD-09...');
    await api.triggerAttackChain('SRV-PROD-09');
    setTimeout(() => {
      fetchData();
      showToast('Attack chain ingested! Anomaly detection & auto-preservation triggered.');
    }, 1500);
  };

  const handlePreserveEvent = async (event: ForensicEvent) => {
    // Find matching anomaly or create artifact directly
    const matchingAnomaly = anomalies.find(a => a.event_id === event.id) || anomalies[0];
    if (matchingAnomaly) {
      await api.preserveAnomaly(matchingAnomaly.id, 'Analyst Manual Dashboard Trigger');
      showToast(`Artifact preserved & sealed in MinIO vault for ${event.id}`);
      fetchData();
    } else {
      showToast(`Preservation queued for event ${event.id}`);
    }
  };

  const handlePreserveAnomaly = async (anomaly: AnomalyRecord) => {
    await api.preserveAnomaly(anomaly.id, 'Analyst Direct Preservation Action');
    showToast(`Preserved evidence artifact for anomaly ${anomaly.id}`);
    fetchData();
  };

  const handleIsolateHost = async (hostId: string) => {
    const res = await api.isolateAsset(hostId);
    showToast(res.message);
    fetchData();
  };

  const handleInjectCustomEvent = async (rawEvent: any) => {
    const res = await api.ingestEvent(rawEvent);
    showToast(`Ingested event ${res.event.id}. Anomaly: ${res.anomaly_detected ? 'DETECTED' : 'Benign'}`);
    fetchData();
  };

  const handleCreateIncident = (incident: any) => {
    showToast(`Incident Case #${stats.active_case_id} updated with new findings: ${incident.title}`);
  };

  const handleViewAnomalyDetail = (anomalyId: string) => {
    setSelectedAnomalyId(anomalyId);
    setActiveTab('anomalies');
  };

  const handleFilterByHost = (hostId: string) => {
    setSearchTerm(hostId);
    setActiveTab('live-events');
  };

  return (
    <div id="beforensics-app-root" className="flex h-screen w-screen overflow-hidden bg-[#0d1117] text-[#dae3ee] font-sans antialiased">
      {/* Left Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onExportReport={() => setShowExportModal(true)}
        simulatorActive={simulatorActive}
        onToggleSimulator={handleToggleSimulator}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Navbar */}
        <TopBar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          activeCaseId={stats.active_case_id}
          simulatorActive={simulatorActive}
          onToggleSimulator={handleToggleSimulator}
          onTriggerAttackChain={handleTriggerAttackChain}
          onCreateIncident={() => setShowIncidentModal(true)}
          activeAnomaliesCount={stats.active_anomalies_count}
        />

        {/* Global Toast Notification */}
        {toastMessage && (
          <div className="bg-[#056ee3] text-white px-4 py-2 text-xs font-mono flex items-center justify-between border-b border-[#acc7ff]/40 shadow-md animate-fadeIn shrink-0">
            <span>{toastMessage}</span>
            <button onClick={() => setToastMessage(null)} className="text-white hover:underline text-[10px] uppercase font-bold">
              Dismiss
            </button>
          </div>
        )}

        {/* View Switcher */}
        <main className="flex-1 flex overflow-hidden min-w-0">
          {activeTab === 'dashboard' && (
            <DashboardView
              stats={stats}
              events={events}
              selectedEvent={selectedEvent}
              setSelectedEvent={setSelectedEvent}
              onPreserveEvidence={handlePreserveEvent}
              onIsolateHost={handleIsolateHost}
              onViewAnomalyDetail={handleViewAnomalyDetail}
            />
          )}

          {activeTab === 'live-events' && (
            <LiveEventsView
              events={events}
              simulatorActive={simulatorActive}
              onToggleSimulator={handleToggleSimulator}
              onTriggerAttackChain={handleTriggerAttackChain}
              onOpenInjectModal={() => setShowInjectModal(true)}
              onSelectEvent={(evt) => {
                setSelectedEvent(evt);
                setActiveTab('dashboard');
              }}
            />
          )}

          {activeTab === 'anomalies' && (
            <AnomaliesView
              anomalies={anomalies}
              selectedAnomalyId={selectedAnomalyId}
              onSelectAnomaly={setSelectedAnomalyId}
              onIsolateHost={handleIsolateHost}
              onPreserveAnomaly={handlePreserveAnomaly}
            />
          )}

          {activeTab === 'evidence-vault' && (
            <EvidenceVaultView
              evidenceList={evidenceList}
              selectedEvidenceId={selectedEvidenceId}
              setSelectedEvidenceId={setSelectedEvidenceId}
              onRefresh={fetchData}
            />
          )}

          {activeTab === 'chain-of-custody' && (
            <ChainOfCustodyView
              ledger={ledger}
              chainValid={chainValid}
              onRefresh={fetchData}
            />
          )}

          {activeTab === 'assets' && (
            <AssetsView
              assets={assets}
              onIsolateAsset={handleIsolateHost}
              onFilterByHost={handleFilterByHost}
            />
          )}

          {activeTab === 'rules' && (
            <RulesPoliciesView
              rules={rules}
              onRefreshRules={fetchData}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              simulatorActive={simulatorActive}
              onToggleSimulator={handleToggleSimulator}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <ExportReportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        stats={stats}
        anomalies={anomalies}
        evidenceList={evidenceList}
        ledger={ledger}
      />

      <CreateIncidentModal
        isOpen={showIncidentModal}
        onClose={() => setShowIncidentModal(false)}
        onSubmit={handleCreateIncident}
      />

      <InjectEventModal
        isOpen={showInjectModal}
        onClose={() => setShowInjectModal(false)}
        onInject={handleInjectCustomEvent}
      />
    </div>
  );
}

export default App;
