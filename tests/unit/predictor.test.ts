import { describe, expect, it } from 'vitest';
import { calculateConfirmationPrediction } from '@/lib/domain/confirmation-predictor';

describe('Confirmation probability predictor', () => {
  it('returns 100% Confirmed for AVL and 0% Not Available for REGRET/CANCELLED', () => {
    const avl = calculateConfirmationPrediction({
      status: 'AVL',
      position: 18,
      classCode: '3A',
      daysToDeparture: 5,
    });
    expect(avl.probability).toBe(100);
    expect(avl.confidenceBand).toBe('HIGH');
    expect(avl.label).toBe('Confirmed');

    const regret = calculateConfirmationPrediction({
      status: 'REGRET',
      position: 0,
      classCode: 'SL',
      daysToDeparture: 10,
    });
    expect(regret.probability).toBe(0);
    expect(regret.label).toBe('Not Available');
  });

  it('is strictly monotonic with waitlist depth', () => {
    const wl5 = calculateConfirmationPrediction({
      status: 'GNWL',
      position: 5,
      classCode: '3A',
      daysToDeparture: 12,
    });
    const wl25 = calculateConfirmationPrediction({
      status: 'GNWL',
      position: 25,
      classCode: '3A',
      daysToDeparture: 12,
    });
    const wl80 = calculateConfirmationPrediction({
      status: 'GNWL',
      position: 80,
      classCode: '3A',
      daysToDeparture: 12,
    });

    expect(wl5.probability).toBeGreaterThan(wl25.probability);
    expect(wl25.probability).toBeGreaterThan(wl80.probability);
  });

  it('orders pool priority GNWL > RLWL > PQWL > TQWL at same position', () => {
    const common = { position: 12, classCode: '3A' as const, daysToDeparture: 14 };
    const gnwl = calculateConfirmationPrediction({ ...common, status: 'GNWL' });
    const rlwl = calculateConfirmationPrediction({ ...common, status: 'RLWL' });
    const pqwl = calculateConfirmationPrediction({ ...common, status: 'PQWL' });
    const tqwl = calculateConfirmationPrediction({ ...common, status: 'TQWL' });

    expect(gnwl.probability).toBeGreaterThan(rlwl.probability);
    expect(rlwl.probability).toBeGreaterThan(pqwl.probability);
    expect(pqwl.probability).toBeGreaterThan(tqwl.probability);
  });

  it('scores longer horizon >= shorter horizon for identical waitlist position', () => {
    const near = calculateConfirmationPrediction({
      status: 'GNWL',
      position: 18,
      classCode: '3A',
      daysToDeparture: 1,
    });
    const far = calculateConfirmationPrediction({
      status: 'GNWL',
      position: 18,
      classCode: '3A',
      daysToDeparture: 28,
    });
    expect(far.probability).toBeGreaterThanOrEqual(near.probability);
    expect(far.factors.length).toBeGreaterThan(0);
  });
});
