import { createHash, randomUUID } from 'node:crypto';
import type {
  AvailabilityStatus,
  BookingRecord,
  ClassAvailability,
  ClassCode,
  DayOfWeek,
  ExploreQuery,
  FareBreakdown,
  FlightOption,
  HotelOption,
  PnrRecord,
  QuotaCode,
  Station,
  StationBoardEntry,
  StationBoardQuery,
  StationBoardResult,
  TrainCoachLayout,
  TrainLookupItem,
  TrainRunningStatus,
  TrainScheduleDetail,
  TrainSearchQuery,
  TrainService,
} from '@/lib/schemas';
import type {
  BookingListQuery,
  CancellationResult,
  CreateBookingCommand,
  FareQuoteQuery,
  TrainSearchResult,
  TravelProviderAdapter,
  TravelProviderCapabilities,
} from '../travel-provider.port';
import { addDaysIso, getWeekdayCode } from '@/lib/date';
import { calculateConfirmationPrediction } from '@/lib/domain/confirmation-predictor';
import { buildTrainCoachLayout, inferRakeType } from '@/lib/domain/coach-layout';
import { simulateTrainRunningStatus } from '@/lib/domain/running-status';
import {
  calculateCancellationRefund,
  calculateFareBreakdown,
} from '@/lib/domain/fare-calculator';
import { allocatePassengers, generatePnr } from '@/lib/domain/pnr-allocator';
import {
  parseMinutes,
  recommendAlternateRoutes,
  type BoardingExtensionCandidate,
  type SplitLegCandidate,
} from '@/lib/domain/alternate-route-recommender';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '@/lib/http/errors';
import {
  MAJOR_HUB_STATIONS,
  SEED_STATIONS,
  STATION_BY_CODE,
  STATION_COORDS,
  STATION_SEARCH_INDEX,
} from './seed-stations';
import {
  SEED_TRAINS,
  TRAINS_AT_STATION,
  TRAIN_BY_NUMBER,
  TRAIN_STOP_INDEX,
  type SeedClassProfile,
  type SeedTrainTemplate,
} from './seed-trains';
import {
  buildPanIndiaCorridorTrains,
  computeStraightDistanceKm,
  resolvePanIndiaCorridorTrain,
} from './pan-india-corridor';
import { SEED_FLIGHTS, SEED_HOTELS } from './seed-explore';
import {
  inventoryKey,
  MAX_SANDBOX_BOOKINGS,
  type SandboxStore,
} from './sandbox-store';

function diffDaysUtc(dateIso: string, now: Date): number {
  const target = new Date(`${dateIso}T00:00:00Z`).getTime();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.round((target - todayUtc) / (24 * 60 * 60 * 1000)));
}

function formatDisplayStatus(
  status: AvailabilityStatus,
  availableCount: number,
  waitlistPosition: number,
  racPosition: number
): string {
  if (status === 'AVL') return `AVL ${availableCount}`;
  if (status === 'RAC') return `RAC ${racPosition}`;
  if (status === 'REGRET') return 'REGRET';
  if (status === 'CANCELLED') return 'CANCELLED';
  return `${status} ${waitlistPosition}`;
}

function hashCreateRequest(cmd: CreateBookingCommand): string {
  return createHash('sha256').update(JSON.stringify(cmd.request)).digest('hex');
}

const REMOTE_LOCATION_TRAINS = new Set(['12952', '12954', '12302', '22436', '12810']);
const CURATED_TRAIN_NUMBERS = new Set(SEED_TRAINS.map((t) => t.trainNumber));

export class SandboxRailProvider implements TravelProviderAdapter {
  private readonly store: SandboxStore;
  private readonly now: () => Date;

  constructor(store: SandboxStore, now: () => Date = () => new Date()) {
    this.store = store;
    this.now = now;
  }

  getCapabilities(): TravelProviderCapabilities {
    return {
      mode: 'sandbox',
      providerName: 'YatraPulse Sandbox Engine (PSP-Adapter Ready)',
      isLiveInventory: false,
      notice:
        'Demo / Sandbox Inventory — bookings generate synthetic PNRs and zero real charges.',
    };
  }

  async searchStations(query: string, limit = 10): Promise<Station[]> {
    const clean = query.trim().toLowerCase();
    if (!clean) {
      return MAJOR_HUB_STATIONS.slice(0, limit);
    }

    const matches: Array<{ station: Station; score: number }> = [];
    for (const entry of STATION_SEARCH_INDEX) {
      let score = 0;
      if (entry.codeLower === clean) score = 200;
      else if (
        entry.cityLower === clean ||
        entry.nameLower === clean ||
        entry.aliasesLower.includes(clean)
      ) {
        score = 160;
      } else if (entry.codeLower.startsWith(clean)) score = 140;
      else if (entry.cityLower.startsWith(clean) || entry.nameLower.startsWith(clean)) score = 120;
      else if (entry.words.some((w) => w.startsWith(clean))) score = 100;
      else if (
        entry.nameLower.includes(clean) ||
        entry.aliasesLower.some((a) => a.includes(clean)) ||
        (clean.length >= 3 && entry.stateLower.includes(clean))
      ) {
        score = 60;
      }

      if (score > 0) {
        if (entry.station.isMajorHub) score += 25;
        matches.push({ station: entry.station, score });
      }
    }

    return matches
      .sort(
        (a, b) =>
          b.score - a.score ||
          a.station.name.length - b.station.name.length ||
          a.station.code.localeCompare(b.station.code)
      )
      .slice(0, limit)
      .map((entry) => entry.station);
  }

