import { describe, expect, it } from 'vitest';
import {
  calculateCancellationRefund,
  calculateFareBreakdown,
} from '@/lib/domain/fare-calculator';

describe('Server-side fare & refund calculator', () => {
  it('applies 5% GST on AC classes and 0% GST on Sleeper/2S', () => {
    const ac = calculateFareBreakdown({
      baseFarePerPax: 1500,
      trainType: 'RAJDHANI',
      classCode: '3A',
      quota: 'GN',
      passengerCount: 1,
      freeCancellation: false,
    });
    expect(ac.gstPerPax).toBeGreaterThan(0);

    const sl = calculateFareBreakdown({
      baseFarePerPax: 600,
      trainType: 'MAIL_EXPRESS',
      classCode: 'SL',
      quota: 'GN',
      passengerCount: 1,
      freeCancellation: false,
    });
    expect(sl.gstPerPax).toBe(0);
    expect(sl.superfastChargePerPax).toBe(0);
  });

  it('adds Tatkal surcharge for TQ quota and scales per-pax charges properly', () => {
    const single = calculateFareBreakdown({
      baseFarePerPax: 1200,
      trainType: 'SUPERFAST',
      classCode: '3A',
      quota: 'TQ',
      passengerCount: 1,
      freeCancellation: true,
    });
    const double = calculateFareBreakdown({
      baseFarePerPax: 1200,
      trainType: 'SUPERFAST',
      classCode: '3A',
      quota: 'TQ',
      passengerCount: 2,
      freeCancellation: true,
    });

    expect(single.tatkalChargePerPax).toBeGreaterThan(0);
    expect(single.cancellationShieldTotal).toBeGreaterThan(0);
    expect(double.totalFareInr).toBeGreaterThan(single.totalFareInr);
    expect(double.convenienceFeeTotal).toBe(single.convenienceFeeTotal);
  });

  it('calculates full refund minus convenience when freeCancellation is active', () => {
    const refund = calculateCancellationRefund({
      totalFareInr: 3200,
      convenienceFeeTotal: 35,
      cancellationShieldTotal: 149,
      classCode: '3A',
      passengerCount: 2,
      bookingStatus: 'CONFIRMED',
      freeCancellation: true,
    });
    expect(refund.cancellationFeeInr).toBe(35);
    expect(refund.refundAmountInr).toBe(3200 - 35);

    const standard = calculateCancellationRefund({
      totalFareInr: 3200,
      convenienceFeeTotal: 35,
      cancellationShieldTotal: 0,
      classCode: '3A',
      passengerCount: 2,
      bookingStatus: 'CONFIRMED',
      freeCancellation: false,
    });
    expect(standard.cancellationFeeInr).toBeGreaterThan(35);
    expect(standard.refundAmountInr).toBeLessThan(3200 - 35);
  });
});
