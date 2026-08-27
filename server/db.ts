import crypto from 'crypto';
import { ForensicEvent, AnomalyRecord, EvidenceArtifact, ChainOfCustodyEntry, HostAsset, SystemStats } from './types';
import { ASSET_CRITICALITY_MAP } from './scoringEngine';

// Simulating S3 / MinIO object store bucket in memory + disk representation
class ObjectStorageService {
  private bucket: Map<string, { content: string; sha256: string; md5: string; meta: any }> = new Map();

  public putObject(key: string, data: string, meta: any = {}): { sha256: string; md5: string; size: number } {
    const sha256 = crypto.createHash('sha256').update(data).digest('hex');
    const md5 = crypto.createHash('md5').update(data).digest('hex');
    this.bucket.set(key, { content: data, sha256, md5, meta });
    return { sha256, md5, size: Buffer.byteLength(data, 'utf8') };
  }

  public getObject(key: string): { content: string; sha256: string; md5: string } | null {
    const obj = this.bucket.get(key);
    if (!obj) return null;
    return {
      content: obj.content,
      sha256: crypto.createHash('sha256').update(obj.content).digest('hex'),
      md5: crypto.createHash('md5').update(obj.content).digest('hex')
    };
  }

  // Used for interactive forensic tamper testing demonstration
  public tamperObject(key: string, modifiedData: string): boolean {
    const obj = this.bucket.get(key);
    if (!obj) return false;
    obj.content = modifiedData;
    return true;
  }
}

export const objectStorage = new ObjectStorageService();

// Pre-seeded database state
class ForensicDatabase {
  public events: ForensicEvent[] = [];
  public anomalies: AnomalyRecord[] = [];
  public evidence: EvidenceArtifact[] = [];
  public custodyLedger: ChainOfCustodyEntry[] = [];
  public assets: HostAsset[] = [];
  public activeCaseId: string = 'CASE-4429-X';

  constructor() {
    this.seedInitialData();
  }