  private resolveSegment(
    template: SeedTrainTemplate,
    fromCode: string,
    toCode: string
  ) {
    const indexedStops = TRAIN_STOP_INDEX.get(template.trainNumber);
    const fromIdx = indexedStops
      ? (indexedStops.get(fromCode) ?? -1)
      : template.stops.findIndex((s) => s.stationCode === fromCode);
    const toIdx = indexedStops
      ? (indexedStops.get(toCode) ?? -1)
      : template.stops.findIndex((s) => s.stationCode === toCode);
    if (fromIdx === -1 || toIdx === -1 || fromIdx >= toIdx) {
      return null;
    }

    const originStop = template.stops[fromIdx]!;
    const destStop = template.stops[toIdx]!;
    const stops = template.stops.slice(fromIdx, toIdx + 1);
    const distanceKm = Math.max(40, destStop.distanceKm - originStop.distanceKm);
    const fullDistanceKm = Math.max(
      1,
      template.stops[template.stops.length - 1]!.distanceKm
    );
    const distanceRatio = Math.max(0.25, distanceKm / fullDistanceKm);
    const originRollsPastMidnight =
      parseMinutes(originStop.departureTime, 0) < parseMinutes(originStop.arrivalTime, 0);
    const depDayOffset = originStop.dayOffset + (originRollsPastMidnight ? 1 : 0);
    const depMins = parseMinutes(originStop.departureTime, depDayOffset);
    const arrMins = parseMinutes(destStop.arrivalTime, destStop.dayOffset);
    const durationMinutes = Math.max(30, arrMins - depMins);

    return {
      fromIdx,
      toIdx,
      originStop,
      destStop,
      stops,
      distanceKm,
      distanceRatio,
      durationMinutes,
      arrivalDayOffset: Math.max(0, destStop.dayOffset - depDayOffset),
    };
  }

  private resolveQuotaSeedCounts(
    template: SeedTrainTemplate,
    profile: SeedClassProfile,
    daysToDeparture: number,
    quota: QuotaCode,
    isIntermediateOrigin: boolean
  ): {
    status: AvailabilityStatus;
    availableCount: number;
    waitlistPosition: number;
    racPosition: number;
  } {
    let status: AvailabilityStatus = profile.status;
    let availableCount = profile.availableCount;
    let waitlistPosition = profile.waitlistPosition;
    let racPosition = profile.racPosition;

    if (
      isIntermediateOrigin &&
      quota === 'GN' &&
      REMOTE_LOCATION_TRAINS.has(template.trainNumber)
    ) {
      status = 'RLWL';
      availableCount = 0;
      waitlistPosition = profile.classCode === '1A' ? 3 : 8;
    } else if (quota === 'TQ' || quota === 'PT') {
      if (status === 'AVL') {
        availableCount = Math.max(2, Math.floor(availableCount * 0.35));
      } else {
        status = 'TQWL';
        waitlistPosition = Math.max(4, Math.floor(waitlistPosition * 0.6));
      }
    } else if (quota === 'LD') {
      if (status === 'AVL') {
        availableCount = Math.max(2, Math.floor(availableCount * 0.25));
      } else {
        status = 'PQWL';
        waitlistPosition = Math.max(2, Math.floor(waitlistPosition * 0.35));
      }
    } else if (quota === 'SS') {
      if (status === 'AVL') {
        availableCount = Math.max(2, Math.floor(availableCount * 0.2));
      } else {
        status = 'PQWL';
        waitlistPosition = Math.max(2, Math.floor(waitlistPosition * 0.3));
      }
    } else if (quota === 'CU') {
      if (daysToDeparture <= 1 && (status === 'AVL' || status === 'RAC')) {
        status = 'AVL';
        availableCount = Math.max(2, Math.min(8, Math.floor(availableCount * 0.2) || 4));
        waitlistPosition = 0;
        racPosition = 0;
      } else {
        status = 'REGRET';
        availableCount = 0;
        waitlistPosition = 0;
        racPosition = 0;
      }
    }

    return { status, availableCount, waitlistPosition, racPosition };
  }

  private buildClassAvailability(
    template: SeedTrainTemplate,
    profile: SeedClassProfile,
    distanceRatio: number,
    journeyDate: string,
    quota: QuotaCode,
    passengerCount = 1,
    isIntermediateOrigin = false
  ): ClassAvailability {
    const key = inventoryKey(template.trainNumber, journeyDate, profile.classCode, quota);
    const override = this.store.inventoryOverrides.get(key);
    const daysToDeparture = diffDaysUtc(journeyDate, this.now());

    const seeded = this.resolveQuotaSeedCounts(
      template,
      profile,
      daysToDeparture,
      quota,
      isIntermediateOrigin
    );
    let status = seeded.status;
    let availableCount = override ? override.availableCount : seeded.availableCount;
    let waitlistPosition = override ? override.waitlistCount : seeded.waitlistPosition;
    let racPosition = override ? override.racCount : seeded.racPosition;

    if (override) {
      if (availableCount > 0) {
        status = 'AVL';
      } else if (racPosition > 0 && profile.status === 'RAC') {
        status = 'RAC';
      } else {
        status = profile.status === 'AVL' || profile.status === 'RAC' ? 'GNWL' : profile.status;
        waitlistPosition = Math.max(1, waitlistPosition + 1);
      }
    }

    const scaledBase = Math.max(95, Math.round(profile.baseFarePerPax * distanceRatio));
    const fare = calculateFareBreakdown({
      baseFarePerPax: scaledBase,
      trainType: template.trainType,
      classCode: profile.classCode,
      quota,
      passengerCount,
      freeCancellation: false,
    });

    const position =
      status === 'AVL'
        ? availableCount
        : status === 'RAC'
          ? racPosition
          : waitlistPosition;

    const prediction = calculateConfirmationPrediction({
      status,
      position,
      classCode: profile.classCode,
      daysToDeparture,
    });

    return {
      classCode: profile.classCode,
      quota,
      status,
      displayStatus: formatDisplayStatus(status, availableCount, waitlistPosition, racPosition),
      availableCount,
      waitlistPosition,
      racPosition,
      fare,
      prediction,
      lastUpdatedIso: this.now().toISOString(),
    };
  }

  private buildDirectTrainsFromTemplates(
    templates: readonly SeedTrainTemplate[],
    fromCode: string,
    toCode: string,
    journeyDate: string,
    quota: QuotaCode,
    classCode?: ClassCode,
    includeNonRunning = false
  ): TrainService[] {
    const origin = STATION_BY_CODE.get(fromCode);
    const destination = STATION_BY_CODE.get(toCode);
    if (!origin || !destination) return [];

    const searchWeekday = getWeekdayCode(journeyDate);
    const results: TrainService[] = [];
    for (const template of templates) {
      if (!includeNonRunning && !template.runningDays.includes(searchWeekday)) continue;
      const seg = this.resolveSegment(template, fromCode, toCode);
      if (!seg) continue;

      const isIntermediateOrigin = seg.fromIdx > 0;
      const classes = template.classes
        .filter((c) => !classCode || c.classCode === classCode)
        .map((c) =>
          this.buildClassAvailability(
            template,
            c,
            seg.distanceRatio,
            journeyDate,
            quota,
            1,
            isIntermediateOrigin
          )
        );
      if (classes.length === 0) continue;

      results.push({
        trainNumber: template.trainNumber,
        trainName: template.trainName,
        trainType: template.trainType,
        origin,
        destination,
        departureTime: seg.originStop.departureTime,
        arrivalTime: seg.destStop.arrivalTime,
        arrivalDayOffset: seg.arrivalDayOffset,
        durationMinutes: seg.durationMinutes,
        distanceKm: seg.distanceKm,
        punctualityScore: template.punctualityScore,
        hasPantry: template.hasPantry,
        runningDays: [...template.runningDays],
        stops: [...seg.stops],
        classes,
      });
    }

    return results.sort((a, b) => a.departureTime.localeCompare(b.departureTime));
  }

