import { describe, expect, it } from 'vitest';
import { recommendAlternateRoutes } from '@/lib/domain/alternate-route-recommender';
import { SandboxRailProvider } from '@/lib/providers/sandbox/SandboxRailProvider';
import { createSandboxStore } from '@/lib/providers/sandbox/sandbox-store';

describe('Alternate & split-route recommender', () => {
  it('surfaces class switch, split rail, or nearby terminal suggestions when direct route has WL', async () => {
    const provider = new SandboxRailProvider(createSandboxStore(), () => new Date('2026-11-27T06:00:00Z'));
    const result = await provider.searchTrains({
      from: 'NDLS',
      to: 'MMCT',
      date: '2026-12-01',
      quota: 'GN',
    });

    expect(result.trains.length).toBeGreaterThan(0);
    expect(result.alternateRoutes.length).toBeGreaterThan(0);
    for (const alt of result.alternateRoutes) {
      expect(alt.combinedConfirmationProbability).toBeGreaterThanOrEqual(70);
      expect(alt.legs.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('rejects split legs with layover under 45 minutes', () => {
    const suggestions = recommendAlternateRoutes({
      from: 'NDLS',
      to: 'MMCT',
      directTrains: [],
      firstLegs: [
        {
          trainNumber: '12952',
          trainName: 'Test Leg 1',
          from: 'NDLS',
          to: 'KOTA',
          departureTime: '10:00',
          arrivalTime: '14:00',
          arrivalDayOffset: 0,
          classCode: '3A',
          displayStatus: 'AVL 10',
          fareInr: 900,
          probability: 100,
        },
      ],
      secondLegs: [
        {
          trainNumber: '12904',
          trainName: 'Too Tight Leg 2',
          from: 'KOTA',
          to: 'MMCT',
          departureTime: '14:20',
          arrivalTime: '22:00',
          arrivalDayOffset: 0,
          classCode: '3A',
          displayStatus: 'AVL 8',
          fareInr: 1100,
          probability: 100,
        },
      ],
      nearbyTrains: [],
    });

    expect(suggestions.filter((s) => s.kind === 'SPLIT_RAIL')).toHaveLength(0);
  });
});