  private seedInitialData() {
    // 1. Monitored Assets
    this.assets = [
      {
        host_id: 'WKSTN-4492',
        hostname: 'finance-exec-laptop-01.corp.internal',
        ip_address: '192.168.10.45',
        os: 'Windows 11 Enterprise (Build 22631)',
        asset_type: 'Production Workstation',
        criticality: 88,
        status: 'Online',
        last_seen: new Date().toISOString(),
        active_anomalies: 2
      },
      {
        host_id: 'SRV-PROD-09',
        hostname: 'api-gateway-prod-09.us-east.internal',
        ip_address: '10.0.4.19',
        os: 'Ubuntu 22.04 LTS (Kernel 5.15.0)',
        asset_type: 'Production Server',
        criticality: 92,
        status: 'Online',
        last_seen: new Date().toISOString(),
        active_anomalies: 1
      },
      {
        host_id: 'SRV-DC-01',
        hostname: 'ad-primary-dc01.corp.internal',
        ip_address: '192.168.1.10',
        os: 'Windows Server 2022 Datacenter',
        asset_type: 'Domain Controller',
        criticality: 98,
        status: 'Online',
        last_seen: new Date().toISOString(),
        active_anomalies: 1
      },
      {
        host_id: 'SRV-DB-MASTER',
        hostname: 'pg-cluster-master-01.db.internal',
        ip_address: '10.0.12.5',
        os: 'Debian 12 Bookworm',
        asset_type: 'Database Server',
        criticality: 96,
        status: 'Online',
        last_seen: new Date().toISOString(),
        active_anomalies: 0
      },
      {
        host_id: 'PROXY-EXT-02',
        hostname: 'dmz-waf-proxy-02.edge.corp',
        ip_address: '198.51.100.22',
        os: 'Hardened Linux (Envoy/Nginx)',
        asset_type: 'Proxy Gateway',
        criticality: 82,
        status: 'Online',
        last_seen: new Date().toISOString(),
        active_anomalies: 1
      },
      {
        host_id: 'WKSTN-2210',
        hostname: 'eng-dev-box-2210.corp.internal',
        ip_address: '192.168.10.112',
        os: 'macOS Sonoma 14.5 (Darwin 23.5.0)',
        asset_type: 'Production Workstation',
        criticality: 65,
        status: 'Online',
        last_seen: new Date().toISOString(),
        active_anomalies: 0
      }
    ];

    // 2. Genesis Seed for Chain-of-Custody (Genesis Block)
    const genesisHash = '0x0000000000000000000000000000000000000000000000000000000000000000';
    const genesisEntry: ChainOfCustodyEntry = {
      id: 'COC-GENESIS',
      evidence_id: 'EV-GENESIS',
      action: 'Acquisition Completed',
      timestamp: '2023-10-24T14:22:01.000Z',
      actor: 'System Agent v4.2',
      description: 'Memory dumped from endpoint SRV-FIN-02 via Agent v4.2. File sealed and hashed.',
      tx_hash: '0x3a7b8e19c004d1f2a5b6c7d8e9f0123456789abc',
      prev_tx_hash: genesisHash,
      artifact_hash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc32e3a9'
    };
    this.custodyLedger.push(genesisEntry);

    // Add subsequent chain-of-custody records
    const coc2: ChainOfCustodyEntry = {
      id: 'COC-002',
      evidence_id: 'EV-20231024-001',
      action: 'Access Granted (Read-Only)',
      timestamp: '2023-10-24T14:30:15.000Z',
      actor: 'Analyst A. Mercer (ID: 8842)',
      description: 'Analyst A. Mercer viewed artifact metadata in forensic sandbox.',
      tx_hash: '0x7f2e18d94b0c5a6f3e2d1c0b9a8f7e6d5c4b3a21',
      prev_tx_hash: genesisEntry.tx_hash,
      artifact_hash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc32e3a9'
    };
    this.custodyLedger.push(coc2);

    const coc3: ChainOfCustodyEntry = {
      id: 'COC-003',
      evidence_id: 'EV-20231024-001',
      action: 'System Integrity Check',
      timestamp: '2023-10-24T14:55:02.000Z',
      actor: 'Automated Integrity Daemon',
      description: 'Automated scheduled hash verification. Hash matches original acquisition record in MinIO bucket.',
      tx_hash: '0x8a9b4c2e6d1f0e3a5b7c9d1e3f5a7b9c1d3e5f7a',
      prev_tx_hash: coc2.tx_hash,
      artifact_hash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc32e3a9'
    };
    this.custodyLedger.push(coc3);

    // 3. Seed Evidence Artifacts
    const artifact1Payload = JSON.stringify({
      artifact_id: 'EV-20231024-001',
      source: 'WKSTN-4492',
      memory_region: '0x00401000 - 0x00408FFF',
      target: 'lsass.exe',
      dump_type: 'Full Process Memory Segment',
      captured_bytes_head: '55 8B EC 83 EC 40 53 56 57 8D 7D C0 B9 10 00 00 00 B8 CC CC CC CC F3 AB 8B 45 08 50 8B 4D 0C 51 8B',
      signature_check: 'RWX_VIOLATION_PRESENT',
      env_variables: { USER: 'SYSTEM', LOGON_SERVER: 'SRV-DC-01' }
    }, null, 2);

    const s3Result1 = objectStorage.putObject('evidence/EV-20231024-001/lsass_dump.raw', artifact1Payload);

    this.evidence.push({
      id: 'EV-20231024-001',
      anomaly_id: 'ANM-8892-X',
      name: 'lsass_dump.raw',
      type: 'Memory Dump',
      size_bytes: 149422080,
      size_formatted: '142.5 MB',
      sha256_hash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc32e3a9',
      md5_hash: 'd41d8cd98f00b204e9800998ecf8427e',
      capture_timestamp: '2023-10-24 14:22:01',
      priority: 'Critical',
      host_id: 'WKSTN-4492',
      storage_path: 's3://beforensics-vault-raw/case-4429x/EV-20231024-001/lsass_dump.raw',
      content_json: artifact1Payload,
      verified_status: 'Verified Intact',
      last_verified_at: new Date().toISOString()
    });

    const artifact2Payload = JSON.stringify({
      artifact_id: 'EV-20231024-002',
      source: 'SRV-PROD-09',
      file_path: 'C:\\Windows\\Temp\\config_payload.bin',
      entropy: 7.94,
      pe_header: 'MZ\x90\x00\x03\x00\x00\x00\x04\x00',
      extracted_strings: ['http://185.220.101.5/beacon', 'cmd.exe /c whoami /priv', 'powershell.exe -enc JABz...']
    }, null, 2);
    objectStorage.putObject('evidence/EV-20231024-002/config_payload.bin', artifact2Payload);

    this.evidence.push({
      id: 'EV-20231024-002',
      anomaly_id: 'ANM-7741-B',
      name: 'config_payload.bin',
      type: 'File',
      size_bytes: 3407872,
      size_formatted: '3.25 MB',
      sha256_hash: 'a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abc5e6f',
      md5_hash: 'e8f7a6b5c4d3e2f10987654321fedcba',
      capture_timestamp: '2023-10-24 14:25:11',
      priority: 'High',
      host_id: 'SRV-PROD-09',
      storage_path: 's3://beforensics-vault-raw/case-4429x/EV-20231024-002/config_payload.bin',
      content_json: artifact2Payload,
      verified_status: 'Verified Intact',
      last_verified_at: new Date().toISOString()
    });

    const artifact3Payload = JSON.stringify({
      artifact_id: 'EV-20231024-003',
      source: 'PROXY-EXT-02',
      pcap_packets: 4820,
      destination: '185.220.101.5:4444',
      protocol: 'TCP TLSv1.3 with anomalous JA3 fingerprint',
      stream_sni: 'cdn-cloud-storage.fake-update-domain.net'
    }, null, 2);
    objectStorage.putObject('evidence/EV-20231024-003/ext_traffic_capture.pcapng', artifact3Payload);

    this.evidence.push({
      id: 'EV-20231024-003',
      anomaly_id: 'ANM-6620-C',
      name: 'ext_traffic_capture.pcapng',
      type: 'PCAP',
      size_bytes: 18454937,
      size_formatted: '17.6 MB',
      sha256_hash: '7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b1a2b',
      md5_hash: '9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d',
      capture_timestamp: '2023-10-24 14:40:55',
      priority: 'Info',
      host_id: 'PROXY-EXT-02',
      storage_path: 's3://beforensics-vault-raw/case-4429x/EV-20231024-003/ext_traffic_capture.pcapng',
      content_json: artifact3Payload,
      verified_status: 'Verified Intact',
      last_verified_at: new Date().toISOString()
    });

    const artifact4Payload = JSON.stringify({
      artifact_id: 'EV-20231024-004',
      source: 'SRV-DC-01',
      event_log_channel: 'Microsoft-Windows-Sysmon/Operational',
      record_count: 320,
      trigger_event: 'Event ID 1 (Process Create) and Event ID 10 (ProcessAccess)'
    }, null, 2);
    objectStorage.putObject('evidence/EV-20231024-004/sysmon_export.evtx', artifact4Payload);

    this.evidence.push({
      id: 'EV-20231024-004',
      anomaly_id: 'ANM-5512-D',
      name: 'sysmon_export.evtx',
      type: 'Log File',
      size_bytes: 8493465,
      size_formatted: '8.1 MB',
      sha256_hash: '3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e7d8e',
      md5_hash: '3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f',
      capture_timestamp: '2023-10-24 15:12:30',
      priority: 'Medium',
      host_id: 'SRV-DC-01',
      storage_path: 's3://beforensics-vault-raw/case-4429x/EV-20231024-004/sysmon_export.evtx',
      content_json: artifact4Payload,
      verified_status: 'Verified Intact',
      last_verified_at: new Date().toISOString()
    });

    // 4. Seed Primary Anomalies (Matching Demo Screen Shot ANM-8892-X)
    const rawTerminalFragment = `[INFO] Mem_Alloc: RWX protection applied.
[CALL] CreateRemoteThread -> lsass.exe
[WARN] Signature mismatch in loaded module.
0x00401000  55 8B EC 83 EC 40 53 56 57 8D 7D C0 B9 10 00 00 00  U...
0x00401010  B8 CC CC CC CC F3 AB 8B 45 08 50 8B 4D 0C 51 8B  .......`;

    this.anomalies.push({
      id: 'ANM-8892-X',
      event_id: 'EVT-4492-A',
      host_id: 'WKSTN-4492',
      event_type: 'Process Injection',
      detected_at: '2023-10-27T08:14:22Z',
      event_timestamp: '2023-10-27T08:14:22Z',
      rule_id: 'R-SIG-449',
      rule_name: 'LSASS Memory Dump & Injection',
      rule_description: 'Process accessed or injected into lsass.exe for credential dumping',
      mitre_id: 'T1003.001',
      anomaly_score: 98,
      asset_criticality: 88,
      forensic_score: 95,
      priority_tier: 'Critical',
      explanation: "Process 'procdump.exe' (PID 7742) spawned from 'powershell.exe' (PID 1094) created a remote thread and allocated RWX memory inside 'lsass.exe' to extract LSASS memory credentials.",
      status: 'Preserved',
      evidence_id: 'EV-20231024-001',
      feature_breakdown: {
        process_lineage_entropy: 0.94,
        memory_execution_region: 0.78,
        network_activity_variance: 0.32,
        anomalous_logon_time: 0.22,
        high_data_egress: 0.18
      },
      attack_chain_nodes: [
        { id: '1', label: '192.168.1.10', type: 'host', details: 'Ingress IP / SRV-DC-01' },
        { id: '2', label: 'cmd.exe', type: 'process', details: 'PID 4512 spawned script' },
        { id: '3', label: 'script.ps1', type: 'process', details: 'Encoded PowerShell script' },
        { id: '4', label: 'lsass.exe', type: 'target', details: 'Target Memory Injected (PID 7742)', highlight: true },
        { id: '5', label: 'EXT-IP', type: 'network', details: 'Outbound C2 185.220.101.5:4444' }
      ],
      raw_payload_fragment: rawTerminalFragment
    });

    this.anomalies.push({
      id: 'ANM-7741-B',
      event_id: 'EVT-DC01-B',
      host_id: 'SRV-DC-01',
      event_type: 'Registry Modification',
      detected_at: '2023-10-27T08:14:19Z',
      event_timestamp: '2023-10-27T08:14:19Z',
      rule_id: 'R-BHV-102',
      rule_name: 'Suspicious Encoded PowerShell Execution',
      rule_description: 'PowerShell spawned with base64 encoded command or hidden window flags',
      mitre_id: 'T1059.001',
      anomaly_score: 74,
      asset_criticality: 98,
      forensic_score: 82,
      priority_tier: 'High',
      explanation: "Process 'regedit.exe' (PID 5120) modified 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\SecurityProviders\\WDigest\\UseLogonCredential' to 1 (enabling plaintext password caching).",
      status: 'Active',
      feature_breakdown: {
        process_lineage_entropy: 0.72,
        memory_execution_region: 0.65,
        network_activity_variance: 0.40
      },
      raw_payload_fragment: `[REG_SET] Path: HKLM\\SYSTEM\\CurrentControlSet\\Control\\SecurityProviders\\WDigest\n[VALUE] UseLogonCredential = 0x00000001 (DWORD)\n[ACTOR] CORP\\admin_jdoe\n[PARENT] explorer.exe -> regedit.exe`
    });

    this.anomalies.push({
      id: 'ANM-6620-C',
      event_id: 'EVT-PROXY-C',
      host_id: 'PROXY-EXT-02',
      event_type: 'Failed Logon',
      detected_at: '2023-10-27T08:13:12Z',
      event_timestamp: '2023-10-27T08:13:12Z',
      rule_id: 'R-AUTH-301',
      rule_name: 'Rapid Repeated Failed Logins (Brute Force)',
      rule_description: 'Multiple authentication failures within rapid interval or anomalous user',
      mitre_id: 'T1110.001',
      anomaly_score: 65,
      asset_criticality: 82,
      forensic_score: 71,
      priority_tier: 'Medium',
      explanation: "28 failed SSH authentication attempts within 45 seconds targeting account 'root' from source 185.220.101.5.",
      status: 'Active',
      feature_breakdown: {
        process_lineage_entropy: 0.35,
        memory_execution_region: 0.20,
        network_activity_variance: 0.88,
        anomalous_logon_time: 0.90
      },
      raw_payload_fragment: `[SSHD_AUTH_FAIL] pam_unix(sshd:auth): authentication failure; logname= uid=0 euid=0 tty=ssh ruser= rhost=185.220.101.5  user=root\n[WARN] Maximum authentication attempts exceeded for root.`
    });

    this.anomalies.push({
      id: 'ANM-5512-D',
      event_id: 'EVT-4492-D',
      host_id: 'WKSTN-4492',
      event_type: 'File Creation',
      detected_at: '2023-10-27T08:12:45Z',
      event_timestamp: '2023-10-27T08:12:45Z',
      rule_id: 'R-FIL-204',
      rule_name: 'Sensitive Credential File Access',
      rule_description: 'Unauthorized access or exfiltration attempt on SAM, NTDS, or shadow files',
      mitre_id: 'T1003.002',
      anomaly_score: 82,
      asset_criticality: 88,
      forensic_score: 84,
      priority_tier: 'High',
      explanation: "Suspicious executable 'chrome.exe' (masqueraded) created 'C:\\Users\\Finance\\AppData\\Local\\Temp\\update_payload.vbs' with hidden attribute.",
      status: 'Active',
      feature_breakdown: {
        process_lineage_entropy: 0.82,
        memory_execution_region: 0.60,
        network_activity_variance: 0.45
      },
      raw_payload_fragment: `[NTFS_CREATE] TargetFile: C:\\Users\\Finance\\AppData\\Local\\Temp\\update_payload.vbs\n[ATTRIB] Hidden | System\n[CALL] CreateFileW (0x40000000) by PID 3928`
    });

    // 5. Seed Live Events Stream (matching image table and timestamps)
    this.events = [
      {
        id: 'EVT-4492-A',
        host_id: 'WKSTN-4492',
        event_type: 'Process Injection',
        process_name: 'lsass.exe',
        parent_process_name: 'powershell.exe',
        pid: 7742,
        parent_pid: 1094,
        user: 'SYSTEM',
        timestamp: '2023-10-27T08:14:22Z',
        score: 98,
        priority: 'Critical',
        metadata: {
          file_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
          command_line: 'powershell.exe -enc JABwAHIAbwBjAD0ARwBlAHQALQBQAHIAbwBjAGUAcwBzACAAbABzAGEAcwBz...',
          target_path: 'C:\\Windows\\System32\\lsass.exe',
          memory_protection: 'PAGE_EXECUTE_READWRITE (0x40)',
          granted_access: '0x1fffff',
          call_trace: 'ntdll.dll!NtCreateThreadEx+0x14|KERNELBASE.dll!CreateRemoteThread+0x38',
          raw_payload: rawTerminalFragment
        }
      },
      {
        id: 'EVT-DC01-B',
        host_id: 'SRV-DC-01',
        event_type: 'Registry Modification',
        process_name: 'regedit.exe',
        parent_process_name: 'cmd.exe',
        pid: 5120,
        parent_pid: 3012,
        user: 'admin_jdoe',
        timestamp: '2023-10-27T08:14:19Z',
        score: 74,
        priority: 'High',
        metadata: {
          file_hash: '4a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a9b8c7d6e5f4a3b',
          command_line: 'reg add HKLM\\SYSTEM\\CurrentControlSet\\Control\\SecurityProviders\\WDigest /v UseLogonCredential /t REG_DWORD /d 1 /f',
          target_path: 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\SecurityProviders\\WDigest',
          raw_payload: `[REG_SET] UseLogonCredential = 0x00000001 (DWORD)`
        }
      },
      {
        id: 'EVT-2210-C',
        host_id: 'WKSTN-2210',
        event_type: 'Network Connection',
        process_name: 'powershell.exe',
        parent_process_name: 'explorer.exe',
        pid: 4190,
        parent_pid: 1204,
        user: 'asmith',
        timestamp: '2023-10-27T08:13:55Z',
        score: 42,
        priority: 'Low',
        metadata: {
          file_hash: '9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e',
          command_line: 'powershell.exe -NoProfile -Command "Test-NetConnection internal-repo.corp -Port 443"',
          destination_ip: '10.0.8.50',
          destination_port: 443,
          raw_payload: `[TCP_SYN] 192.168.10.112:54820 -> 10.0.8.50:443 (ESTABLISHED)`
        }
      },
      {
        id: 'EVT-PROXY-C',
        host_id: 'PROXY-EXT-02',
        event_type: 'Failed Logon',
        process_name: 'sshd',
        parent_process_name: 'systemd',
        pid: 8819,
        parent_pid: 1,
        user: 'root',
        timestamp: '2023-10-27T08:13:12Z',
        score: 65,
        priority: 'Medium',
        metadata: {
          file_hash: '1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b',
          command_line: '/usr/sbin/sshd -D -R',
          source_ip: '185.220.101.5',
          destination_port: 22,
          logon_type: 'RemoteInteractive (SSH)',
          raw_payload: `[AUTH_FAIL] Invalid credentials supplied for user root from 185.220.101.5 port 42819`
        }
      },
      {
        id: 'EVT-4492-D',
        host_id: 'WKSTN-4492',
        event_type: 'File Creation',
        process_name: 'chrome.exe',
        parent_process_name: 'explorer.exe',
        pid: 3928,
        parent_pid: 1094,
        user: 'SYSTEM',
        timestamp: '2023-10-27T08:12:45Z',
        score: 82,
        priority: 'High',
        metadata: {
          file_hash: '7b8a9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b',
          command_line: '"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" --type=utility --utility-sub-type=network.mojom.NetworkService',
          target_path: 'C:\\Users\\Finance\\AppData\\Local\\Temp\\update_payload.vbs',
          raw_payload: `[FILE_WRITE] Offset 0x0, Length: 4096 bytes written to Temp directory`
        }
      },
      {
        id: 'EVT-SRV09-E',
        host_id: 'SRV-PROD-09',
        event_type: 'Privilege Escalation',
        process_name: 'sudo',
        parent_process_name: 'bash',
        pid: 6201,
        parent_pid: 5900,
        user: 'CORP\\admin_svc',
        timestamp: '2023-10-27T08:11:10Z',
        score: 88,
        priority: 'Critical',
        metadata: {
          file_hash: '2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d',
          command_line: 'sudo -u root /bin/bash -c "chmod +s /tmp/backdoor_helper"',
          target_path: '/tmp/backdoor_helper',
          raw_payload: `[SETUID] /tmp/backdoor_helper setuid bit configured by admin_svc`
        }
      },
      {
        id: 'EVT-DB-F',
        host_id: 'SRV-DB-MASTER',
        event_type: 'File Access',
        process_name: 'postgres',
        parent_process_name: 'systemd',
        pid: 1402,
        parent_pid: 1,
        user: 'postgres',
        timestamp: '2023-10-27T08:10:02Z',
        score: 18,
        priority: 'Info',
        metadata: {
          file_hash: '6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b',
          command_line: '/usr/lib/postgresql/15/bin/postgres -D /var/lib/postgresql/15/main',
          target_path: '/var/lib/postgresql/15/main/base/16384/24576',
          raw_payload: `[CHECKPOINT] WAL sequence written successfully, database healthy.`
        }
      }
    ];
  }