  private findDirectTrains(
    fromCode: string,
    toCode: string,
    journeyDate: string,
    quota: QuotaCode,
    classCode?: ClassCode,
    includeNonRunning = false
  ): TrainService[] {
    const candidates = TRAINS_AT_STATION.get(fromCode) ?? [];
    return this.buildDirectTrainsFromTemplates(
      candidates,
      fromCode,
      toCode,
      journeyDate,
      quota,
      classCode,
      includeNonRunning
    ).slice(0, 40);
  }

  private collectBoardingExtensions(
    fromCode: string,
    toCode: string,
    journeyDate: string,
    quota: QuotaCode,
    directTrains: readonly TrainService[]
  ): BoardingExtensionCandidate[] {
    const candidates: BoardingExtensionCandidate[] = [];
    for (const direct of directTrains) {
      const hasWaitlisted = direct.classes.some((c) => c.prediction.probability < 75);
      if (!hasWaitlisted) continue;

      const template = TRAIN_BY_NUMBER.get(direct.trainNumber);
      if (!template) continue;
      const fromIdx = TRAIN_STOP_INDEX.get(template.trainNumber)?.get(fromCode) ?? -1;
      if (fromIdx <= 0) continue;

      const rootCode = template.stops[0]!.stationCode;
      const rootOrigin = STATION_BY_CODE.get(rootCode);
      const destStation = STATION_BY_CODE.get(toCode);
      const seg = this.resolveSegment(template, rootCode, toCode);
      if (!rootOrigin || !destStation || !seg) continue;

      const classes = template.classes.map((c) =>
        this.buildClassAvailability(template, c, seg.distanceRatio, journeyDate, quota, 1, false)
      );
      if (!classes.some((c) => c.prediction.probability >= 85)) continue;

      candidates.push({
        boardingStationCode: fromCode,
        train: {
          trainNumber: template.trainNumber,
          trainName: template.trainName,
          trainType: template.trainType,
          origin: rootOrigin,
          destination: destStation,
          departureTime: seg.originStop.departureTime,
          arrivalTime: seg.destStop.arrivalTime,
          arrivalDayOffset: seg.arrivalDayOffset,
          durationMinutes: seg.durationMinutes,
          distanceKm: seg.distanceKm,
          punctualityScore: template.punctualityScore,
          hasPantry: template.hasPantry,
          runningDays: [...template.runningDays],
          stops: [...seg.stops],
          classes,
        },
      });
    }
    return candidates;
  }

