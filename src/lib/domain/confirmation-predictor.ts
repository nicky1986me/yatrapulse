import type {
  AvailabilityStatus,
  ClassCode,
  ConfirmationPrediction,
  PredictionFactor,
} from '@/lib/schemas';

export interface PredictionInput {
  readonly status: AvailabilityStatus;
  readonly position: number;
  readonly classCode: ClassCode;
  readonly daysToDeparture: number;
}

const POOL_BASE: Record<Exclude<AvailabilityStatus, 'AVL' | 'RAC' | 'REGRET' | 'CANCELLED'>, number> = {
  GNWL: 0.9,
  WL: 0.9,
  RLWL: 0.65,
  PQWL: 0.48,
  TQWL: 0.34,
};

const POOL_DECAY: Record<Exclude<AvailabilityStatus, 'AVL' | 'RAC' | 'REGRET' | 'CANCELLED'>, number> = {
  GNWL: 0.022,
  WL: 0.022,
  RLWL: 0.032,
  PQWL: 0.042,
  TQWL: 0.06,
};

const CLASS_FACTOR: Record<ClassCode, number> = {
  SL: 1.05,
  '3A': 1.05,
  '3E': 1.05,
  '2S': 1.02,
  '2A': 0.92,
  CC: 0.92,
  '1A': 0.72,
  EC: 0.74,
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function classifyBand(probability: number): ConfirmationPrediction['confidenceBand'] {
  if (probability >= 75) return 'HIGH';
  if (probability >= 45) return 'MEDIUM';
  return 'LOW';
}

function classifyLabel(
  status: AvailabilityStatus,
  probability: number
): ConfirmationPrediction['label'] {
  if (status === 'AVL') return 'Confirmed';
  if (status === 'REGRET' || status === 'CANCELLED' || probability === 0) return 'Not Available';
  if (probability >= 75) return 'High Chance';
  if (probability >= 45) return 'Moderate';
  return 'Low Chance';
}

/**
 * Deterministic confirmation probability estimator based on waitlist pool,
 * coach berth capacity, queue depth, and days remaining to chart prep.
 */
export function calculateConfirmationPrediction(
  input: PredictionInput
): ConfirmationPrediction {
  const days = Math.max(0, input.daysToDeparture);

  if (input.status === 'AVL') {
    return {
      probability: 100,
      confidenceBand: 'HIGH',
      label: 'Confirmed',
      factors: [
        {
          key: 'inventory',
          impact: 'POSITIVE',
          summary: `${input.position} confirmed seats/berths open in live sandbox pool`,
        },
      ],
    };
  }

  if (input.status === 'REGRET' || input.status === 'CANCELLED') {
    return {
      probability: 0,
      confidenceBand: 'LOW',
      label: 'Not Available',
      factors: [
        {
          key: 'closed',
          impact: 'NEGATIVE',
          summary:
            input.status === 'CANCELLED'
              ? 'Booking has been cancelled'
              : 'Waitlist ceiling reached — no further reservations',
        },
      ],
    };
  }

  const horizonFactor = Math.min(1.12, 0.65 + 0.12 * Math.log2(days + 1));

  if (input.status === 'RAC') {
    const raw = Math.round(94 - input.position * 0.7 + (horizonFactor - 0.85) * 20);
    const probability = clamp(raw, 55, 98);
    return {
      probability,
      confidenceBand: classifyBand(probability),
      label: classifyLabel('RAC', probability),
      factors: [
        {
          key: 'rac_priority',
          impact: 'POSITIVE',
          summary: `RAC ${input.position} guarantees boarding and upgrades before chart preparation`,
        },
        {
          key: 'horizon',
          impact: days >= 5 ? 'POSITIVE' : 'NEUTRAL',
          summary: `${days} day(s) left for last-minute cancellations`,
        },
      ],
    };
  }

  const poolBase = POOL_BASE[input.status];
  const decayRate = POOL_DECAY[input.status];
  const classFactor = CLASS_FACTOR[input.classCode];
  const decay = Math.exp(-decayRate * Math.max(1, input.position));

  const probability = clamp(
    Math.round(100 * poolBase * classFactor * horizonFactor * decay),
    3,
    96
  );

  const factors: PredictionFactor[] = [
    {
      key: 'pool_type',
      impact: input.status === 'GNWL' || input.status === 'WL' ? 'POSITIVE' : 'NEGATIVE',
      summary:
        input.status === 'GNWL' || input.status === 'WL'
          ? 'General Waitlist (GNWL) carries highest cancellation churn priority'
          : `${input.status} pool has tighter berth turnover than GNWL`,
    },
    {
      key: 'queue_depth',
      impact: input.position <= 15 ? 'POSITIVE' : input.position <= 35 ? 'NEUTRAL' : 'NEGATIVE',
      summary: `Current queue depth ${input.status} ${input.position} in ${input.classCode}`,
    },
    {
      key: 'horizon',
      impact: days >= 10 ? 'POSITIVE' : days >= 3 ? 'NEUTRAL' : 'NEGATIVE',
      summary: `${days} day(s) remaining before final chart preparation`,
    },
  ];

  return {
    probability,
    confidenceBand: classifyBand(probability),
    label: classifyLabel(input.status, probability),
    factors,
  };
}
