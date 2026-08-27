import crypto from 'crypto';
import { AnomalyRecord, EvidenceArtifact, ForensicEvent, PriorityTier } from './types';
import { forensicDb, objectStorage } from './db';

export class EvidencePreservationPipeline {
  /**
   * Automatically or manually captures evidence artifact for an anomaly
   */
  public async preserveEvidence(
    anomaly: AnomalyRecord,
    event?: ForensicEvent,
    actor: string = 'System Automated Preservation Daemon'
  ): Promise<EvidenceArtifact> {
    const artifactId = `EV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
    const timestampUtc = new Date().toISOString().replace('T', ' ').slice(0, 19);

    // Determine artifact type & filename
    let artifactType: EvidenceArtifact['type'] = 'Process Snapshot';
    let filename = `${anomaly.event_type.toLowerCase().replace(/\s+/g, '_')}_capture.json`;

    if (anomaly.event_type === 'Process Injection' || anomaly.rule_id === 'R-SIG-449') {
      artifactType = 'Memory Dump';
      filename = 'lsass_dump.raw';
    } else if (anomaly.event_type === 'File Creation' || anomaly.event_type === 'File Access') {
      artifactType = 'File';
      filename = 'payload_artifact.bin';
    } else if (anomaly.event_type === 'Network Connection') {
      artifactType = 'PCAP';
      filename = 'network_traffic_stream.pcapng';
    } else if (anomaly.event_type === 'Registry Modification' || anomaly.event_type === 'Failed Logon') {
      artifactType = 'Log File';
      filename = 'security_event_log.evtx';
    }

    // Bundle artifact data
    const artifactBundle = {
      evidence_header: {
        artifact_id: artifactId,
        anomaly_id: anomaly.id,
        rule_triggered: `${anomaly.rule_id} - ${anomaly.rule_name}`,
        host_id: anomaly.host_id,
        capture_timestamp_utc: timestampUtc,
        forensic_priority: anomaly.priority_tier,
        mitre_attack_technique: anomaly.mitre_id
      },
      telemetry_context: {
        event_id: anomaly.event_id,
        event_type: anomaly.event_type,
        explanation: anomaly.explanation,
        ml_feature_weights: anomaly.feature_breakdown
      },
      raw_payload_fragment: anomaly.raw_payload_fragment,
      event_metadata: event ? event.metadata : { note: 'Historical state captured' },
      preservation_seal: {
        sealed_by: actor,
        seal_version: 'BEFORENSICS-CRYPT-v2.4',
        environment: 'Cloud Run Sandbox Vault'
      }
    };

    const serializedContent = JSON.stringify(artifactBundle, null, 2);
    const storageKey = `evidence/${artifactId}/${filename}`;
    
    // Store in MinIO / S3 object store
    const { sha256, md5, size } = objectStorage.putObject(storageKey, serializedContent);

    // Format size string
    const sizeFormatted = size > 1024 * 1024 
      ? `${(size / (1024 * 1024)).toFixed(1)} MB` 
      : `${(size / 1024).toFixed(1)} KB`;

    const evidenceRecord: EvidenceArtifact = {
      id: artifactId,
      anomaly_id: anomaly.id,
      name: filename,
      type: artifactType,
      size_bytes: size,
      size_formatted: sizeFormatted,
      sha256_hash: sha256,
      md5_hash: md5,
      capture_timestamp: timestampUtc,
      priority: anomaly.priority_tier,
      host_id: anomaly.host_id,
      storage_path: `s3://beforensics-vault-raw/case-4429x/${artifactId}/${filename}`,
      content_json: serializedContent,
      verified_status: 'Verified Intact',
      last_verified_at: new Date().toISOString()
    };

    // Save to Database
    forensicDb.evidence.unshift(evidenceRecord);

    // Write Hash-Chained Chain-of-Custody record
    forensicDb.addChainOfCustodyEntry({
      evidence_id: artifactId,
      action: 'Acquisition Completed',
      timestamp: new Date().toISOString(),
      actor,
      description: `Preserved artifact '${filename}' for Anomaly ${anomaly.id} on host ${anomaly.host_id}. SHA-256 calculated & sealed into MinIO storage.`,
      artifact_hash: sha256
    });

    // Update anomaly status to Preserved
    anomaly.status = 'Preserved';
    anomaly.evidence_id = artifactId;

    return evidenceRecord;
  }
}

export const evidencePipeline = new EvidencePreservationPipeline();