  private collectSplitCandidates(
    fromCode: string,
    toCode: string,
    journeyDate: string,
    quota: QuotaCode
  ): { firstLegs: SplitLegCandidate[]; secondLegs: SplitLegCandidate[] } {
    const firstLegs: SplitLegCandidate[] = [];
    const secondLegs: SplitLegCandidate[] = [];
    const fromTrains = TRAINS_AT_STATION.get(fromCode) ?? [];
    const toTrains = TRAINS_AT_STATION.get(toCode) ?? [];
    if (fromTrains.length === 0 || toTrains.length === 0) {
      return { firstLegs, secondLegs };
    }

    const directStraightKm = computeStraightDistanceKm(fromCode, toCode, STATION_COORDS);
    const isForwardHub = (hubCode: string): boolean => {
      if (hubCode === fromCode || hubCode === toCode) return false;
      if (directStraightKm === null) return true;
      const fromHubKm = computeStraightDistanceKm(fromCode, hubCode, STATION_COORDS);
      const hubToKm = computeStraightDistanceKm(hubCode, toCode, STATION_COORDS);
      if (fromHubKm === null || hubToKm === null) return true;
      return (
        fromHubKm < directStraightKm - 20 &&
        hubToKm < directStraightKm - 20 &&
        fromHubKm + hubToKm <= directStraightKm * 1.45
      );
    };

    const reachableFromOrigin = new Set<string>();
    for (const template of fromTrains) {
      const idxMap = TRAIN_STOP_INDEX.get(template.trainNumber);
      const fromIdx = idxMap?.get(fromCode);
      if (fromIdx === undefined) continue;
      for (let j = fromIdx + 1; j < template.stops.length; j += 1) {
        const hubCode = template.stops[j]!.stationCode;
        if (isForwardHub(hubCode)) {
          reachableFromOrigin.add(hubCode);
        }
      }
    }

    const commonForwardHubs = new Set<string>();
    for (const template of toTrains) {
      const idxMap = TRAIN_STOP_INDEX.get(template.trainNumber);
      const toIdx = idxMap?.get(toCode);
      if (toIdx === undefined) continue;
      const originIdxOnLeg2 = idxMap?.get(fromCode);
      for (let i = 0; i < toIdx; i += 1) {
        const hubCode = template.stops[i]!.stationCode;
        if (!reachableFromOrigin.has(hubCode)) continue;
        // Skip leg2 if it backtracks from hub through the requested origin station
        if (originIdxOnLeg2 !== undefined && originIdxOnLeg2 > i && originIdxOnLeg2 < toIdx) {
          continue;
        }
        commonForwardHubs.add(hubCode);
      }
    }

    if (commonForwardHubs.size === 0) {
      return { firstLegs, secondLegs };
    }

    const journeyWeekday = getWeekdayCode(journeyDate);
    const validLeg2Weekdays = new Set<DayOfWeek>([
      journeyWeekday,
      getWeekdayCode(addDaysIso(journeyDate, 1)),
      getWeekdayCode(addDaysIso(journeyDate, 2)),
    ]);

    const maxLegs = 36;
    const maxPerTrain = 2;
    const maxPerHub = 4;
    const firstHubCounts = new Map<string, number>();
    const secondHubCounts = new Map<string, number>();

    for (const template of fromTrains) {
      if (firstLegs.length >= maxLegs) break;
      if (!template.runningDays.includes(journeyWeekday)) continue;
      const idxMap = TRAIN_STOP_INDEX.get(template.trainNumber);
      const fromIdx = idxMap?.get(fromCode);
      if (fromIdx === undefined) continue;
      const destIdxOnLeg1 = idxMap?.get(toCode);
      let trainLegs = 0;
      for (
        let j = fromIdx + 1;
        j < template.stops.length && firstLegs.length < maxLegs && trainLegs < maxPerTrain;
        j += 1
      ) {
        if (destIdxOnLeg1 !== undefined && destIdxOnLeg1 <= j) continue;
        const hubCode = template.stops[j]!.stationCode;
        if (!commonForwardHubs.has(hubCode)) continue;
        if ((firstHubCounts.get(hubCode) ?? 0) >= maxPerHub) continue;
        const seg = this.resolveSegment(template, fromCode, hubCode);
        if (!seg) continue;
        for (const c of template.classes) {
          const avail = this.buildClassAvailability(
            template,
            c,
            seg.distanceRatio,
            journeyDate,
            quota,
            1,
            seg.fromIdx > 0
          );
          if (avail.prediction.probability >= 75) {
            firstLegs.push({
              trainNumber: template.trainNumber,
              trainName: template.trainName,
              from: fromCode,
              to: hubCode,
              departureTime: seg.originStop.departureTime,
              arrivalTime: seg.destStop.arrivalTime,
              arrivalDayOffset: seg.arrivalDayOffset,
              classCode: avail.classCode,
              displayStatus: avail.displayStatus,
              fareInr: avail.fare.totalFareInr,
              probability: avail.prediction.probability,
              prediction: avail.prediction,
            });
            trainLegs += 1;
            firstHubCounts.set(hubCode, (firstHubCounts.get(hubCode) ?? 0) + 1);
            break;
          }
        }
      }
    }

    for (const template of toTrains) {
      if (secondLegs.length >= maxLegs) break;
      if (!template.runningDays.some((d) => validLeg2Weekdays.has(d))) continue;
      const idxMap = TRAIN_STOP_INDEX.get(template.trainNumber);
      const toIdx = idxMap?.get(toCode);
      if (toIdx === undefined) continue;
      const originIdxOnLeg2 = idxMap?.get(fromCode);
      let trainLegs = 0;
      for (
        let i = 0;
        i < toIdx && secondLegs.length < maxLegs && trainLegs < maxPerTrain;
        i += 1
      ) {
        const hubCode = template.stops[i]!.stationCode;
        if (!commonForwardHubs.has(hubCode)) continue;
        if ((secondHubCounts.get(hubCode) ?? 0) >= maxPerHub) continue;
        if (originIdxOnLeg2 !== undefined && originIdxOnLeg2 > i && originIdxOnLeg2 < toIdx) {
          continue;
        }
        const seg = this.resolveSegment(template, hubCode, toCode);
        if (!seg) continue;
        for (const c of template.classes) {
          const avail = this.buildClassAvailability(
            template,
            c,
            seg.distanceRatio,
            journeyDate,
            quota,
            1,
            seg.fromIdx > 0
          );
          if (avail.prediction.probability >= 75) {
            secondLegs.push({
              trainNumber: template.trainNumber,
              trainName: template.trainName,
              from: hubCode,
              to: toCode,
              departureTime: seg.originStop.departureTime,
              arrivalTime: seg.destStop.arrivalTime,
              arrivalDayOffset: seg.arrivalDayOffset,
              classCode: avail.classCode,
              displayStatus: avail.displayStatus,
              fareInr: avail.fare.totalFareInr,
              probability: avail.prediction.probability,
              prediction: avail.prediction,
            });
            trainLegs += 1;
            secondHubCounts.set(hubCode, (secondHubCounts.get(hubCode) ?? 0) + 1);
            break;
          }
        }
      }
    }

    return { firstLegs, secondLegs };
  }

  async searchTrains(query: TrainSearchQuery): Promise<TrainSearchResult> {
    const from = STATION_BY_CODE.get(query.from);
    const to = STATION_BY_CODE.get(query.to);

    if (!from) {
      throw new NotFoundError('STATION_NOT_FOUND', `Unknown origin station: ${query.from}`);
    }
    if (!to) {
      throw new NotFoundError('STATION_NOT_FOUND', `Unknown destination station: ${query.to}`);
    }

    const includeNonRunning = Boolean(query.includeNonRunning);
    const trains = this.findDirectTrains(
      from.code,
      to.code,
      query.date,
      query.quota,
      query.classCode,
      includeNonRunning
    );

    const fullCatalogDirect = query.classCode
      ? this.findDirectTrains(from.code, to.code, query.date, query.quota, undefined, includeNonRunning)
      : trains;

    const nearbyTrains: TrainService[] = [];
    if (from.nearbyGroup || to.nearbyGroup) {
      const fromAlts = from.nearbyGroup
        ? SEED_STATIONS.filter((s) => s.nearbyGroup === from.nearbyGroup)
        : [from];
      const toAlts = to.nearbyGroup
        ? SEED_STATIONS.filter((s) => s.nearbyGroup === to.nearbyGroup)
        : [to];

      for (const altFrom of fromAlts) {
        for (const altTo of toAlts) {
          if (altFrom.code === from.code && altTo.code === to.code) continue;
          nearbyTrains.push(
            ...this.findDirectTrains(
              altFrom.code,
              altTo.code,
              query.date,
              query.quota,
              undefined,
              includeNonRunning
            )
          );
        }
      }
    }

    const { firstLegs, secondLegs } = this.collectSplitCandidates(
      from.code,
      to.code,
      query.date,
      query.quota
    );

    const boardingExtensions = this.collectBoardingExtensions(
      from.code,
      to.code,
      query.date,
      query.quota,
      fullCatalogDirect
    );

    let finalTrains = trains;
    let directCatalogForAlts = fullCatalogDirect;

    if (fullCatalogDirect.length === 0) {
      const corridorTemplates = buildPanIndiaCorridorTrains(
        from,
        to,
        STATION_COORDS,
        CURATED_TRAIN_NUMBERS
      );
      directCatalogForAlts = this.buildDirectTrainsFromTemplates(
        corridorTemplates,
        from.code,
        to.code,
        query.date,
        query.quota
      );
      finalTrains = query.classCode
        ? this.buildDirectTrainsFromTemplates(
            corridorTemplates,
            from.code,
            to.code,
            query.date,
            query.quota,
            query.classCode
          )
        : directCatalogForAlts;
    }

    const alternateRoutes = recommendAlternateRoutes({
      from: from.code,
      to: to.code,
      preferredClass: query.classCode,
      directTrains: directCatalogForAlts,
      firstLegs,
      secondLegs,
      nearbyTrains,
      boardingExtensions,
    });

    return {
      route: { from, to, journeyDate: query.date },
      trains: finalTrains,
      alternateRoutes,
    };
  }

