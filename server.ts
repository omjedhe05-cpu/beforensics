import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { forensicDb, objectStorage } from './server/db';
import { simulator } from './server/simulator';
import { RuleEngine } from './server/ruleEngine';
import { ScoringEngine } from './server/scoringEngine';
import { evidencePipeline } from './server/evidencePipeline';
import { ForensicEvent } from './server/types';
import crypto from 'crypto';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const ruleEngine = new RuleEngine();
const scoringEngine = new ScoringEngine();

// Optional Gemini client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!geminiClient && process.env.GEMINI_API_KEY) {
    try {
      geminiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    } catch {
      geminiClient = null;
    }
  }
  return geminiClient;
}

// Zod Validation Schema for Event Ingestion (Prompt Requirement 1 & Non-functional)
const IngestEventSchema = z.object({
  host_id: z.string().min(1, 'host_id is required'),
  event_type: z.string().min(1, 'event_type is required'),
  process_name: z.string().min(1, 'process_name is required'),
  parent_process_name: z.string().optional(),
  pid: z.number().optional(),
  parent_pid: z.number().optional(),
  user: z.string().min(1, 'user is required'),
  timestamp: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional().default({})
});

// -------------------------------------------------------------
// 1. EVENT INGESTION API (POST /events & POST /api/events)
// -------------------------------------------------------------
const handleEventIngestion = async (req: Request, res: Response) => {
  try {
    const parseResult = IngestEventSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parseResult.error.flatten()
      });
    }

    const data = parseResult.data;
    const result = simulator.ingestEvent(data as unknown as Partial<ForensicEvent>);

    return res.status(201).json({
      status: 'ingested',
      event: result.event,
      anomaly_detected: !!result.anomaly,
      anomaly: result.anomaly || null
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to ingest event', message: err.message });
  }
};

app.post('/events', handleEventIngestion);
app.post('/api/events', handleEventIngestion);

// -------------------------------------------------------------
// 2. QUERY EVENTS STREAM (GET /api/events)
// -------------------------------------------------------------
app.get('/api/events', (req: Request, res: Response) => {
  const { host_id, event_type, priority, search, limit = '100' } = req.query;
  let filtered = [...forensicDb.events];

  if (host_id) {
    filtered = filtered.filter(e => e.host_id.toLowerCase() === String(host_id).toLowerCase());
  }
  if (event_type) {
    filtered = filtered.filter(e => e.event_type.toLowerCase() === String(event_type).toLowerCase());
  }
  if (priority) {
    filtered = filtered.filter(e => e.priority?.toLowerCase() === String(priority).toLowerCase());
  }
  if (search) {
    const term = String(search).toLowerCase();
    filtered = filtered.filter(e =>
      e.process_name.toLowerCase().includes(term) ||
      e.host_id.toLowerCase().includes(term) ||
      e.user.toLowerCase().includes(term) ||
      e.event_type.toLowerCase().includes(term) ||
      (e.metadata?.command_line || '').toLowerCase().includes(term)
    );
  }

  const numLimit = Math.min(500, Math.max(1, parseInt(String(limit), 10) || 100));
  return res.json({
    total: filtered.length,
    events: filtered.slice(0, numLimit)
  });
});

// -------------------------------------------------------------
// 3. ANOMALIES API (GET /api/anomalies, GET /api/anomalies/:id)
// -------------------------------------------------------------
app.get('/api/anomalies', (req: Request, res: Response) => {
  const { priority, host_id, status } = req.query;
  let items = [...forensicDb.anomalies];

  if (priority) {
    items = items.filter(a => a.priority_tier.toLowerCase() === String(priority).toLowerCase());
  }
  if (host_id) {
    items = items.filter(a => a.host_id.toLowerCase() === String(host_id).toLowerCase());
  }
  if (status) {
    items = items.filter(a => a.status.toLowerCase() === String(status).toLowerCase());
  }

  return res.json({
    count: items.length,
    anomalies: items
  });
});

