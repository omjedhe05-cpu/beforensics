# BEFORENSICS — AI-Assisted Digital Forensics Monitoring Platform

**BEFORENSICS** is a full-stack digital forensics and threat detection platform that ingests live endpoint telemetry, detects suspicious anomalies using heuristic rules and ML explainability models, computes asset-weighted forensic value scores, and automatically preserves immutable evidence artifacts into an S3-compatible MinIO object store backed by a cryptographic SHA-256 chain-of-custody ledger.

---

## 🏗️ Architecture & Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, JetBrains Mono typography, custom dark security ops design system.
- **Backend API**: Node.js, Express, TypeScript, Zod schema validation, SHA-256 cryptographic engine (FIPS 180-4).
- **Metadata Database**: PostgreSQL 16 for telemetry events, rules, asset criticality profiles, and hash-chain transaction blocks.
- **Evidence Vault (Object Storage)**: MinIO (S3-Compatible) for memory dumps, PCAP captures, and file artifacts.
- **Orchestration**: Docker Compose.

---

## 🚀 Quick Start with Docker Compose

### Prerequisites
- Docker (v20.10+)
- Docker Compose (v2.0+)

### Start the Services
```bash
# Clone and navigate to the project directory
docker compose up -d --build
```

### Access Points
- **BEFORENSICS Dashboard**: [http://localhost:3000](http://localhost:3000)
- **MinIO S3 Console**: [http://localhost:9001](http://localhost:9001) (`beforensics_admin` / `beforensics_vault_secret_key`)
- **PostgreSQL Database**: `localhost:5432` (`postgres` / `beforensics_secret_pw`)

---

## 📡 API Endpoints & Curl Examples

### 1. Ingest Security Telemetry Event
```bash
curl -X POST http://localhost:3000/events \
  -H "Content-Type: application/json" \
  -d '{
    "host_id": "SRV-PROD-09",
    "event_type": "Process Injection",
    "process_name": "procdump.exe",
    "parent_process_name": "powershell.exe",
    "pid": 4512,
    "user": "CORP\\admin_svc",
    "timestamp": "2026-08-27T14:32:11.000Z",
    "metadata": {
      "command_line": "procdump.exe -ma lsass.exe C:\\temp\\lsass.dmp",
      "target_path": "C:\\Windows\\System32\\lsass.exe"
    }
  }'
```

### 2. Verify Evidence Artifact Cryptographic Integrity
Re-fetches the artifact from the MinIO vault, recalculates SHA-256 and MD5 hashes, and confirms integrity against the genesis chain-of-custody ledger.
```bash
curl http://localhost:3000/evidence/EV-20231024-001/verify
```

*Response:*
```json
{
  "verified": true,
  "status": "Verified Intact",
  "artifact_id": "EV-20231024-001",
  "expected_sha256": "8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc32e3a9",
  "computed_sha256": "8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc32e3a9",
  "storage_path": "minio://evidence-vault/evidence/EV-20231024-001/lsass_dump.raw",
  "integrity_proof": {
    "algorithm": "SHA-256 / FIPS 180-4",
    "storage_engine": "MinIO / S3 Object Store Layer",
    "chain_status": "Ledger Sequence Valid"
  }
}
```

### 3. Query Real-Time Event Stream
```bash
curl "http://localhost:3000/api/events?limit=50&priority=Critical"
```

### 4. Fetch Cryptographic Chain of Custody
```bash
curl http://localhost:3000/api/chain-of-custody
```

### 5. Simulate 4-Stage Attack Scenario
```bash
curl -X POST http://localhost:3000/api/simulator/attack-chain \
  -H "Content-Type: application/json" \
  -d '{"host_id": "SRV-PROD-09"}'
```

---

## 🧪 Forensic Value Scoring Formula
BEFORENSICS prioritizes threats using an asset-weighted scoring algorithm:

$$\text{Forensic Value} = (\text{Anomaly Score} \times 0.65) + (\text{Asset Criticality} \times 0.35)$$

- **Criticality Weights**: Domain Controllers (`98`), Database Masters (`96`), Production Workstations (`72`), Edge Proxies (`85`).
- **Priority Tiers**:
  - `Critical` ($\ge 85$): Auto-triggers immediate memory dump preservation & forensic sealing.
  - `High` ($65 - 84$): Auto-captures process metadata and logs.
  - `Medium` ($40 - 64$): Flagged for analyst investigation.
  - `Low` / `Info` ($< 40$): Retained in raw telemetry stream.

---

## 🔒 Tamper-Proof Chain of Custody
Each evidence operation creates a block chained to the previous transaction:
$$\text{tx\_hash} = \text{SHA256}(\text{id} + \text{evidence\_id} + \text{action} + \text{timestamp} + \text{actor} + \text{artifact\_hash} + \text{prev\_tx\_hash})$$

Any modification to stored artifacts immediately causes a hash mismatch in `/evidence/:id/verify` and flags a tampering alert in the dashboard.
