import { describe, expect, it } from 'vitest';
import { CreateBookingRequestSchema } from '@/lib/schemas';
import { getWeekdayCode } from '@/lib/date';
import { SandboxRailProvider } from '@/lib/providers/sandbox/SandboxRailProvider';
import { createSandboxStore } from '@/lib/providers/sandbox/sandbox-store';

describe('Rail Intelligence v2: Schedule Accuracy, Coaches, Running Status & Station Board', () => {
  it('filters trains by weekday runningDays on journeyDate while allowing includeNonRunning override', async () => {
    const provider = new SandboxRailProvider(
      createSandboxStore(),
      () => new Date('2026-11-27T06:00:00Z')
    );

    // 2026-12-03 is Thursday; 22436 Varanasi Vande Bharat does not run on THU
    expect(getWeekdayCode('2026-12-03')).toBe('THU');
    const thuRes = await provider.searchTrains({
      from: 'NDLS',
      to: 'BSB',
      date: '2026-12-03',
      quota: 'GN',
    });
    expect(thuRes.trains.some((t) => t.trainNumber === '22436')).toBe(false);

    // 2026-12-04 is Friday; 22436 runs FRI
    expect(getWeekdayCode('2026-12-04')).toBe('FRI');
    const friRes = await provider.searchTrains({
      from: 'NDLS',
      to: 'BSB',
      date: '2026-12-04',
      quota: 'GN',
    });
    expect(friRes.trains.some((t) => t.trainNumber === '22436')).toBe(true);

    const allDaysRes = await provider.searchTrains({
      from: 'NDLS',
      to: 'BSB',
      date: '2026-12-03',
      quota: 'GN',
      includeNonRunning: true,
    });
    expect(allDaysRes.trains.some((t) => t.trainNumber === '22436')).toBe(true);
  });

  it('builds complete coach rake composition matching PNR allocator coach prefixes', async () => {
    const provider = new SandboxRailProvider(createSandboxStore());

    const rajdhaniLayout = await provider.getTrainCoachLayout('12952');
    expect(rajdhaniLayout.rakeType).toBe('LHB');
    expect(rajdhaniLayout.coaches.some((c) => c.coachCode === 'B4' && c.seatCapacity === 72)).toBe(true);
    expect(rajdhaniLayout.coaches.some((c) => c.coachCode === 'A2' && c.seatCapacity === 52)).toBe(true);
    expect(rajdhaniLayout.coaches.some((c) => c.coachCode === 'H1' && c.seatCapacity === 24)).toBe(true);

    const vbLayout = await provider.getTrainCoachLayout('22436');
    expect(vbLayout.rakeType).toBe('VANDE_BHARAT');
    expect(vbLayout.coaches.some((c) => c.coachCode === 'C3' && c.seatCapacity === 78)).toBe(true);
    expect(vbLayout.coaches.some((c) => c.coachCode === 'E1' && c.seatCapacity === 52)).toBe(true);
  });

  it('generates live running telemetry and full timetable for any Indian train', async () => {
    const provider = new SandboxRailProvider(
      createSandboxStore(),
      () => new Date('2026-11-28T06:30:00Z')
    );

    const schedule = await provider.getTrainSchedule('12809');
    expect(schedule.stops.length).toBeGreaterThan(5);
    expect(schedule.totalDistanceKm).toBeGreaterThan(1000);

    const status = await provider.getRunningStatus('12809', '2026-11-28');
    expect(status.stops.length).toBe(schedule.stops.length);
    expect(status.statusSummary.length).toBeGreaterThan(10);

    const board = await provider.getStationBoard({
      stationCode: 'CPH',
      windowHours: 8,
      direction: 'all',
    });
    expect(board.station.code).toBe('CPH');
    expect(board.entries.length).toBeGreaterThan(0);

    const lookup = await provider.lookupTrains('azad hind', 5);
    expect(lookup.some((t) => t.trainNumber === '12129')).toBe(true);
  });

  it('scales quoteFare by segment distanceRatio and enforces LD/SS/CU quota rules', async () => {
    const provider = new SandboxRailProvider(
      createSandboxStore(),
      () => new Date('2026-11-28T06:00:00Z')
    );

    const fullFare = await provider.quoteFare({
      trainNumber: '12809',
      classCode: '3A',
      quota: 'GN',
      passengerCount: 1,
    });
    const partialFare = await provider.quoteFare({
      trainNumber: '12809',
      from: 'CPH',
      to: 'HWH',
      classCode: '3A',
      quota: 'GN',
      passengerCount: 1,
    });
    expect(partialFare.totalFareInr).toBeLessThan(fullFare.totalFareInr);

    // LD quota rejects adult male without eligibility
    const invalidLd = CreateBookingRequestSchema.safeParse({
      trainNumber: '12952',
      from: 'NDLS',
      to: 'MMCT',
      journeyDate: '2026-12-05',
      classCode: '3A',
      quota: 'LD',
      passengers: [{ name: 'Rahul Rao', age: 29, gender: 'M', berthPreference: 'LB' }],
      contactEmail: 'r@example.com',
      contactPhone: '9876543210',
    });
    expect(invalidLd.success).toBe(false);

    // SS quota accepts 60+ male and rejects <60 male
    const validSs = CreateBookingRequestSchema.safeParse({
      trainNumber: '12952',
      from: 'NDLS',
      to: 'MMCT',
      journeyDate: '2026-12-05',
      classCode: '3A',
      quota: 'SS',
      passengers: [{ name: 'Suresh Iyer', age: 64, gender: 'M', berthPreference: 'LB' }],
      contactEmail: 's@example.com',
      contactPhone: '9876543210',
    });
    expect(validSs.success).toBe(true);

    // CU quota opens AVL within 24h and shows REGRET further out
    const farCu = await provider.searchTrains({
      from: 'NDLS',
      to: 'MMCT',
      date: '2026-12-10',
      quota: 'CU',
    });
    expect(farCu.trains[0]?.classes.every((c) => c.status === 'REGRET')).toBe(true);

    const nearCu = await provider.searchTrains({
      from: 'NDLS',
      to: 'MMCT',
      date: '2026-11-28',
      quota: 'CU',
    });
    expect(nearCu.trains[0]?.classes.some((c) => c.status === 'AVL')).toBe(true);
  });
});