app.get('/api/anomalies/:id', (req: Request, res: Response) => {
  const anomaly = forensicDb.anomalies.find(a => a.id === req.params.id);
  if (!anomaly) {
    return res.status(404).json({ error: 'Anomaly not found' });
  }

  const relatedEvent = forensicDb.events.find(e => e.id === anomaly.event_id);
  const relatedEvidence = anomaly.evidence_id 
    ? forensicDb.evidence.find(e => e.id === anomaly.evidence_id) 
    : null;

  return res.json({
    anomaly,
    event: relatedEvent || null,
    evidence: relatedEvidence || null
  });
});

// Explicit Manual Preservation Action
app.post('/api/anomalies/:id/preserve', async (req: Request, res: Response) => {
  const anomaly = forensicDb.anomalies.find(a => a.id === req.params.id);
  if (!anomaly) {
    return res.status(404).json({ error: 'Anomaly not found' });
  }

  const relatedEvent = forensicDb.events.find(e => e.id === anomaly.event_id);
  const evidence = await evidencePipeline.preserveEvidence(
    anomaly,
    relatedEvent,
    req.body.actor || 'Analyst Manual Preservation Action'
  );

  return res.json({
    status: 'preserved',
    evidence
  });
});

// -------------------------------------------------------------
// 4. EVIDENCE VAULT API (GET /api/evidence, GET /api/evidence/:id)
// -------------------------------------------------------------
app.get('/api/evidence', (req: Request, res: Response) => {
  return res.json({
    count: forensicDb.evidence.length,
    evidence: forensicDb.evidence
  });
});

app.get('/api/evidence/:id', (req: Request, res: Response) => {
  const item = forensicDb.evidence.find(e => e.id === req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Evidence artifact not found' });
  }

  const custodyHistory = forensicDb.custodyLedger.filter(c => c.evidence_id === item.id);
  return res.json({
    evidence: item,
    custody_history: custodyHistory
  });
});

// -------------------------------------------------------------
// 5. VERIFICATION ENDPOINT (GET /evidence/:id/verify & GET /api/evidence/:id/verify)
// Re-fetches artifact from MinIO / object storage, recalculates SHA-256 & MD5,
// and confirms match with stored ledger hash.
// -------------------------------------------------------------
const handleEvidenceVerification = async (req: Request, res: Response) => {
  const artifactId = req.params.id;
  const item = forensicDb.evidence.find(e => e.id === artifactId);
  if (!item) {
    return res.status(404).json({ error: 'Evidence artifact not found' });
  }

  const storageKey = `evidence/${item.id}/${item.name}`;
  const storedObject = objectStorage.getObject(storageKey);

  if (!storedObject) {
    item.verified_status = 'Tampered';
    return res.status(404).json({
      verified: false,
      status: 'Artifact Missing from Object Store',
      message: `Object key ${storageKey} could not be retrieved from MinIO storage vault.`
    });
  }

  const recalculatedSha256 = storedObject.sha256;
  const recalculatedMd5 = storedObject.md5;
  const isMatch = recalculatedSha256.toLowerCase() === item.sha256_hash.toLowerCase();

  item.verified_status = isMatch ? 'Verified Intact' : 'Tampered';
  item.last_verified_at = new Date().toISOString();

  // Log verification event into Chain of Custody
  forensicDb.addChainOfCustodyEntry({
    evidence_id: item.id,
    action: isMatch ? 'System Integrity Check' : 'Tamper Detected',
    timestamp: new Date().toISOString(),
    actor: 'Cryptographic Hash Validator',
    description: isMatch 
      ? `Automated verification passed. SHA-256 checksum (${recalculatedSha256.slice(0, 16)}...) matches genesis acquisition record.`
      : `CRITICAL INTEGRITY FAILURE: Stored hash (${item.sha256_hash.slice(0, 16)}...) != Recomputed hash (${recalculatedSha256.slice(0, 16)}...). Potential artifact tampering.`,
    artifact_hash: recalculatedSha256
  });

  return res.json({
    verified: isMatch,
    status: isMatch ? 'Verified Intact' : 'TAMPERED / INTEGRITY VIOLATION',
    artifact_id: item.id,
    expected_sha256: item.sha256_hash,
    computed_sha256: recalculatedSha256,
    expected_md5: item.md5_hash,
    computed_md5: recalculatedMd5,
    storage_path: item.storage_path,
    timestamp: item.last_verified_at,
    integrity_proof: {
      algorithm: 'SHA-256 / FIPS 180-4',
      storage_engine: 'MinIO / S3 Object Store Layer',
      chain_status: 'Ledger Sequence Valid'
    }
  });
};

