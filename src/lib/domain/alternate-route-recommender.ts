import type {
  AlternateRouteSuggestion,
  ClassCode,
  ConfirmationPrediction,
  TrainService,
} from '@/lib/schemas';
import { calculateConfirmationPrediction } from './confirmation-predictor';

export interface SplitLegCandidate {
  readonly trainNumber: string;
  readonly trainName: string;
  readonly from: string;
  readonly to: string;
  readonly departureTime: string;
  readonly arrivalTime: string;
  readonly arrivalDayOffset: number;
  readonly classCode: ClassCode;
  readonly displayStatus: string;
  readonly fareInr: number;
  readonly probability: number;
  readonly prediction?: ConfirmationPrediction;
}

export interface BoardingExtensionCandidate {
  readonly train: TrainService;
  readonly boardingStationCode: string;
}

export interface AlternateRouteInput {
  readonly from: string;
  readonly to: string;
  readonly preferredClass?: ClassCode;
  readonly directTrains: readonly TrainService[];
  readonly firstLegs: readonly SplitLegCandidate[];
  readonly secondLegs: readonly SplitLegCandidate[];
  readonly nearbyTrains: readonly TrainService[];
  readonly boardingExtensions?: readonly BoardingExtensionCandidate[];
}

export function parseMinutes(hhmm: string, dayOffset = 0): number {
  const [hStr, mStr] = hhmm.split(':');
  return dayOffset * 24 * 60 + Number(hStr || 0) * 60 + Number(mStr || 0);
}

function computeLayoverMinutes(
  arrivalTime: string,
  arrivalDayOffset: number,
  departureTime: string
): number {
  const arr = parseMinutes(arrivalTime, 0);
  const dep = parseMinutes(departureTime, 0);
  const rawDiff = dep - arr;
  if (arrivalDayOffset === 0 && rawDiff >= 0) return rawDiff;
  return rawDiff >= 0 ? rawDiff : rawDiff + 24 * 60;
}

function resolveLegPrediction(leg: SplitLegCandidate): ConfirmationPrediction {
  if (leg.prediction) return leg.prediction;
  return calculateConfirmationPrediction({
    status: leg.probability === 100 ? 'AVL' : 'RAC',
    position: leg.probability === 100 ? 6 : 4,
    classCode: leg.classCode,
    daysToDeparture: 6,
  });
}