  async lookupTrains(query: string, limit = 12): Promise<TrainLookupItem[]> {
    const clean = query.trim().toLowerCase();
    const toLookupItem = (t: SeedTrainTemplate): TrainLookupItem => {
      const first = t.stops[0]!;
      const last = t.stops[t.stops.length - 1]!;
      return {
        trainNumber: t.trainNumber,
        trainName: t.trainName,
        trainType: t.trainType,
        originCode: first.stationCode,
        originName: first.stationName,
        destinationCode: last.stationCode,
        destinationName: last.stationName,
        runningDays: [...t.runningDays],
      };
    };

    if (!clean) {
      return SEED_TRAINS.slice(0, limit).map(toLookupItem);
    }

    const scored: Array<{ template: SeedTrainTemplate; score: number }> = [];
    for (const t of SEED_TRAINS) {
      const numLower = t.trainNumber.toLowerCase();
      const nameLower = t.trainName.toLowerCase();
      let score = 0;
      if (numLower === clean) score = 200;
      else if (numLower.startsWith(clean)) score = 150;
      else if (nameLower.startsWith(clean)) score = 120;
      else if (nameLower.includes(clean)) score = 80;
      if (score > 0) {
        if (CURATED_TRAIN_NUMBERS.has(t.trainNumber)) score += 10;
        scored.push({ template: t, score });
      }
    }

    return scored
      .sort(
        (a, b) =>
          b.score - a.score ||
          a.template.trainNumber.localeCompare(b.template.trainNumber)
      )
      .slice(0, limit)
      .map((item) => toLookupItem(item.template));
  }

  async getTrainSchedule(trainNumber: string): Promise<TrainScheduleDetail> {
    const template = TRAIN_BY_NUMBER.get(trainNumber);
    if (!template) {
      throw new NotFoundError('TRAIN_NOT_FOUND', `Train ${trainNumber} not found`);
    }
    const first = template.stops[0]!;
    const last = template.stops[template.stops.length - 1]!;
    const depMins = parseMinutes(first.departureTime, first.dayOffset);
    const arrMins = parseMinutes(last.arrivalTime, last.dayOffset);

    return {
      trainNumber: template.trainNumber,
      trainName: template.trainName,
      trainType: template.trainType,
      rakeType: inferRakeType(template.trainType),
      punctualityScore: template.punctualityScore,
      hasPantry: template.hasPantry,
      runningDays: [...template.runningDays],
      totalDistanceKm: Math.max(40, last.distanceKm - first.distanceKm),
      totalDurationMinutes: Math.max(30, arrMins - depMins),
      stops: [...template.stops],
      classes: template.classes.map((c) => c.classCode),
    };
  }

  async getTrainCoachLayout(
    trainNumber: string,
    _stationCode?: string
  ): Promise<TrainCoachLayout> {
    const template = TRAIN_BY_NUMBER.get(trainNumber);
    if (!template) {
      throw new NotFoundError('TRAIN_NOT_FOUND', `Train ${trainNumber} not found`);
    }
    return buildTrainCoachLayout({
      trainNumber: template.trainNumber,
      trainName: template.trainName,
      trainType: template.trainType,
      hasPantry: template.hasPantry,
      classes: template.classes.map((c) => c.classCode),
    });
  }

  async getRunningStatus(
    trainNumber: string,
    startDate: string
  ): Promise<TrainRunningStatus> {
    const template = TRAIN_BY_NUMBER.get(trainNumber);
    if (!template) {
      throw new NotFoundError('TRAIN_NOT_FOUND', `Train ${trainNumber} not found`);
    }
    return simulateTrainRunningStatus({
      trainNumber: template.trainNumber,
      trainName: template.trainName,
      trainType: template.trainType,
      stops: template.stops,
      startDate,
      now: this.now(),
    });
  }

  async getStationBoard(query: StationBoardQuery): Promise<StationBoardResult> {
    const station = STATION_BY_CODE.get(query.stationCode);
    if (!station) {
      throw new NotFoundError(
        'STATION_NOT_FOUND',
        `Unknown station code: ${query.stationCode}`
      );
    }

    const siblingHubs = station.nearbyGroup
      ? SEED_STATIONS.filter(
          (s) => s.nearbyGroup === station.nearbyGroup && s.code !== station.code
        )
      : [];

    const now = this.now();
    const istDate = new Date(now.getTime() + 330 * 60_000);
    const nowIstMinutes = istDate.getUTCHours() * 60 + istDate.getUTCMinutes();
    const todayIso = istDate.toISOString().slice(0, 10);
    const todayWeekday = getWeekdayCode(todayIso);
    const maxWindowMins = query.windowHours * 60;

    const addMinutesToClock = (hhmm: string, deltaMins: number): string => {
      const total = (parseMinutes(hhmm, 0) + deltaMins + 1440) % 1440;
      const h = String(Math.floor(total / 60)).padStart(2, '0');
      const m = String(total % 60).padStart(2, '0');
      return `${h}:${m}`;
    };

    const rawEntries: Array<{ entry: StationBoardEntry; offsetMins: number }> = [];
    const trainsAtHub = TRAINS_AT_STATION.get(station.code) ?? [];

    for (const template of trainsAtHub) {
      const idx = TRAIN_STOP_INDEX.get(template.trainNumber)?.get(station.code);
      if (idx === undefined) continue;
      if (query.direction === 'arrivals' && idx === 0) continue;
      if (query.direction === 'departures' && idx === template.stops.length - 1) continue;

      const stop = template.stops[idx]!;
      const origin = template.stops[0]!;
      const dest = template.stops[template.stops.length - 1]!;
      const refClock =
        query.direction === 'arrivals'
          ? stop.arrivalTime
          : idx === 0
            ? stop.departureTime
            : stop.arrivalTime;
      const schedMins = parseMinutes(refClock, 0);
      let diff = schedMins - nowIstMinutes;
      if (diff < -30) diff += 1440;
      if (diff > maxWindowMins) continue;

      const delaySeed =
        (Number(template.trainNumber.slice(-2)) * 7 + idx * 3) %
        (template.trainType === 'RAJDHANI' || template.trainType === 'VANDE_BHARAT'
          ? 9
          : 22);
      const delayMinutes = idx === 0 ? 0 : delaySeed;

      rawEntries.push({
        offsetMins: diff,
        entry: {
          trainNumber: template.trainNumber,
          trainName: template.trainName,
          trainType: template.trainType,
          originCode: origin.stationCode,
          originName: origin.stationName,
          destinationCode: dest.stationCode,
          destinationName: dest.stationName,
          scheduledArrival: stop.arrivalTime,
          scheduledDeparture: stop.departureTime,
          etaArrival: idx === 0 ? stop.arrivalTime : addMinutesToClock(stop.arrivalTime, delayMinutes),
          etaDeparture: addMinutesToClock(stop.departureTime, delayMinutes),
          delayMinutes,
          haltMinutes: stop.haltMinutes,
          platform: stop.platform,
          runningDays: [...template.runningDays],
          runsToday: template.runningDays.includes(todayWeekday),
          classes: template.classes.map((c) => c.classCode),
        },
      });
    }

    const entries = rawEntries
      .sort((a, b) => a.offsetMins - b.offsetMins)
      .slice(0, 40)
      .map((item) => item.entry);

    return {
      station,
      siblingHubs,
      windowHours: query.windowHours,
      direction: query.direction,
      entries,
      source: 'SANDBOX_TIMETABLE',
    };
  }

