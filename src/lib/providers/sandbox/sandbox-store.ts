import type { BookingRecord, PnrRecord } from '@/lib/schemas';
import { SEED_PNRS } from './seed-pnrs';

export interface InventoryOverride {
  availableCount: number;
  waitlistCount: number;
  racCount: number;
}

export interface IdempotencyRecord {
  pnr: string;
  payloadHash: string;
}

export interface SandboxStore {
  readonly pnrs: Map<string, PnrRecord>;
  readonly bookings: Map<string, BookingRecord>;
  readonly idempotencyIndex: Map<string, IdempotencyRecord>;
  readonly inventoryOverrides: Map<string, InventoryOverride>;
}

export const MAX_SANDBOX_BOOKINGS = 500;

export function inventoryKey(
  trainNumber: string,
  journeyDate: string,
  classCode: string,
  quota: string
): string {
  return `${trainNumber}:${journeyDate}:${classCode}:${quota}`;
}

export function createSandboxStore(): SandboxStore {
  const pnrs = new Map<string, PnrRecord>();
  for (const seed of SEED_PNRS) {
    pnrs.set(seed.pnr, seed);
  }
  return {
    pnrs,
    bookings: new Map<string, BookingRecord>(),
    idempotencyIndex: new Map<string, IdempotencyRecord>(),
    inventoryOverrides: new Map<string, InventoryOverride>(),
  };
}

const globalForStore = globalThis as unknown as {
  __yatrapulseSandboxStore?: SandboxStore;
};

export function getSharedSandboxStore(): SandboxStore {
  if (!globalForStore.__yatrapulseSandboxStore) {
    globalForStore.__yatrapulseSandboxStore = createSandboxStore();
  }
  return globalForStore.__yatrapulseSandboxStore;
}
