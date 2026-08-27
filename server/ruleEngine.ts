import { ForensicEvent, Rule, AnomalyRecord, MLScoreContributors } from './types';

export const DEFAULT_RULES: Rule[] = [
  {
    id: 'R-SIG-449',
    name: 'LSASS Memory Dump & Injection',
    category: 'Memory',
    description: 'Process accessed or injected into lsass.exe for credential dumping',
    severity: 'Critical',
    base_score: 95,
    mitre_id: 'T1003.001',
    enabled: true,
    condition: {
      field: 'process_name',
      operator: 'custom',
      value: (event: ForensicEvent) => {
        const pName = (event.process_name || '').toLowerCase();
        const cmd = (event.metadata?.command_line || '').toLowerCase();
        const target = (event.metadata?.target_path || '').toLowerCase();
        const callTrace = (event.metadata?.call_trace || '').toLowerCase();
        
        return (
          pName.includes('procdump') ||
          pName.includes('mimikatz') ||
          cmd.includes('lsass') ||
          target.includes('lsass') ||
          callTrace.includes('lsass') ||
          event.event_type === 'Process Injection'
        );
      }
    }
  },
  {
    id: 'R-BHV-102',
    name: 'Suspicious Encoded PowerShell Execution',
    category: 'Process',
    description: 'PowerShell spawned with base64 encoded command or hidden window flags',
    severity: 'High',
    base_score: 78,
    mitre_id: 'T1059.001',
    enabled: true,
    condition: {
      field: 'command_line',
      operator: 'custom',
      value: (event: ForensicEvent) => {
        const cmd = (event.metadata?.command_line || '').toLowerCase();
        const proc = (event.process_name || '').toLowerCase();
        return (
          (proc.includes('powershell') || proc.includes('cmd.exe')) &&
          (cmd.includes('-enc') || cmd.includes('-encodedcommand') || cmd.includes('-w hidden') || cmd.includes('downloadstring') || cmd.includes('iex'))
        );
      }
    }
  },
  {
    id: 'R-FIL-204',
    name: 'Sensitive Credential File Access',
    category: 'File',
    description: 'Unauthorized access or exfiltration attempt on SAM, NTDS, or shadow files',
    severity: 'Critical',
    base_score: 90,
    mitre_id: 'T1003.002',
    enabled: true,
    condition: {
      field: 'target_path',
      operator: 'custom',
      value: (event: ForensicEvent) => {
        const target = (event.metadata?.target_path || '').toLowerCase();
        const cmd = (event.metadata?.command_line || '').toLowerCase();
        return (
          target.includes('system32\\config\\sam') ||
          target.includes('ntds.dit') ||
          target.includes('/etc/shadow') ||
          target.includes('.aws/credentials') ||
          target.includes('id_rsa') ||
          cmd.includes('vssadmin delete shadows')
        );
      }
    }
  },
  {
    id: 'R-AUTH-301',
    name: 'Rapid Repeated Failed Logins (Brute Force)',
    category: 'Authentication',
    description: 'Multiple authentication failures within rapid interval or anomalous user',
    severity: 'Medium',
    base_score: 65,
    mitre_id: 'T1110.001',
    enabled: true,
    condition: {
      field: 'event_type',
      operator: 'custom',
      value: (event: ForensicEvent) => {
        return event.event_type === 'Failed Logon' && (event.user === 'root' || event.user === 'administrator' || event.user === 'admin_svc');
      }
    }
  },
  {
    id: 'R-AUTH-305',
    name: 'Anomalous Off-Hours Privileged Logon',
    category: 'Authentication',
    description: 'Privileged user logon observed outside standard operational shift',
    severity: 'High',
    base_score: 72,
    mitre_id: 'T1078.002',
    enabled: true,
    condition: {
      field: 'timestamp',
      operator: 'custom',
      value: (event: ForensicEvent) => {
        try {
          const date = new Date(event.timestamp);
          const hour = date.getUTCHours();
          // Flag between 00:00 and 05:00 UTC for admin accounts
          const isOffHours = hour >= 0 && hour <= 5;
          const isPrivileged = event.user.includes('admin') || event.user === 'SYSTEM' || event.user === 'root';
          return (event.event_type === 'Successful Logon' || event.event_type === 'Privilege Escalation') && isOffHours && isPrivileged;
        } catch {
          return false;
        }
      }
    }
  },
  {
    id: 'R-NET-502',
    name: 'Suspicious High-Volume Data Egress',
    category: 'Network',
    description: 'Outbound network connection to unrated external IP with high transfer volume',
    severity: 'High',
    base_score: 76,
    mitre_id: 'T1048.003',
    enabled: true,
    condition: {
      field: 'destination_ip',
      operator: 'custom',
      value: (event: ForensicEvent) => {
        const dest = event.metadata?.destination_ip || '';
        const port = event.metadata?.destination_port;
        // Non-private external IP and unusual ports
        const isExternal = dest && !dest.startsWith('10.') && !dest.startsWith('192.168.') && !dest.startsWith('172.16.');
        return event.event_type === 'Network Connection' && isExternal && (port === 4444 || port === 8080 || port === 9001 || port === 1337);
      }
    }
  },
  {
    id: 'R-LIN-601',
    name: 'Unusual Parent-Child Process Lineage',
    category: 'Process',
    description: 'Suspicious shell spawned from non-interactive system service or web server',
    severity: 'High',
    base_score: 82,
    mitre_id: 'T1059.003',
    enabled: true,
    condition: {
      field: 'parent_process_name',
      operator: 'custom',
      value: (event: ForensicEvent) => {
        const parent = (event.parent_process_name || '').toLowerCase();
        const proc = (event.process_name || '').toLowerCase();
        return (
          (parent.includes('w3wp.exe') || parent.includes('httpd') || parent.includes('nginx') || parent.includes('sqlservr.exe')) &&
          (proc.includes('cmd.exe') || proc.includes('powershell.exe') || proc.includes('sh') || proc.includes('bash'))
        );
      }
    }
  }
];