  async lookupPnr(pnr: string): Promise<PnrRecord | null> {
    return this.store.pnrs.get(pnr) ?? null;
  }

  isBookingOwnedBy(pnr: string, sessionId: string): boolean {
    const booking = this.store.bookings.get(pnr);
    return Boolean(booking && booking.sessionId === sessionId);
  }

  async simulateChartPreparation(pnr: string, sessionId: string): Promise<PnrRecord> {
    const record = this.store.pnrs.get(pnr);
    if (!record) {
      throw new NotFoundError('PNR_NOT_FOUND', `No PNR record found for ${pnr}`);
    }

    if (record.source === 'SANDBOX_USER' && !this.isBookingOwnedBy(pnr, sessionId)) {
      throw new ForbiddenError('FORBIDDEN', 'You can only simulate chart prep for your own bookings');
    }

    if (record.overallStatus === 'CANCELLED') {
      throw new ConflictError('ALREADY_CANCELLED', 'Cancelled PNRs cannot undergo chart preparation');
    }

    if (record.chartStatus === 'CHART_PREPARED') {
      throw new ConflictError('ALREADY_CHARTED', `Chart is already prepared for PNR ${pnr}`);
    }

    const shouldConfirm =
      record.overallStatus === 'RAC' ||
      record.overallStatus === 'CONFIRMED' ||
      (record.prediction?.probability ?? 0) >= 50;

    let updatedPassengers = record.passengers;
    let nextStatus = record.overallStatus;

    if (shouldConfirm) {
      const upgraded = allocatePassengers({
        inputs: record.passengers.map((p) => ({
          name: p.name,
          age: p.age,
          gender: p.gender,
          berthPreference: p.berthPreference,
        })),
        classCode: record.classCode,
        availableCount: record.passengers.length,
        currentWaitlist: 0,
        currentRac: 0,
        poolStatus: 'AVL',
      });
      updatedPassengers = record.passengers.map((orig, idx) => {
        const next = upgraded.passengers[idx]!;
        return {
          ...orig,
          currentStatus: next.currentStatus,
          coach: next.coach,
          berthNumber: next.berthNumber,
          berthType: next.berthType,
        };
      });
      nextStatus = 'CONFIRMED';
    }

    const updatedRecord: PnrRecord = {
      ...record,
      chartStatus: 'CHART_PREPARED',
      overallStatus: nextStatus,
      passengers: updatedPassengers,
      prediction: calculateConfirmationPrediction({
        status: nextStatus === 'CONFIRMED' ? 'AVL' : 'GNWL',
        position: nextStatus === 'CONFIRMED' ? 1 : 12,
        classCode: record.classCode,
        daysToDeparture: 0,
      }),
      lastSyncedIso: this.now().toISOString(),
    };

    this.store.pnrs.set(pnr, updatedRecord);

    const userBooking = this.store.bookings.get(pnr);
    if (userBooking) {
      this.store.bookings.set(pnr, {
        ...userBooking,
        passengers: updatedPassengers,
        bookingStatus: nextStatus === 'CONFIRMED' ? 'CONFIRMED' : userBooking.bookingStatus,
      });
    }

    return updatedRecord;
  }

  async quoteFare(input: FareQuoteQuery): Promise<FareBreakdown> {
    let template = TRAIN_BY_NUMBER.get(input.trainNumber);
    if (!template && input.from && input.to) {
      const fromSt = STATION_BY_CODE.get(input.from);
      const toSt = STATION_BY_CODE.get(input.to);
      if (fromSt && toSt) {
        template = resolvePanIndiaCorridorTrain(
          input.trainNumber,
          fromSt,
          toSt,
          STATION_COORDS,
          CURATED_TRAIN_NUMBERS
        );
      }
    }
    if (!template) {
      throw new NotFoundError('TRAIN_NOT_FOUND', `Train ${input.trainNumber} not found`);
    }
    const cls = template.classes.find((c) => c.classCode === input.classCode);
    if (!cls) {
      throw new NotFoundError(
        'CLASS_NOT_FOUND',
        `Class ${input.classCode} not offered on train ${input.trainNumber}`
      );
    }

    let distanceRatio = 1;
    if (input.from && input.to) {
      const seg = this.resolveSegment(template, input.from, input.to);
      if (seg) distanceRatio = seg.distanceRatio;
    }
    const scaledBase = Math.max(95, Math.round(cls.baseFarePerPax * distanceRatio));

    return calculateFareBreakdown({
      baseFarePerPax: scaledBase,
      trainType: template.trainType,
      classCode: input.classCode,
      quota: input.quota,
      passengerCount: input.passengerCount,
      freeCancellation: Boolean(input.freeCancellation),
    });
  }

