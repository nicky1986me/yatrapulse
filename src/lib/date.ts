const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;
export type WeekdayCode = (typeof WEEKDAYS)[number];

/**
 * Format a local calendar Date as YYYY-MM-DD without UTC midnight drift.
 */
export function formatLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function offsetLocalIsoDate(daysAhead: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return formatLocalIsoDate(date);
}

/**
 * Compute UTC-safe Indian Railways weekday code for a YYYY-MM-DD date string.
 */
export function getWeekdayCode(isoDate: string): WeekdayCode {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  return WEEKDAYS[parsed.getUTCDay()] ?? 'MON';
}

/**
 * Shift a YYYY-MM-DD calendar date by N days without timezone drift.
 */
export function addDaysIso(isoDate: string, days: number): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}
