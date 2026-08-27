export type EventType =
  | 'Process Injection'
  | 'Process Launch'
  | 'Registry Modification'
  | 'Network Connection'
  | 'Failed Logon'
  | 'Successful Logon'
  | 'File Creation'
  | 'File Access'
  | 'Privilege Escalation'
  | 'Command Execution';

export type PriorityTier = 'Critical' | 'High' | 'Medium' | 'Low' | 'Info';

export interface ForensicEvent {
  id: string;
  host_id: string;
  event_type: EventType;
  process_name: string;
  parent_process_name?: string;
  pid: number;
  parent_pid?: number;
  user: string;
  timestamp: string;
  score?: number;
  priority?: PriorityTier;
  metadata: {
    command_line?: string;
    target_path?: string;
    source_ip?: string;
    destination_ip?: string;
    destination_port?: number;
    file_hash?: string;
    raw_payload?: string;
    call_trace?: string;
    logon_type?: string;
    granted_access?: string;
    memory_protection?: string;
    [key: string]: any;
  };
}

export interface Rule {
  id: string;
  name: string;
  category: 'Process' | 'Network' | 'Authentication' | 'File' | 'Memory';
  description: string;
  severity: PriorityTier;
  base_score: number;
  mitre_id: string;
  enabled: boolean;
  condition: {
    field: string;
    operator: 'equals' | 'contains' | 'regex' | 'in' | 'greater_than' | 'custom';
    value: any;
  };
}

export interface MLScoreContributors {
  process_lineage_entropy: number;
  memory_execution_region: number;
  network_activity_variance: number;
  anomalous_logon_time?: number;
  high_data_egress?: number;
  [key: string]: number | undefined;
}

export interface AnomalyRecord {
  id: string;
  event_id: string;
  host_id: string;
  event_type: EventType;
  detected_at: string;
  event_timestamp: string;
  rule_id: string;
  rule_name: string;
  rule_description: string;
  mitre_id: string;
  anomaly_score: number; // 0-100
  asset_criticality: number; // 0-100
  forensic_score: number; // 0-100
  priority_tier: PriorityTier;
  explanation: string;
  status: 'Active' | 'Investigating' | 'Preserved' | 'Resolved';
  evidence_id?: string;
  feature_breakdown: MLScoreContributors;
  attack_chain_nodes?: {
    id: string;
    label: string;
    type: 'host' | 'process' | 'target' | 'network';
    details: string;
    highlight?: boolean;
  }[];
  raw_payload_fragment: string;
}

export interface EvidenceArtifact {
  id: string; // e.g. EV-20231024-001
  anomaly_id: string;
  name: string; // e.g. lsass_dump.raw
  type: 'Memory Dump' | 'File' | 'PCAP' | 'Log File' | 'Process Snapshot';
  size_bytes: number;
  size_formatted: string;
  sha256_hash: string;
  md5_hash: string;
  capture_timestamp: string;
  priority: PriorityTier;
  host_id: string;
  storage_path: string;
  content_json: string; // Stored payload/metadata object
  verified_status: 'Verified Intact' | 'Tampered' | 'Unverified';
  last_verified_at?: string;
}

export interface ChainOfCustodyEntry {
  id: string;
  evidence_id: string;
  action: 'Acquisition Completed' | 'Access Granted (Read-Only)' | 'System Integrity Check' | 'Evidence Sealed' | 'Manual Audit' | 'Tamper Detected';
  timestamp: string;
  actor: string;
  description: string;
  tx_hash: string;
  prev_tx_hash: string;
  artifact_hash: string;
}

export interface HostAsset {
  host_id: string;
  hostname: string;
  ip_address: string;
  os: string;
  asset_type: 'Domain Controller' | 'Production Workstation' | 'Production Server' | 'Database Server' | 'Proxy Gateway' | 'Cloud Server';
  criticality: number; // 0 - 100
  status: 'Online' | 'Offline' | 'Isolated';
  last_seen: string;
  active_anomalies: number;
}

export interface SystemStats {
  active_anomalies_count: number;
  anomalies_rate_hr: string;
  critical_evidence_24h: number;
  hosts_monitored: number;
  hosts_online: number;
  storage_used_percent: number;
  total_events_count: number;
  active_case_id: string;
}