  async createBooking(cmd: CreateBookingCommand): Promise<BookingRecord> {
    const { request, sessionId, idempotencyKey } = cmd;
    const payloadHash = hashCreateRequest(cmd);

    if (idempotencyKey) {
      const idemComposite = `${sessionId}:${idempotencyKey}`;
      const existingEntry = this.store.idempotencyIndex.get(idemComposite);
      if (existingEntry) {
        if (existingEntry.payloadHash !== payloadHash) {
          throw new ConflictError(
            'IDEMPOTENCY_CONFLICT',
            'Idempotency-Key already used with a different booking payload'
          );
        }
        const existing = this.store.bookings.get(existingEntry.pnr);
        if (existing) return existing;
      }
    }

    const fromStation = STATION_BY_CODE.get(request.from);
    const toStation = STATION_BY_CODE.get(request.to);
    if (!fromStation || !toStation) {
      throw new NotFoundError('STATION_NOT_FOUND', 'Origin or destination station unknown');
    }

    const template =
      TRAIN_BY_NUMBER.get(request.trainNumber) ??
      resolvePanIndiaCorridorTrain(
        request.trainNumber,
        fromStation,
        toStation,
        STATION_COORDS,
        CURATED_TRAIN_NUMBERS
      );
    if (!template) {
      throw new NotFoundError('TRAIN_NOT_FOUND', `Train ${request.trainNumber} not found`);
    }
    const seg = this.resolveSegment(template, request.from, request.to);
    if (!seg) {
      throw new NotFoundError(
        'ROUTE_NOT_FOUND',
        `Train ${request.trainNumber} does not serve ${request.from} -> ${request.to}`
      );
    }
    const boardingCode = request.boardingStationCode ?? request.from;
    const boardingIdx = seg.stops.findIndex((s) => s.stationCode === boardingCode);
    if (boardingIdx === -1 || boardingIdx >= seg.stops.length - 1) {
      throw new ValidationError(
        `Boarding station ${boardingCode} is not valid between ${request.from} and ${request.to} on train ${request.trainNumber}`
      );
    }

    const classProfile = template.classes.find((c) => c.classCode === request.classCode);
    if (!classProfile) {
      throw new NotFoundError(
        'CLASS_NOT_FOUND',
        `Class ${request.classCode} is not available on train ${request.trainNumber}`
      );
    }

    const invKey = inventoryKey(
      template.trainNumber,
      request.journeyDate,
      request.classCode,
      request.quota
    );
    const existingOverride = this.store.inventoryOverrides.get(invKey);
    const seededCounts = this.resolveQuotaSeedCounts(
      template,
      classProfile,
      diffDaysUtc(request.journeyDate, this.now()),
      request.quota,
      seg.fromIdx > 0
    );
    const currentAvailable = existingOverride
      ? existingOverride.availableCount
      : seededCounts.availableCount;
    const currentWaitlist = existingOverride
      ? existingOverride.waitlistCount
      : seededCounts.waitlistPosition;
    const currentRac = existingOverride
      ? existingOverride.racCount
      : seededCounts.racPosition;

    const currentAvail = this.buildClassAvailability(
      template,
      classProfile,
      seg.distanceRatio,
      request.journeyDate,
      request.quota,
      request.passengers.length,
      seg.fromIdx > 0
    );

    if (currentAvail.status === 'REGRET' || currentAvail.status === 'CANCELLED') {
      throw new ConflictError('SOLD_OUT', 'Selected class is no longer accepting bookings');
    }

    const scaledBase = Math.max(95, Math.round(classProfile.baseFarePerPax * seg.distanceRatio));
    const fareBreakdown = calculateFareBreakdown({
      baseFarePerPax: scaledBase,
      trainType: template.trainType,
      classCode: request.classCode,
      quota: request.quota,
      passengerCount: request.passengers.length,
      freeCancellation: request.freeCancellation,
    });

    if (
      request.quotedTotalFareInr !== undefined &&
      request.quotedTotalFareInr !== fareBreakdown.totalFareInr
    ) {
      throw new ConflictError(
        'FARE_CHANGED',
        `Server-verified fare is ₹${fareBreakdown.totalFareInr}, differing from quoted ₹${request.quotedTotalFareInr}`
      );
    }

    const allocation = allocatePassengers({
      inputs: request.passengers,
      classCode: request.classCode,
      availableCount: currentAvailable,
      currentWaitlist,
      currentRac,
      poolStatus: currentAvail.status,
    });

    const addedRac = allocation.passengers.filter((p) => p.bookingStatus.startsWith('RAC')).length;
    this.store.inventoryOverrides.set(invKey, {
      availableCount: Math.max(0, currentAvailable - allocation.usedConfirmed),
      waitlistCount: currentWaitlist + allocation.addedWaitlist,
      racCount: currentRac + addedRac,
    });

    if (this.store.bookings.size >= MAX_SANDBOX_BOOKINGS) {
      const oldestPnr = this.store.bookings.keys().next().value;
      if (oldestPnr) {
        this.store.bookings.delete(oldestPnr);
        this.store.pnrs.delete(oldestPnr);
      }
    }

    const pnr = generatePnr(new Set(this.store.pnrs.keys()));
    const nowIso = this.now().toISOString();

    const booking: BookingRecord = {
      bookingId: randomUUID(),
      pnr,
      sessionId,
      ...(idempotencyKey ? { idempotencyKey } : {}),
      contactEmail: request.contactEmail,
      contactPhone: request.contactPhone,
      ...(request.irctcUserId ? { irctcUserId: request.irctcUserId } : {}),
      freeCancellation: request.freeCancellation,
      trainNumber: template.trainNumber,
      trainName: template.trainName,
      journeyDate: request.journeyDate,
      from: fromStation.code,
      fromName: fromStation.name,
      boardingStationCode: boardingCode,
      to: toStation.code,
      toName: toStation.name,
      departureTime: seg.originStop.departureTime,
      arrivalTime: seg.destStop.arrivalTime,
      classCode: request.classCode,
      quota: request.quota,
      passengers: allocation.passengers,
      fareBreakdown,
      bookingStatus: allocation.overallStatus,
      paymentStatus: 'SANDBOX_PAID',
      createdAtIso: nowIso,
    };

    const pnrRecord: PnrRecord = {
      pnr,
      trainNumber: template.trainNumber,
      trainName: template.trainName,
      journeyDate: request.journeyDate,
      fromStationCode: fromStation.code,
      fromStationName: fromStation.name,
      toStationCode: toStation.code,
      toStationName: toStation.name,
      boardingStationCode: boardingCode,
      departureTime: seg.originStop.departureTime,
      arrivalTime: seg.destStop.arrivalTime,
      classCode: request.classCode,
      quota: request.quota,
      chartStatus: 'CHART_NOT_PREPARED',
      overallStatus: allocation.overallStatus,
      passengers: allocation.passengers,
      prediction: calculateConfirmationPrediction({
        status: allocation.overallStatus === 'CONFIRMED' ? 'AVL' : allocation.overallStatus === 'RAC' ? 'RAC' : 'GNWL',
        position: allocation.overallStatus === 'CONFIRMED' ? 1 : currentWaitlist + 1,
        classCode: request.classCode,
        daysToDeparture: diffDaysUtc(request.journeyDate, this.now()),
      }),
      bookedAtIso: nowIso,
      lastSyncedIso: nowIso,
      source: 'SANDBOX_USER',
    };

    this.store.bookings.set(pnr, booking);
    this.store.pnrs.set(pnr, pnrRecord);
    if (idempotencyKey) {
      this.store.idempotencyIndex.set(`${sessionId}:${idempotencyKey}`, {
        pnr,
        payloadHash,
      });
    }

    return booking;
  }