export function recommendAlternateRoutes(
  input: AlternateRouteInput
): AlternateRouteSuggestion[] {
  const suggestions: AlternateRouteSuggestion[] = [];
  const seenIds = new Set<string>();

  // 1. Same-train Boarding Extension (book from earlier major hub, board at requested station)
  for (const ext of input.boardingExtensions ?? []) {
    const preferred =
      ext.train.classes.find(
        (c) => c.classCode === input.preferredClass && c.prediction.probability >= 85
      ) || ext.train.classes.find((c) => c.prediction.probability >= 85);
    if (!preferred) continue;

    const id = `boarding-ext-${ext.train.trainNumber}-${ext.train.origin.code}-${preferred.classCode}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    suggestions.push({
      id,
      kind: 'BOARDING_EXTEND',
      summary: `Book from ${ext.train.origin.code} & board at ${ext.boardingStationCode} on ${ext.train.trainName} (${preferred.displayStatus})`,
      boardingStationCode: ext.boardingStationCode,
      combinedConfirmationProbability: preferred.prediction.probability,
      totalFareInr: preferred.fare.totalFareInr,
      legs: [
        {
          trainNumber: ext.train.trainNumber,
          trainName: ext.train.trainName,
          from: ext.train.origin.code,
          to: ext.train.destination.code,
          departureTime: ext.train.departureTime,
          arrivalTime: ext.train.arrivalTime,
          classCode: preferred.classCode,
          displayStatus: preferred.displayStatus,
          fareInr: preferred.fare.totalFareInr,
          prediction: preferred.prediction,
        },
      ],
    });
  }

  // 2. Class-switch upgrades on the same train
  for (const train of input.directTrains) {
    const wlClasses = train.classes.filter((c) => c.prediction.probability < 75);
    const strongClasses = train.classes.filter((c) => c.prediction.probability >= 85);

    if (wlClasses.length > 0 && strongClasses.length > 0) {
      const target = strongClasses[0]!;
      const id = `class-switch-${train.trainNumber}-${target.classCode}`;
      if (!seenIds.has(id)) {
        seenIds.add(id);
        suggestions.push({
          id,
          kind: 'CLASS_SWITCH',
          summary: `Upgrade to ${target.classCode} on ${train.trainName} (${target.displayStatus})`,
          combinedConfirmationProbability: target.prediction.probability,
          totalFareInr: target.fare.totalFareInr,
          legs: [
            {
              trainNumber: train.trainNumber,
              trainName: train.trainName,
              from: train.origin.code,
              to: train.destination.code,
              departureTime: train.departureTime,
              arrivalTime: train.arrivalTime,
              classCode: target.classCode,
              displayStatus: target.displayStatus,
              fareInr: target.fare.totalFareInr,
              prediction: target.prediction,
            },
          ],
        });
      }
    }
  }

  // 3. Two-leg split rail via intermediate junction
  for (const leg1 of input.firstLegs) {
    if (leg1.probability < 70) continue;
    for (const leg2 of input.secondLegs) {
      if (leg2.probability < 70) continue;
      if (leg1.trainNumber === leg2.trainNumber) continue;
      if (leg1.to !== leg2.from) continue;

      const layover = computeLayoverMinutes(
        leg1.arrivalTime,
        leg1.arrivalDayOffset,
        leg2.departureTime
      );
      if (layover < 45 || layover > 360) continue;

      const id = `split-${leg1.trainNumber}-${leg1.to}-${leg2.trainNumber}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      const combinedProb = Math.min(leg1.probability, leg2.probability);
      suggestions.push({
        id,
        kind: 'SPLIT_RAIL',
        summary: `Split via ${leg1.to} (${layover}m transfer) — both legs open`,
        layoverStationCode: leg1.to,
        layoverMinutes: layover,
        combinedConfirmationProbability: combinedProb,
        totalFareInr: leg1.fareInr + leg2.fareInr,
        legs: [
          {
            trainNumber: leg1.trainNumber,
            trainName: leg1.trainName,
            from: leg1.from,
            to: leg1.to,
            departureTime: leg1.departureTime,
            arrivalTime: leg1.arrivalTime,
            classCode: leg1.classCode,
            displayStatus: leg1.displayStatus,
            fareInr: leg1.fareInr,
            prediction: resolveLegPrediction(leg1),
          },
          {
            trainNumber: leg2.trainNumber,
            trainName: leg2.trainName,
            from: leg2.from,
            to: leg2.to,
            departureTime: leg2.departureTime,
            arrivalTime: leg2.arrivalTime,
            classCode: leg2.classCode,
            displayStatus: leg2.displayStatus,
            fareInr: leg2.fareInr,
            prediction: resolveLegPrediction(leg2),
          },
        ],
      });
    }
  }

  // 4. Nearby metro terminals
  for (const train of input.nearbyTrains) {
    const preferred =
      train.classes.find((c) => c.classCode === input.preferredClass && c.prediction.probability >= 80) ||
      train.classes.find((c) => c.prediction.probability >= 85);

    if (!preferred) continue;
    const id = `nearby-${train.trainNumber}-${train.origin.code}-${train.destination.code}-${preferred.classCode}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    suggestions.push({
      id,
      kind: 'NEARBY_TERMINAL',
      summary: `Board from nearby hub ${train.origin.code} -> ${train.destination.code} on ${train.trainName}`,
      combinedConfirmationProbability: preferred.prediction.probability,
      totalFareInr: preferred.fare.totalFareInr,
      legs: [
        {
          trainNumber: train.trainNumber,
          trainName: train.trainName,
          from: train.origin.code,
          to: train.destination.code,
          departureTime: train.departureTime,
          arrivalTime: train.arrivalTime,
          classCode: preferred.classCode,
          displayStatus: preferred.displayStatus,
          fareInr: preferred.fare.totalFareInr,
          prediction: preferred.prediction,
        },
      ],
    });
  }

  const sorted = [...suggestions].sort((a, b) => {
    if (b.combinedConfirmationProbability !== a.combinedConfirmationProbability) {
      return b.combinedConfirmationProbability - a.combinedConfirmationProbability;
    }
    return a.totalFareInr - b.totalFareInr;
  });

  // Preserve representation across recommendation strategies before capping at 5
  const selected: AlternateRouteSuggestion[] = [];
  const selectedIds = new Set<string>();
  const kindPriority: AlternateRouteSuggestion['kind'][] = [
    'BOARDING_EXTEND',
    'CLASS_SWITCH',
    'SPLIT_RAIL',
    'NEARBY_TERMINAL',
  ];

  for (const kind of kindPriority) {
    const firstOfKind = sorted.find((s) => s.kind === kind && !selectedIds.has(s.id));
    if (firstOfKind) {
      selected.push(firstOfKind);
      selectedIds.add(firstOfKind.id);
    }
  }

  for (const candidate of sorted) {
    if (selected.length >= 5) break;
    if (!selectedIds.has(candidate.id)) {
      selected.push(candidate);
      selectedIds.add(candidate.id);
    }
  }

  return selected.sort((a, b) => {
    if (b.combinedConfirmationProbability !== a.combinedConfirmationProbability) {
      return b.combinedConfirmationProbability - a.combinedConfirmationProbability;
    }
    return a.totalFareInr - b.totalFareInr;
  });
}
