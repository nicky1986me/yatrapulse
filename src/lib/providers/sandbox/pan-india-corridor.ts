import type { Station } from '@/lib/schemas';
import type { SeedTrainTemplate } from './seed-trains';

const EARTH_RADIUS_KM = 6371;
const RAIL_CURVATURE_FACTOR = 1.28;
const TRAIN_PREFIXES = ['14', '16', '19', '20', '22'] as const;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function hashPair(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function formatClock(totalMinutes: number): { hhmm: string; dayOffset: number } {
  const dayOffset = Math.floor(totalMinutes / 1440);
  const mod = ((totalMinutes % 1440) + 1440) % 1440;
  const hh = String(Math.floor(mod / 60)).padStart(2, '0');
  const mm = String(mod % 60).padStart(2, '0');
  return { hhmm: `${hh}:${mm}`, dayOffset };
}

function pickDeterministicTrainNumber(
  seed: number,
  disallowed: ReadonlySet<string>,
  extraUsed: ReadonlySet<string>
): string {
  for (let attempt = 0; attempt < 500; attempt += 1) {
    const val = (seed + attempt * 17) >>> 0;
    const prefix = TRAIN_PREFIXES[val % TRAIN_PREFIXES.length]!;
    const suffix = String(100 + ((val >>> 4) % 899)).padStart(3, '0');
    const candidate = `${prefix}${suffix}`;
    if (!disallowed.has(candidate) && !extraUsed.has(candidate)) {
      return candidate;
    }
  }
  return '19999';
}

export function computeStraightDistanceKm(
  fromCode: string,
  toCode: string,
  coords: ReadonlyMap<string, readonly [number, number]>
): number | null {
  const fromCoords = coords.get(fromCode);
  const toCoords = coords.get(toCode);
  if (!fromCoords || !toCoords) return null;

  const [lat1, lon1] = fromCoords;
  const [lat2, lon2] = toCoords;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function computeRailDistanceKm(
  fromCode: string,
  toCode: string,
  coords: ReadonlyMap<string, readonly [number, number]>
): number {
  const straightKm = computeStraightDistanceKm(fromCode, toCode, coords);
  if (straightKm === null) {
    const h = hashPair(`${fromCode}->${toCode}`);
    return 180 + (h % 820);
  }
  return Math.max(55, Math.min(3400, Math.round(straightKm * RAIL_CURVATURE_FACTOR)));
}

/**
 * Deterministically build two sandbox corridor services for any pair of Indian stations
 * that is not covered by curated trunk routes, enabling end-to-end search and booking.
 */
export function buildPanIndiaCorridorTrains(
  from: Station,
  to: Station,
  coords: ReadonlyMap<string, readonly [number, number]>,
  curatedTrainNumbers: ReadonlySet<string>
): SeedTrainTemplate[] {
  const distanceKm = computeRailDistanceKm(from.code, to.code, coords);
  const baseSeed = hashPair(`${from.code}->${to.code}`);
  const usedNumbers = new Set<string>();

  const sfNumber = pickDeterministicTrainNumber(baseSeed, curatedTrainNumbers, usedNumbers);
  usedNumbers.add(sfNumber);
  const expNumber = pickDeterministicTrainNumber(
    baseSeed ^ 0x9e3779b9,
    curatedTrainNumbers,
    usedNumbers
  );

  const sfDepMins = (6 + (baseSeed % 11)) * 60 + ((baseSeed >>> 5) % 4) * 15;
  const sfDuration = Math.max(50, Math.round((distanceKm / 74) * 60));
  const sfArr = formatClock(sfDepMins + sfDuration);
  const sfDep = formatClock(sfDepMins);

  const expDepMins = (15 + ((baseSeed >>> 8) % 8)) * 60 + ((baseSeed >>> 12) % 4) * 15;
  const expDuration = Math.max(65, Math.round((distanceKm / 58) * 60));
  const expArr = formatClock(expDepMins + expDuration);
  const expDep = formatClock(expDepMins);

  const slBase = Math.max(115, Math.round(distanceKm * 0.44));
  const ac3EBase = Math.max(410, Math.round(distanceKm * 1.08));
  const ac3Base = Math.max(460, Math.round(distanceKm * 1.18));
  const ac2Base = Math.max(760, Math.round(distanceKm * 1.72));

  return [
    {
      trainNumber: sfNumber,
      trainName: `${from.city} - ${to.city} Superfast Link`,
      trainType: 'SUPERFAST',
      punctualityScore: 91,
      hasPantry: distanceKm >= 350,
      runningDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      stops: [
        {
          stationCode: from.code,
          stationName: from.name,
          arrivalTime: sfDep.hhmm,
          departureTime: sfDep.hhmm,
          haltMinutes: 0,
          dayOffset: 0,
          distanceKm: 0,
          platform: String(1 + (baseSeed % 5)),
        },
        {
          stationCode: to.code,
          stationName: to.name,
          arrivalTime: sfArr.hhmm,
          departureTime: sfArr.hhmm,
          haltMinutes: 0,
          dayOffset: sfArr.dayOffset,
          distanceKm,
          platform: String(1 + ((baseSeed >>> 3) % 5)),
        },
      ],
      classes: [
        { classCode: '2A', baseFarePerPax: ac2Base, status: 'AVL', availableCount: 14, waitlistPosition: 0, racPosition: 0 },
        { classCode: '3A', baseFarePerPax: ac3Base, status: 'AVL', availableCount: 32, waitlistPosition: 0, racPosition: 0 },
        { classCode: '3E', baseFarePerPax: ac3EBase, status: 'AVL', availableCount: 28, waitlistPosition: 0, racPosition: 0 },
        { classCode: 'SL', baseFarePerPax: slBase, status: 'GNWL', availableCount: 0, waitlistPosition: 34, racPosition: 0 },
      ],
    },
    {
      trainNumber: expNumber,
      trainName: `${from.city} - ${to.city} Intercorridor Express`,
      trainType: 'MAIL_EXPRESS',
      punctualityScore: 86,
      hasPantry: distanceKm >= 500,
      runningDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      stops: [
        {
          stationCode: from.code,
          stationName: from.name,
          arrivalTime: expDep.hhmm,
          departureTime: expDep.hhmm,
          haltMinutes: 0,
          dayOffset: 0,
          distanceKm: 0,
          platform: String(1 + ((baseSeed >>> 6) % 6)),
        },
        {
          stationCode: to.code,
          stationName: to.name,
          arrivalTime: expArr.hhmm,
          departureTime: expArr.hhmm,
          haltMinutes: 0,
          dayOffset: expArr.dayOffset,
          distanceKm,
          platform: String(1 + ((baseSeed >>> 9) % 6)),
        },
      ],
      classes: [
        { classCode: '2A', baseFarePerPax: Math.round(ac2Base * 0.94), status: 'AVL', availableCount: 9, waitlistPosition: 0, racPosition: 0 },
        { classCode: '3A', baseFarePerPax: Math.round(ac3Base * 0.94), status: 'RAC', availableCount: 0, waitlistPosition: 0, racPosition: 6 },
        { classCode: 'SL', baseFarePerPax: Math.round(slBase * 0.92), status: 'AVL', availableCount: 44, waitlistPosition: 0, racPosition: 0 },
      ],
    },
  ];
}

export function resolvePanIndiaCorridorTrain(
  trainNumber: string,
  from: Station,
  to: Station,
  coords: ReadonlyMap<string, readonly [number, number]>,
  curatedTrainNumbers: ReadonlySet<string>
): SeedTrainTemplate | undefined {
  return buildPanIndiaCorridorTrains(from, to, coords, curatedTrainNumbers).find(
    (t) => t.trainNumber === trainNumber
  );
}
