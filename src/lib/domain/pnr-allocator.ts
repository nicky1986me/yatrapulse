import { randomInt, randomUUID } from 'node:crypto';
import type {
  AvailabilityStatus,
  BerthPreference,
  ClassCode,
  Passenger,
  PassengerInput,
} from '@/lib/schemas';

const COACH_PREFIX: Record<ClassCode, string> = {
  '1A': 'H1',
  EC: 'E1',
  '2A': 'A2',
  '3A': 'B4',
  '3E': 'M2',
  CC: 'C3',
  SL: 'S6',
  '2S': 'D2',
};

const BERTH_CYCLE: BerthPreference[] = ['LB', 'MB', 'UB', 'LB', 'MB', 'UB', 'SL', 'SU'];

/**
 * Generate a 10-digit Indian Railways-style PNR beginning with zone prefix 4/6/8.
 */
export function generatePnr(existingPnrs: ReadonlySet<string>): string {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const zoneDigit = [4, 6, 8][randomInt(0, 3)] ?? 4;
    const suffix = String(randomInt(100_000_000, 999_999_999));
    const candidate = `${zoneDigit}${suffix}`;
    if (!existingPnrs.has(candidate)) {
      return candidate;
    }
  }
  throw new Error('Unable to allocate unique 10-digit PNR');
}

export function allocatePassengers(params: {
  readonly inputs: readonly PassengerInput[];
  readonly classCode: ClassCode;
  readonly availableCount: number;
  readonly currentWaitlist: number;
  readonly currentRac: number;
  readonly poolStatus: AvailabilityStatus;
}): {
  readonly passengers: Passenger[];
  readonly overallStatus: 'CONFIRMED' | 'RAC' | 'WAITLISTED';
  readonly usedConfirmed: number;
  readonly addedWaitlist: number;
} {
  const coach = COACH_PREFIX[params.classCode];
  let remainingConfirmed = params.availableCount;
  let nextWaitlist = params.currentWaitlist;
  let nextRac = params.currentRac;
  let baseBerth = randomInt(12, 48);

  let usedConfirmed = 0;
  let addedWaitlist = 0;
  let anyWaitlist = false;
  let anyRac = false;

  const passengers: Passenger[] = params.inputs.map((pax, index) => {
    const id = randomUUID();

    if (remainingConfirmed > 0) {
      remainingConfirmed -= 1;
      usedConfirmed += 1;
      const berthNumber = baseBerth + index;
      const berthType: BerthPreference =
        pax.berthPreference !== 'NONE'
          ? pax.berthPreference
          : (BERTH_CYCLE[berthNumber % BERTH_CYCLE.length] ?? 'LB');
      const statusText = `CNF/${coach}/${berthNumber}/${berthType}`;
      return {
        id,
        name: pax.name,
        age: pax.age,
        gender: pax.gender,
        berthPreference: pax.berthPreference,
        bookingStatus: statusText,
        currentStatus: statusText,
        coach,
        berthNumber,
        berthType,
      };
    }

    if (params.poolStatus === 'RAC') {
      anyRac = true;
      nextRac += 1;
      const statusText = `RAC/${nextRac}`;
      return {
        id,
        name: pax.name,
        age: pax.age,
        gender: pax.gender,
        berthPreference: pax.berthPreference,
        bookingStatus: statusText,
        currentStatus: statusText,
      };
    }

    anyWaitlist = true;
    nextWaitlist += 1;
    addedWaitlist += 1;
    const prefix = params.poolStatus === 'AVL' ? 'WL' : params.poolStatus;
    const statusText = `${prefix}/${nextWaitlist}`;
    return {
      id,
      name: pax.name,
      age: pax.age,
      gender: pax.gender,
      berthPreference: pax.berthPreference,
      bookingStatus: statusText,
      currentStatus: statusText,
    };
  });

  const overallStatus = anyWaitlist ? 'WAITLISTED' : anyRac ? 'RAC' : 'CONFIRMED';

  return {
    passengers,
    overallStatus,
    usedConfirmed,
    addedWaitlist,
  };
}