export class RuleEngine {
  private rules: Rule[];

  constructor(customRules?: Rule[]) {
    this.rules = customRules || [...DEFAULT_RULES];
  }

  public getRules(): Rule[] {
    return this.rules;
  }

  public setRules(rules: Rule[]): void {
    this.rules = rules;
  }

  public updateRule(id: string, updates: Partial<Rule>): Rule | null {
    const idx = this.rules.findIndex(r => r.id === id);
    if (idx === -1) return null;
    this.rules[idx] = { ...this.rules[idx], ...updates };
    return this.rules[idx];
  }

  public addRule(rule: Rule): Rule {
    this.rules.push(rule);
    return rule;
  }

  public evaluateEvent(event: ForensicEvent): { matchedRule: Rule; anomalyScore: number; explanation: string; featureBreakdown: MLScoreContributors } | null {
    for (const rule of this.rules) {
      if (!rule.enabled) continue;

      let matches = false;
      if (rule.condition.operator === 'custom' && typeof rule.condition.value === 'function') {
        matches = rule.condition.value(event);
      } else if (rule.condition.operator === 'equals') {
        matches = (event as any)[rule.condition.field] === rule.condition.value;
      } else if (rule.condition.operator === 'contains') {
        const val = String((event as any)[rule.condition.field] || (event.metadata as any)?.[rule.condition.field] || '').toLowerCase();
        matches = val.includes(String(rule.condition.value).toLowerCase());
      }

      if (matches) {
        // Calculate dynamic anomaly score variance
        const jitter = Math.floor(Math.random() * 8) - 4;
        const anomalyScore = Math.min(100, Math.max(10, rule.base_score + jitter));
        
        const explanation = `Triggered Rule ${rule.id} [${rule.name}]: ${rule.description}. Detected ${event.event_type} by process '${event.process_name}' (PID: ${event.pid}) on host ${event.host_id}.`;

        // Compute ML feature contributor weights
        const featureBreakdown: MLScoreContributors = {
          process_lineage_entropy: rule.category === 'Process' || rule.category === 'Memory' ? Number((0.75 + Math.random() * 0.22).toFixed(2)) : 0.25,
          memory_execution_region: rule.category === 'Memory' ? Number((0.80 + Math.random() * 0.18).toFixed(2)) : Number((0.20 + Math.random() * 0.30).toFixed(2)),
          network_activity_variance: rule.category === 'Network' ? Number((0.78 + Math.random() * 0.20).toFixed(2)) : Number((0.15 + Math.random() * 0.25).toFixed(2)),
          anomalous_logon_time: rule.category === 'Authentication' ? 0.85 : undefined,
          high_data_egress: rule.category === 'Network' ? 0.74 : undefined
        };

        return {
          matchedRule: rule,
          anomalyScore,
          explanation,
          featureBreakdown
        };
      }
    }

    return null;
  }
}