  async listBookings(
    sessionId: string,
    filters: BookingListQuery = {}
  ): Promise<BookingRecord[]> {
    const all = Array.from(this.store.bookings.values())
      .filter((b) => b.sessionId === sessionId)
      .filter((b) => !filters.status || b.bookingStatus === filters.status)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

    const offset = filters.offset ?? 0;
    const limit = filters.limit ?? 20;
    return all.slice(offset, offset + limit);
  }

  async cancelBooking(pnr: string, sessionId: string): Promise<CancellationResult> {
    const booking = this.store.bookings.get(pnr);
    if (!booking) {
      if (this.store.pnrs.has(pnr)) {
        throw new ForbiddenError('SEED_PNR_LOCKED', 'Demo seed PNRs cannot be cancelled');
      }
      throw new NotFoundError('BOOKING_NOT_FOUND', `Booking for PNR ${pnr} not found`);
    }

    if (booking.sessionId !== sessionId) {
      throw new ForbiddenError('FORBIDDEN', 'You cannot cancel a booking owned by another session');
    }

    if (booking.bookingStatus === 'CANCELLED') {
      throw new ConflictError('ALREADY_CANCELLED', `PNR ${pnr} is already cancelled`);
    }

    const refund = calculateCancellationRefund({
      totalFareInr: booking.fareBreakdown.totalFareInr,
      convenienceFeeTotal: booking.fareBreakdown.convenienceFeeTotal,
      cancellationShieldTotal: booking.fareBreakdown.cancellationShieldTotal,
      classCode: booking.classCode,
      passengerCount: booking.passengers.length,
      bookingStatus: booking.bookingStatus,
      freeCancellation: booking.freeCancellation,
    });

    const cancelledAtIso = this.now().toISOString();
    const cancelledPassengers = booking.passengers.map((p) => ({
      ...p,
      currentStatus: 'CAN',
    }));

    this.store.bookings.set(pnr, {
      ...booking,
      passengers: cancelledPassengers,
      bookingStatus: 'CANCELLED',
      paymentStatus: 'REFUNDED',
      cancellationFeeInr: refund.cancellationFeeInr,
      refundAmountInr: refund.refundAmountInr,
      cancelledAtIso,
    });

    const pnrRecord = this.store.pnrs.get(pnr);
    if (pnrRecord) {
      this.store.pnrs.set(pnr, {
        ...pnrRecord,
        overallStatus: 'CANCELLED',
        passengers: cancelledPassengers,
        lastSyncedIso: cancelledAtIso,
      });
    }

    const confirmedReleased = booking.passengers.filter((p) =>
      p.bookingStatus.startsWith('CNF')
    ).length;
    if (confirmedReleased > 0) {
      const invKey = inventoryKey(
        booking.trainNumber,
        booking.journeyDate,
        booking.classCode,
        booking.quota
      );
      const existingInv = this.store.inventoryOverrides.get(invKey);
      if (existingInv) {
        this.store.inventoryOverrides.set(invKey, {
          availableCount: existingInv.availableCount + confirmedReleased,
          waitlistCount: existingInv.waitlistCount,
          racCount: existingInv.racCount,
        });
      }
    }

    return {
      pnr,
      bookingStatus: 'CANCELLED',
      cancellationFeeInr: refund.cancellationFeeInr,
      refundAmountInr: refund.refundAmountInr,
      cancelledAtIso,
    };
  }

  async exploreTravel(query: ExploreQuery): Promise<{
    flights: FlightOption[];
    hotels: HotelOption[];
  }> {
    const cityClean = query.city?.trim().toLowerCase();

    const matchesFlight = (f: FlightOption) => {
      if (query.stationCode && f.nearRailHubCode !== query.stationCode) return false;
      if (
        cityClean &&
        !f.originCity.toLowerCase().includes(cityClean) &&
        !f.destinationCity.toLowerCase().includes(cityClean)
      ) {
        return false;
      }
      if (query.maxPriceInr && f.fareInr > query.maxPriceInr) return false;
      return true;
    };

    const matchesHotel = (h: HotelOption) => {
      if (query.stationCode && h.nearestStationCode !== query.stationCode) return false;
      if (cityClean && !h.city.toLowerCase().includes(cityClean)) return false;
      if (query.maxPriceInr && h.pricePerNightInr > query.maxPriceInr) return false;
      return true;
    };

    const flights =
      query.kind === 'hotels'
        ? []
        : SEED_FLIGHTS.filter(matchesFlight).sort((a, b) => a.fareInr - b.fareInr);

    const hotels =
      query.kind === 'flights'
        ? []
        : SEED_HOTELS.filter(matchesHotel).sort((a, b) => {
            if (query.sortBy === 'rating') return b.guestRating - a.guestRating;
            if (query.sortBy === 'distance') return a.distanceToStationKm - b.distanceToStationKm;
            return a.pricePerNightInr - b.pricePerNightInr;
          });

    return { flights, hotels };
  }
}