  public getStats(): SystemStats {
    const activeCount = this.anomalies.filter(a => a.status === 'Active' || a.status === 'Investigating').length;
    const criticalEvidence = this.evidence.filter(e => e.priority === 'Critical' || e.priority === 'High').length;
    const hostsOnline = this.assets.filter(a => a.status === 'Online').length;
    
    return {
      active_anomalies_count: activeCount,
      anomalies_rate_hr: '+3/hr',
      critical_evidence_24h: criticalEvidence,
      hosts_monitored: this.assets.length,
      hosts_online: hostsOnline,
      storage_used_percent: 84,
      total_events_count: this.events.length,
      active_case_id: this.activeCaseId
    };
  }

  // Cryptographic Chain of Custody Record Creation
  public addChainOfCustodyEntry(entry: Omit<ChainOfCustodyEntry, 'id' | 'tx_hash' | 'prev_tx_hash'>): ChainOfCustodyEntry {
    const lastEntry = this.custodyLedger[this.custodyLedger.length - 1];
    const prevTxHash = lastEntry ? lastEntry.tx_hash : '0x0000000000000000000000000000000000000000000000000000000000000000';
    
    // Hash chain computation: SHA256(prev_tx_hash + artifact_hash + timestamp + action + actor)
    const blockPayload = `${prevTxHash}:${entry.artifact_hash}:${entry.timestamp}:${entry.action}:${entry.actor}`;
    const txHash = '0x' + crypto.createHash('sha256').update(blockPayload).digest('hex').substring(0, 40);

    const newRecord: ChainOfCustodyEntry = {
      id: `COC-${Date.now().toString(36).toUpperCase()}`,
      evidence_id: entry.evidence_id,
      action: entry.action,
      timestamp: entry.timestamp,
      actor: entry.actor,
      description: entry.description,
      tx_hash: txHash,
      prev_tx_hash: prevTxHash,
      artifact_hash: entry.artifact_hash
    };

    this.custodyLedger.push(newRecord);
    return newRecord;
  }
}

export const forensicDb = new ForensicDatabase();
