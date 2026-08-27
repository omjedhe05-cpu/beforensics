import { PriorityTier } from './types';

// Host Asset Criticality lookup (0 - 100)
export const ASSET_CRITICALITY_MAP: Record<string, { name: string; type: string; criticality: number }> = {
  'SRV-DC-01': { name: 'Domain Controller Primary', type: 'Domain Controller', criticality: 98 },
  'SRV-PROD-09': { name: 'Production App Node 09', type: 'Production Server', criticality: 92 },
  'SRV-DB-MASTER': { name: 'Core PostgreSQL Master', type: 'Database Server', criticality: 96 },
  'WKSTN-4492': { name: 'Executive Finance Workstation', type: 'Production Workstation', criticality: 88 },
  'WKSTN-2210': { name: 'Engineering Workstation', type: 'Production Workstation', criticality: 65 },
  'PROXY-EXT-02': { name: 'Edge DMZ Proxy Gateway', type: 'Proxy Gateway', criticality: 82 },
  'DEV-SANDBOX-04': { name: 'Developer Test Node', type: 'Cloud Server', criticality: 40 }
};

export interface ForensicScoreResult {
  anomaly_score: number;
  asset_criticality: number;
  forensic_score: number;
  priority_tier: PriorityTier;
  formula_breakdown: {
    anomaly_weight: number; // 0.65
    asset_weight: number;   // 0.35
    anomaly_contribution: number;
    asset_contribution: number;
  };
}

export class ScoringEngine {
  private readonly ANOMALY_WEIGHT = 0.65;
  private readonly ASSET_WEIGHT = 0.35;

  public getAssetCriticality(hostId: string): number {
    if (ASSET_CRITICALITY_MAP[hostId]) {
      return ASSET_CRITICALITY_MAP[hostId].criticality;
    }
    // Default criticality based on host naming convention
    if (hostId.startsWith('SRV-') || hostId.startsWith('DC-')) return 85;
    if (hostId.startsWith('WKSTN-')) return 60;
    if (hostId.startsWith('PROXY-')) return 75;
    return 50;
  }

  /**
   * Transparent weighted scoring formula:
   * forensic_score = (anomaly_score * 0.65) + (asset_criticality * 0.35)
   */
  public computeForensicValue(anomalyScore: number, hostId: string): ForensicScoreResult {
    const assetCriticality = this.getAssetCriticality(hostId);
    
    const anomalyContribution = Math.round(anomalyScore * this.ANOMALY_WEIGHT);
    const assetContribution = Math.round(assetCriticality * this.ASSET_WEIGHT);
    const forensicScore = Math.min(100, Math.max(0, anomalyContribution + assetContribution));

    let priorityTier: PriorityTier = 'Low';
    if (forensicScore >= 85) {
      priorityTier = 'Critical';
    } else if (forensicScore >= 65) {
      priorityTier = 'High';
    } else if (forensicScore >= 45) {
      priorityTier = 'Medium';
    } else if (forensicScore >= 20) {
      priorityTier = 'Low';
    } else {
      priorityTier = 'Info';
    }

    return {
      anomaly_score: anomalyScore,
      asset_criticality: assetCriticality,
      forensic_score: forensicScore,
      priority_tier: priorityTier,
      formula_breakdown: {
        anomaly_weight: this.ANOMALY_WEIGHT,
        asset_weight: this.ASSET_WEIGHT,
        anomaly_contribution: anomalyContribution,
        asset_contribution: assetContribution
      }
    };
  }
}
