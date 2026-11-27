import { describe, expect, it } from 'vitest';
import { SandboxRailProvider } from '@/lib/providers/sandbox/SandboxRailProvider';
import { createSandboxStore } from '@/lib/providers/sandbox/sandbox-store';

describe('ConfirmTkt smart boarding extension & chart simulation', () => {
  it('surfaces BOARDING_EXTEND when intermediate segment is waitlisted but earlier hub is confirmed', async () => {
    const provider = new SandboxRailProvider(
      createSandboxStore(),
      () => new Date('2026-11-27T06:00:00Z')
    );

    const result = await provider.searchTrains({
      from: 'KOTA',
      to: 'MMCT',
      date: '2026-12-05',
      quota: 'GN',
    });

    const boardingAlt = result.alternateRoutes.find(
      (alt) => alt.kind === 'BOARDING_EXTEND'
    );
    expect(boardingAlt).toBeDefined();
    expect(boardingAlt?.boardingStationCode).toBe('KOTA');
    expect(boardingAlt?.combinedConfirmationProbability).toBeGreaterThanOrEqual(85);
    expect(boardingAlt?.legs[0]?.from).not.toBe('KOTA');
  });

  it('allows booking with explicit intermediate boardingStationCode and records it on PNR', async () => {
    const provider = new SandboxRailProvider(
      createSandboxStore(),
      () => new Date('2026-11-27T06:00:00Z')
    );

    const booking = await provider.createBooking({
      sessionId: 'boarding-session',
      request: {
        trainNumber: '12952',
        from: 'NDLS',
        to: 'MMCT',
        boardingStationCode: 'KOTA',
        journeyDate: '2026-12-05',
        classCode: '3A',
        quota: 'GN',
        passengers: [{ name: 'Kabir Mehta', age: 27, gender: 'M', berthPreference: 'LB' }],
        contactEmail: 'kabir@example.com',
        contactPhone: '9876543210',
        freeCancellation: false,
      },
    });

    expect(booking.boardingStationCode).toBe('KOTA');
    const pnr = await provider.lookupPnr(booking.pnr);
    expect(pnr?.boardingStationCode).toBe('KOTA');
  });

  it('simulates chart preparation for demo RAC/WL PNR and promotes eligible passengers to CNF', async () => {
    const provider = new SandboxRailProvider(
      createSandboxStore(),
      () => new Date('2026-11-27T06:00:00Z')
    );

    const updated = await provider.simulateChartPreparation('6849201157', 'any-session');
    expect(updated.chartStatus).toBe('CHART_PREPARED');
    expect(updated.overallStatus).toBe('CONFIRMED');
    expect(updated.passengers[0]?.currentStatus).toMatch(/^CNF\//);
  });
});
