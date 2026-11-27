import { describe, expect, it } from 'vitest';
import { SandboxRailProvider } from '@/lib/providers/sandbox/SandboxRailProvider';
import { createSandboxStore } from '@/lib/providers/sandbox/sandbox-store';

describe('SandboxRailProvider booking & PNR lifecycle', () => {
  it('matches stations by code, city, and alias', async () => {
    const provider = new SandboxRailProvider(createSandboxStore(), () => new Date('2026-11-27T06:00:00Z'));
    const byCode = await provider.searchStations('ndls');
    expect(byCode[0]?.code).toBe('NDLS');

    const byAlias = await provider.searchStations('bombay');
    expect(byAlias.some((s) => s.code === 'MMCT' || s.code === 'CSMT')).toBe(true);
  });

  it('creates booking, allocates coach/berth, decrements availability, and restores on cancel', async () => {
    const provider = new SandboxRailProvider(createSandboxStore(), () => new Date('2026-11-27T06:00:00Z'));
    const before = await provider.searchTrains({
      from: 'NDLS',
      to: 'MMCT',
      date: '2026-12-03',
      quota: 'GN',
    });
    const train = before.trains.find((t) => t.classes.some((c) => c.status === 'AVL' && c.availableCount >= 5));
    expect(train).toBeDefined();
    const cls = train!.classes.find((c) => c.status === 'AVL' && c.availableCount >= 5)!;
    const initialCount = cls.availableCount;

    const booking = await provider.createBooking({
      sessionId: 'session-1',
      idempotencyKey: 'idem-1',
      request: {
        trainNumber: train!.trainNumber,
        from: 'NDLS',
        to: 'MMCT',
        journeyDate: '2026-12-03',
        classCode: cls.classCode,
        quota: 'GN',
        passengers: [
          { name: 'Rohan Verma', age: 31, gender: 'M', berthPreference: 'LB' },
          { name: 'Priya Verma', age: 29, gender: 'F', berthPreference: 'UB' },
        ],
        contactEmail: 'rohan@example.com',
        contactPhone: '9876543210',
        freeCancellation: true,
      },
    });

    expect(booking.pnr).toMatch(/^\d{10}$/);
    expect(booking.bookingStatus).toBe('CONFIRMED');
    expect(booking.passengers[0]?.coach).toBeTruthy();

    const pnrRecord = await provider.lookupPnr(booking.pnr);
    expect(pnrRecord?.pnr).toBe(booking.pnr);

    const afterBook = await provider.searchTrains({
      from: 'NDLS',
      to: 'MMCT',
      date: '2026-12-03',
      quota: 'GN',
    });
    const updatedCls = afterBook.trains
      .find((t) => t.trainNumber === train!.trainNumber)!
      .classes.find((c) => c.classCode === cls.classCode)!;
    expect(updatedCls.availableCount).toBe(initialCount - 2);

    // Idempotent replay should return identical booking without decrementing again
    const replay = await provider.createBooking({
      sessionId: 'session-1',
      idempotencyKey: 'idem-1',
      request: {
        trainNumber: train!.trainNumber,
        from: 'NDLS',
        to: 'MMCT',
        journeyDate: '2026-12-03',
        classCode: cls.classCode,
        quota: 'GN',
        passengers: [
          { name: 'Rohan Verma', age: 31, gender: 'M', berthPreference: 'LB' },
          { name: 'Priya Verma', age: 29, gender: 'F', berthPreference: 'UB' },
        ],
        contactEmail: 'rohan@example.com',
        contactPhone: '9876543210',
        freeCancellation: true,
      },
    });
    expect(replay.pnr).toBe(booking.pnr);

    const cancelRes = await provider.cancelBooking(booking.pnr, 'session-1');
    expect(cancelRes.bookingStatus).toBe('CANCELLED');
    expect(cancelRes.refundAmountInr).toBeGreaterThan(0);

    const afterCancel = await provider.searchTrains({
      from: 'NDLS',
      to: 'MMCT',
      date: '2026-12-03',
      quota: 'GN',
    });
    const restoredCls = afterCancel.trains
      .find((t) => t.trainNumber === train!.trainNumber)!
      .classes.find((c) => c.classCode === cls.classCode)!;
    expect(restoredCls.availableCount).toBe(initialCount);

    await expect(provider.cancelBooking(booking.pnr, 'session-1')).rejects.toThrow(/already cancelled/i);
  });

  it('transitions exact sell-out from AVL to GNWL instead of showing AVL 0', async () => {
    const provider = new SandboxRailProvider(createSandboxStore(), () => new Date('2026-11-27T06:00:00Z'));
    await provider.createBooking({
      sessionId: 'session-sellout',
      request: {
        trainNumber: '12904',
        from: 'NZM',
        to: 'MMCT',
        journeyDate: '2026-12-09',
        classCode: '1A',
        quota: 'GN',
        passengers: [
          { name: 'Pax One', age: 30, gender: 'M', berthPreference: 'NONE' },
          { name: 'Pax Two', age: 31, gender: 'F', berthPreference: 'NONE' },
          { name: 'Pax Three', age: 32, gender: 'M', berthPreference: 'NONE' },
        ],
        contactEmail: 'sellout@example.com',
        contactPhone: '9876543210',
        freeCancellation: false,
      },
    });

    const after = await provider.searchTrains({
      from: 'NZM',
      to: 'MMCT',
      date: '2026-12-09',
      quota: 'GN',
    });
    const firstAc = after.trains
      .find((t) => t.trainNumber === '12904')!
      .classes.find((c) => c.classCode === '1A')!;
    expect(firstAc.status).toBe('GNWL');
    expect(firstAc.displayStatus).toBe('GNWL 1');
    expect(firstAc.prediction.probability).toBeLessThan(100);
  });

  it('supports Chhattisgarh hubs (CPH, BSP, R) including 1-letter code R and Confirm-First alternates', async () => {
    const provider = new SandboxRailProvider(createSandboxStore(), () => new Date('2026-11-27T06:00:00Z'));

    const cphMatches = await provider.searchStations('cph');
    expect(cphMatches[0]?.code).toBe('CPH');

    const rMatches = await provider.searchStations('r');
    expect(rMatches[0]?.code).toBe('R');

    const cphToCsmt = await provider.searchTrains({
      from: 'CPH',
      to: 'CSMT',
      date: '2026-12-05',
      quota: 'GN',
    });
    expect(cphToCsmt.trains.length).toBeGreaterThanOrEqual(2);
    expect(
      cphToCsmt.alternateRoutes.some((alt) => alt.kind === 'BOARDING_EXTEND')
    ).toBe(true);

    const cphToR = await provider.searchTrains({
      from: 'CPH',
      to: 'R',
      date: '2026-12-05',
      quota: 'GN',
    });
    expect(cphToR.trains.length).toBeGreaterThan(0);
  });
});
