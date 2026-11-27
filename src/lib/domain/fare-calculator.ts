import type { ClassCode, FareBreakdown, QuotaCode, TrainType } from '@/lib/schemas';

export interface FareCalculationInput {
  readonly baseFarePerPax: number;
  readonly trainType: TrainType;
  readonly classCode: ClassCode;
  readonly quota: QuotaCode;
  readonly passengerCount: number;
  readonly freeCancellation: boolean;
}

export interface RefundCalculationInput {
  readonly totalFareInr: number;
  readonly convenienceFeeTotal: number;
  readonly cancellationShieldTotal: number;
  readonly classCode: ClassCode;
  readonly passengerCount: number;
  readonly bookingStatus: 'CONFIRMED' | 'RAC' | 'WAITLISTED' | 'CANCELLED';
  readonly freeCancellation: boolean;
}

const AC_CLASSES = new Set<ClassCode>(['1A', '2A', '3A', '3E', 'CC', 'EC']);

const RESERVATION_CHARGE: Record<ClassCode, number> = {
  '1A': 60,
  EC: 60,
  '2A': 50,
  '3A': 40,
  '3E': 40,
  CC: 40,
  SL: 20,
  '2S': 15,
};

const SUPERFAST_CHARGE: Record<ClassCode, number> = {
  '1A': 75,
  EC: 75,
  '2A': 45,
  '3A': 45,
  '3E': 45,
  CC: 45,
  SL: 30,
  '2S': 15,
};

const TATKAL_CAP: Record<ClassCode, number> = {
  '1A': 500,
  EC: 500,
  '2A': 500,
  '3A': 400,
  '3E': 400,
  CC: 225,
  SL: 200,
  '2S': 15,
};

const CANCEL_FEE_PER_PAX: Record<ClassCode, number> = {
  '1A': 240,
  EC: 240,
  '2A': 200,
  '3A': 180,
  '3E': 180,
  CC: 180,
  SL: 120,
  '2S': 60,
};

/**
 * Authoritative server-side INR fare calculator.
 */
export function calculateFareBreakdown(input: FareCalculationInput): FareBreakdown {
  const reservationChargePerPax = RESERVATION_CHARGE[input.classCode];
  const superfastChargePerPax =
    input.trainType === 'MAIL_EXPRESS' ? 0 : SUPERFAST_CHARGE[input.classCode];

  let tatkalChargePerPax = 0;
  if (input.quota === 'TQ' || input.quota === 'PT') {
    const rate = input.classCode === '2S' ? 0.1 : 0.3;
    const raw = Math.round(input.baseFarePerPax * rate);
    const cap = TATKAL_CAP[input.classCode];
    tatkalChargePerPax = input.quota === 'PT' ? Math.round(Math.min(raw, cap) * 1.35) : Math.min(raw, cap);
  }

  const taxableSubtotal =
    input.baseFarePerPax +
    reservationChargePerPax +
    superfastChargePerPax +
    tatkalChargePerPax;

  const gstPerPax = AC_CLASSES.has(input.classCode) ? Math.round(taxableSubtotal * 0.05) : 0;
  const perPaxTotal = taxableSubtotal + gstPerPax;
  const convenienceFeeTotal = AC_CLASSES.has(input.classCode) ? 35 : 20;
  const cancellationShieldTotal = input.freeCancellation ? 99 * input.passengerCount : 0;

  const totalFareInr =
    perPaxTotal * input.passengerCount + convenienceFeeTotal + cancellationShieldTotal;

  return {
    currency: 'INR',
    baseFarePerPax: input.baseFarePerPax,
    reservationChargePerPax,
    superfastChargePerPax,
    tatkalChargePerPax,
    gstPerPax,
    convenienceFeeTotal,
    cancellationShieldTotal,
    passengerCount: input.passengerCount,
    totalFareInr,
  };
}

/**
 * Compute cancellation fee and refundable INR balance.
 */
export function calculateCancellationRefund(input: RefundCalculationInput): {
  cancellationFeeInr: number;
  refundAmountInr: number;
} {
  if (input.freeCancellation) {
    const fee = Math.min(input.totalFareInr, input.convenienceFeeTotal);
    return {
      cancellationFeeInr: fee,
      refundAmountInr: Math.max(0, input.totalFareInr - fee),
    };
  }

  const clerkagePerPax =
    input.bookingStatus === 'CONFIRMED' ? CANCEL_FEE_PER_PAX[input.classCode] : 60;
  const cancellationFeeInr = Math.min(
    input.totalFareInr,
    clerkagePerPax * input.passengerCount + input.convenienceFeeTotal
  );

  return {
    cancellationFeeInr,
    refundAmountInr: Math.max(0, input.totalFareInr - cancellationFeeInr),
  };
}