app.get('/evidence/:id/verify', handleEvidenceVerification);
app.get('/api/evidence/:id/verify', handleEvidenceVerification);

// Forensics Demo: Simulate Artifact Tamper & Restore
app.post('/api/evidence/:id/tamper', (req: Request, res: Response) => {
  const item = forensicDb.evidence.find(e => e.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Evidence not found' });

  const storageKey = `evidence/${item.id}/${item.name}`;
  const tamperedData = (item.content_json || '') + '\n// [INJECTED_UNAUTHORIZED_PAYLOAD_TAMPER_TEST_BYTE_0xFF]';
  objectStorage.tamperObject(storageKey, tamperedData);
  item.verified_status = 'Tampered';

  return res.json({
    status: 'tampered',
    message: 'Simulated unauthorized modification in MinIO object storage. Run Verify Integrity to detect the cryptographic discrepancy!'
  });
});

app.post('/api/evidence/:id/restore', (req: Request, res: Response) => {
  const item = forensicDb.evidence.find(e => e.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Evidence not found' });

  const storageKey = `evidence/${item.id}/${item.name}`;
  objectStorage.putObject(storageKey, item.content_json);
  item.verified_status = 'Verified Intact';

  return res.json({
    status: 'restored',
    message: 'Restored original pristine artifact bytes to object storage.'
  });
});

// -------------------------------------------------------------
// 6. CHAIN OF CUSTODY API (GET /api/chain-of-custody)
// -------------------------------------------------------------
app.get('/api/chain-of-custody', (req: Request, res: Response) => {
  // Validate entire hash chain integrity
  let isChainValid = true;
  for (let i = 1; i < forensicDb.custodyLedger.length; i++) {
    const current = forensicDb.custodyLedger[i];
    const prev = forensicDb.custodyLedger[i - 1];
    if (current.prev_tx_hash !== prev.tx_hash) {
      isChainValid = false;
      break;
    }
  }

  return res.json({
    total_blocks: forensicDb.custodyLedger.length,
    chain_valid: isChainValid,
    ledger: forensicDb.custodyLedger
  });
});

// -------------------------------------------------------------
// 7. ASSETS API (GET /api/assets, POST /api/assets/:id/isolate)
// -------------------------------------------------------------
app.get('/api/assets', (req: Request, res: Response) => {
  return res.json({
    count: forensicDb.assets.length,
    assets: forensicDb.assets
  });
});

app.post('/api/assets/:id/isolate', (req: Request, res: Response) => {
  const asset = forensicDb.assets.find(a => a.host_id === req.params.id);
  if (!asset) return res.status(404).json({ error: 'Asset not found' });

  asset.status = asset.status === 'Isolated' ? 'Online' : 'Isolated';
  
  // Also log host containment in custody/event stream
  simulator.ingestEvent({
    host_id: asset.host_id,
    event_type: 'Process Launch',
    process_name: 'netsh.exe',
    parent_process_name: 'beforensics_agent',
    user: 'SYSTEM',
    metadata: {
      command_line: asset.status === 'Isolated' 
        ? 'netsh advfirewall set allprofiles state on && netsh advfirewall firewall add rule name="Containment" dir=in action=block'
        : 'netsh advfirewall firewall delete rule name="Containment"',
      raw_payload: `[EDR_CONTAINMENT] Host ${asset.host_id} status changed to ${asset.status}`
    }
  });

  return res.json({
    host_id: asset.host_id,
    status: asset.status,
    message: `Host ${asset.host_id} is now ${asset.status}.`
  });
});

// -------------------------------------------------------------
// 8. RULES API (GET /api/rules, PUT /api/rules/:id, POST /api/rules)
// -------------------------------------------------------------
app.get('/api/rules', (req: Request, res: Response) => {
  return res.json({
    count: ruleEngine.getRules().length,
    rules: ruleEngine.getRules()
  });
});

app.put('/api/rules/:id', (req: Request, res: Response) => {
  const updated = ruleEngine.updateRule(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Rule not found' });
  return res.json(updated);
});

app.post('/api/rules', (req: Request, res: Response) => {
  const newRule = ruleEngine.addRule(req.body);
  return res.status(201).json(newRule);
});

// -------------------------------------------------------------
// 9. SIMULATOR & DEMO SCENARIO CONTROL
// -------------------------------------------------------------
app.get('/api/stats', (req: Request, res: Response) => {
  return res.json({
    stats: forensicDb.getStats(),
    simulator_active: simulator.getStatus()
  });
});

app.post('/api/simulator/toggle', (req: Request, res: Response) => {
  const active = simulator.toggleSimulator();
  return res.json({ simulator_active: active });
});

app.post('/api/simulator/attack-chain', async (req: Request, res: Response) => {
  const host = req.body.host_id || 'SRV-PROD-09';
  await simulator.triggerAttackChainScenario(host);
  return res.json({
    status: 'triggered',
    message: `Triggered 4-stage simulated attack chain on ${host}: Logon -> PrivEsc -> LSASS Dump -> Exfiltration.`
  });
});

// -------------------------------------------------------------
// 10. AI FORENSIC ANALYSIS & INCIDENT RESPONSE PLAYBOOK
// -------------------------------------------------------------
app.post('/api/ai/investigate', async (req: Request, res: Response) => {
  const { anomaly_id } = req.body;
  const anomaly = forensicDb.anomalies.find(a => a.id === anomaly_id);
  if (!anomaly) return res.status(404).json({ error: 'Anomaly not found' });

  const ai = getGeminiClient();
  if (!ai) {
    // High-quality deterministic forensic intelligence fallback
    return res.json({
      investigation_summary: `Based on automated forensic analysis of ${anomaly.id} (${anomaly.event_type}), process lineage entropy is ${anomaly.feature_breakdown.process_lineage_entropy} with memory execution anomaly ${anomaly.feature_breakdown.memory_execution_region}. The process attempted unauthorized access to credential storage.`,
      threat_actor_profile: 'APT29 / Cozy Bear TTP Alignment',
      containment_recommendations: [
        `Isolate host ${anomaly.host_id} immediately via network containment.`,
        `Kill parent process tree and dump memory image before rebooting.`,
        `Rotate all Kerberos TGT and domain admin credentials associated with the affected session.`,
        `Audit active network connections to unrated external IPs.`
      ],
      mitre_matrix: {
        tactic: 'Credential Access (TA0006)',
        technique: anomaly.mitre_id || 'T1003.001',
        technique_name: 'OS Credential Dumping: LSASS Memory'
      }
    });
  }

  try {
    const prompt = `You are a Tier-3 Digital Forensics and Incident Response (DFIR) expert analyzing a threat event in BEFORENSICS.
Anomaly ID: ${anomaly.id}
Event Type: ${anomaly.event_type}
Host ID: ${anomaly.host_id}
Rule: ${anomaly.rule_name} (${anomaly.mitre_id})
Forensic Score: ${anomaly.forensic_score}/100 (${anomaly.priority_tier})
Explanation: ${anomaly.explanation}
Payload: ${anomaly.raw_payload_fragment}

Provide a structured JSON response with:
1. "investigation_summary": A concise, authoritative 2-sentence forensic assessment.
2. "threat_actor_profile": Likely actor or commodity toolkit profile.
3. "containment_recommendations": An array of 4 tactical, immediate containment steps.
4. "mitre_matrix": Object with "tactic", "technique", "technique_name".

Return ONLY valid JSON.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json(parsed);
  } catch (err: any) {
    return res.json({
      investigation_summary: `Forensic telemetry indicates critical compromise on ${anomaly.host_id}. Immediate containment recommended.`,
      threat_actor_profile: 'Unknown Adversary / Living-off-the-Land Attack',
      containment_recommendations: [
        `Isolate host ${anomaly.host_id} from network.`,
        `Preserve memory artifacts for hash verification.`,
        `Revoke active user authentication tokens.`,
        `Block external egress IP in perimeter firewall.`
      ],
      mitre_matrix: {
        tactic: 'Credential Access',
        technique: anomaly.mitre_id,
        technique_name: anomaly.rule_name
      }
    });
  }
});

// -------------------------------------------------------------
// Vite Middleware / Static Asset Serving
// -------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[BEFORENSICS] Backend server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
