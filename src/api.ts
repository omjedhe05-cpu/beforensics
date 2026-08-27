import { ForensicEvent, AnomalyRecord, EvidenceArtifact, ChainOfCustodyEntry, HostAsset, Rule, SystemStats } from './types';

export const api = {
  async getStats(): Promise<{ stats: SystemStats; simulator_active: boolean }> {
    const res = await fetch('/api/stats');
    return res.json();
  },

  async getEvents(params?: { host_id?: string; event_type?: string; priority?: string; search?: string; limit?: number }): Promise<{ total: number; events: ForensicEvent[] }> {
    const query = new URLSearchParams();
    if (params?.host_id) query.set('host_id', params.host_id);
    if (params?.event_type) query.set('event_type', params.event_type);
    if (params?.priority) query.set('priority', params.priority);
    if (params?.search) query.set('search', params.search);
    if (params?.limit) query.set('limit', String(params.limit));

    const res = await fetch(`/api/events?${query.toString()}`);
    return res.json();
  },

  async ingestEvent(event: Partial<ForensicEvent>): Promise<{ status: string; event: ForensicEvent; anomaly_detected: boolean; anomaly?: AnomalyRecord }> {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event)
    });
    return res.json();
  },

  async getAnomalies(params?: { priority?: string; host_id?: string; status?: string }): Promise<{ count: number; anomalies: AnomalyRecord[] }> {
    const query = new URLSearchParams();
    if (params?.priority) query.set('priority', params.priority);
    if (params?.host_id) query.set('host_id', params.host_id);
    if (params?.status) query.set('status', params.status);

    const res = await fetch(`/api/anomalies?${query.toString()}`);
    return res.json();
  },

  async getAnomalyDetail(id: string): Promise<{ anomaly: AnomalyRecord; event?: ForensicEvent; evidence?: EvidenceArtifact }> {
    const res = await fetch(`/api/anomalies/${id}`);
    return res.json();
  },

  async preserveAnomaly(id: string, actor?: string): Promise<{ status: string; evidence: EvidenceArtifact }> {
    const res = await fetch(`/api/anomalies/${id}/preserve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actor })
    });
    return res.json();
  },

  async getEvidence(): Promise<{ count: number; evidence: EvidenceArtifact[] }> {
    const res = await fetch('/api/evidence');
    return res.json();
  },

  async getEvidenceDetail(id: string): Promise<{ evidence: EvidenceArtifact; custody_history: ChainOfCustodyEntry[] }> {
    const res = await fetch(`/api/evidence/${id}`);
    return res.json();
  },

  async verifyEvidence(id: string): Promise<{
    verified: boolean;
    status: string;
    artifact_id: string;
    expected_sha256: string;
    computed_sha256: string;
    expected_md5: string;
    computed_md5: string;
    storage_path: string;
    timestamp: string;
    integrity_proof: any;
  }> {
    const res = await fetch(`/api/evidence/${id}/verify`);
    return res.json();
  },

  async tamperEvidence(id: string): Promise<{ status: string; message: string }> {
    const res = await fetch(`/api/evidence/${id}/tamper`, { method: 'POST' });
    return res.json();
  },

  async restoreEvidence(id: string): Promise<{ status: string; message: string }> {
    const res = await fetch(`/api/evidence/${id}/restore`, { method: 'POST' });
    return res.json();
  },

  async getChainOfCustody(): Promise<{ total_blocks: number; chain_valid: boolean; ledger: ChainOfCustodyEntry[] }> {
    const res = await fetch('/api/chain-of-custody');
    return res.json();
  },

  async getAssets(): Promise<{ count: number; assets: HostAsset[] }> {
    const res = await fetch('/api/assets');
    return res.json();
  },

  async isolateAsset(hostId: string): Promise<{ host_id: string; status: string; message: string }> {
    const res = await fetch(`/api/assets/${hostId}/isolate`, { method: 'POST' });
    return res.json();
  },

  async getRules(): Promise<{ count: number; rules: Rule[] }> {
    const res = await fetch('/api/rules');
    return res.json();
  },

  async updateRule(id: string, updates: Partial<Rule>): Promise<Rule> {
    const res = await fetch(`/api/rules/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    return res.json();
  },

  async addRule(rule: Partial<Rule>): Promise<Rule> {
    const res = await fetch('/api/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rule)
    });
    return res.json();
  },

  async toggleSimulator(): Promise<{ simulator_active: boolean }> {
    const res = await fetch('/api/simulator/toggle', { method: 'POST' });
    return res.json();
  },

  async triggerAttackChain(hostId?: string): Promise<{ status: string; message: string }> {
    const res = await fetch('/api/simulator/attack-chain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host_id: hostId })
    });
    return res.json();
  },

  async aiInvestigate(anomalyId: string): Promise<{
    investigation_summary: string;
    threat_actor_profile: string;
    containment_recommendations: string[];
    mitre_matrix: { tactic: string; technique: string; technique_name: string };
  }> {
    const res = await fetch('/api/ai/investigate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ anomaly_id: anomalyId })
    });
    return res.json();
  }
};
