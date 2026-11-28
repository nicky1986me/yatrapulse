import { z } from 'zod';

/**
 * Validate real calendar YYYY-MM-DD dates without timezone drift.
 */
export function isValidCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parts = value.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  if (!year || !month || !day) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export const StationCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{1,6}$/, 'Station code must be 1-6 uppercase letters or digits');

export const TrainNumberSchema = z
  .string()
  .trim()
  .regex(/^\d{5}$/, 'Train number must be 5 digits');

export const PnrNumberSchema = z
  .string()
  .trim()
  .regex(/^\d{10}$/, 'PNR must be exactly 10 digits');

export const IsoDateSchema = z
  .string()
  .trim()
  .refine(isValidCalendarDate, 'Date must be a valid YYYY-MM-DD calendar date');

export const ClassCodeSchema = z.enum(['1A', '2A', '3A', '3E', 'SL', 'CC', 'EC', '2S']);

export const QuotaCodeSchema = z.enum(['GN', 'TQ', 'PT', 'LD', 'SS', 'CU']);

export const BerthPreferenceSchema = z.enum(['LB', 'MB', 'UB', 'SL', 'SU', 'WS', 'NONE']);

export const AvailabilityStatusSchema = z.enum([
  'AVL',
  'RAC',
  'WL',
  'GNWL',
  'RLWL',
  'PQWL',
  'TQWL',
  'REGRET',
  'CANCELLED',
]);

export type ClassCode = z.infer<typeof ClassCodeSchema>;
export type QuotaCode = z.infer<typeof QuotaCodeSchema>;
export type BerthPreference = z.infer<typeof BerthPreferenceSchema>;
export type AvailabilityStatus = z.infer<typeof AvailabilityStatusSchema>;
