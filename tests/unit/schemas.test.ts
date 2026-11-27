import { describe, expect, it } from 'vitest';
import {
  CreateBookingRequestSchema,
  PnrNumberSchema,
  TrainSearchQuerySchema,
  isValidCalendarDate,
} from '@/lib/schemas';

describe('Schema contracts & tampering defense', () => {
  it('validates real calendar dates and rejects impossible dates', () => {
    expect(isValidCalendarDate('2026-11-28')).toBe(true);
    expect(isValidCalendarDate('2026-02-29')).toBe(false);
    expect(isValidCalendarDate('2028-02-29')).toBe(true);
    expect(isValidCalendarDate('2026-13-01')).toBe(false);
  });

  it('rejects train search with identical origin and destination', () => {
    const res = TrainSearchQuerySchema.safeParse({
      from: 'NDLS',
      to: 'ndls',
      date: '2026-12-01',
    });
    expect(res.success).toBe(false);
  });

  it('validates 10-digit PNRs only', () => {
    expect(PnrNumberSchema.safeParse('4521890341').success).toBe(true);
    expect(PnrNumberSchema.safeParse('45218').success).toBe(false);
    expect(PnrNumberSchema.safeParse('45218903AB').success).toBe(false);
  });

  it('rejects unknown/tampered fare or status fields via .strict()', () => {
    const res = CreateBookingRequestSchema.safeParse({
      trainNumber: '12952',
      from: 'NDLS',
      to: 'MMCT',
      journeyDate: '2026-12-05',
      classCode: '3A',
      quota: 'GN',
      passengers: [{ name: 'Aarav Sharma', age: 29, gender: 'M', berthPreference: 'LB' }],
      contactEmail: 'aarav@example.com',
      contactPhone: '9876543210',
      totalFareInr: 1,
    });
    expect(res.success).toBe(false);
  });

  it('enforces max 4 passengers for Tatkal quota and max 6 for General quota', () => {
    const pax = Array.from({ length: 5 }, (_, idx) => ({
      name: `Passenger ${String.fromCharCode(65 + idx)}`,
      age: 28,
      gender: 'M' as const,
      berthPreference: 'NONE' as const,
    }));

    const tatkal = CreateBookingRequestSchema.safeParse({
      trainNumber: '12952',
      from: 'NDLS',
      to: 'MMCT',
      journeyDate: '2026-12-05',
      classCode: '3A',
      quota: 'TQ',
      passengers: pax,
      contactEmail: 'aarav@example.com',
      contactPhone: '9876543210',
    });
    expect(tatkal.success).toBe(false);

    const general = CreateBookingRequestSchema.safeParse({
      trainNumber: '12952',
      from: 'NDLS',
      to: 'MMCT',
      journeyDate: '2026-12-05',
      classCode: '3A',
      quota: 'GN',
      passengers: pax,
      contactEmail: 'aarav@example.com',
      contactPhone: '9876543210',
    });
    expect(general.success).toBe(true);
  });
});
