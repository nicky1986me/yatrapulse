import type {
  LiveStopTelemetry,
  RouteStop,
  TrainRunningStatus,
  TrainType,
} from '@/lib/schemas';

const IST_OFFSET_MS = 330 * 60 * 1000;

function hmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatShiftedClock(baseDateIso: string, minutesFromStartMidnight: number): string {
  const baseUtcMs = new Date(`${baseDateIso}T00:00:00Z`).getTime() - IST_OFFSET_MS;
  const targetMs = baseUtcMs + minutesFromStartMidnight * 60_000 + IST_OFFSET_MS;
  const d = new Date(targetMs);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function hashTrainStart(trainNumber: string, startDate: string): number {
  const str = `${trainNumber}:${startDate}`;
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic NTES-style train running status simulation relative to IST startDate.
 */
export function simulateTrainRunningStatus(params: {
  readonly trainNumber: string;
  readonly trainName: string;
  readonly trainType: TrainType;
  readonly stops: readonly RouteStop[];
  readonly startDate: string;
  readonly now: Date;
}): TrainRunningStatus {
  const { trainNumber, trainName, trainType, stops, startDate, now } = params;
  const baseSeed = hashTrainStart(trainNumber, startDate);
  const maxDelay =
    trainType === 'VANDE_BHARAT' || trainType === 'RAJDHANI' || trainType === 'SHATABDI'
      ? 14
      : trainType === 'SUPERFAST' || trainType === 'DURONTO'
        ? 28
        : 42;

  // Convert startDate 00:00 IST into UTC epoch ms
  const originStartUtcMs = new Date(`${startDate}T00:00:00Z`).getTime() - IST_OFFSET_MS;
  const nowMinutesSinceStart = (now.getTime() - originStartUtcMs) / 60_000;

  let curDelay = 0;
  let lastArrCheck = 0;

  const telemetryStops: LiveStopTelemetry[] = stops.map((stop, idx) => {
    if (idx > 0) {
      const stepDrift = ((baseSeed + idx * 17) % 11) - 4;
      curDelay = Math.max(0, Math.min(maxDelay, curDelay + stepDrift));
    }
    const schedArrRel = stop.dayOffset * 1440 + hmToMinutes(stop.arrivalTime);
    const depRollover =
      hmToMinutes(stop.departureTime) < hmToMinutes(stop.arrivalTime) ? 1 : 0;
    const schedDepRel = (stop.dayOffset + depRollover) * 1440 + hmToMinutes(stop.departureTime);

    const etaArrRel = Math.max(lastArrCheck, schedArrRel + curDelay);
    const etaDepRel = Math.max(etaArrRel + stop.haltMinutes, schedDepRel + curDelay);
    lastArrCheck = etaDepRel;

    let stopState: LiveStopTelemetry['stopState'] = 'UPCOMING';
    if (idx === stops.length - 1) {
      stopState = nowMinutesSinceStart >= etaArrRel ? 'DEPARTED' : 'UPCOMING';
    } else if (nowMinutesSinceStart >= etaDepRel) {
      stopState = 'DEPARTED';
    } else if (nowMinutesSinceStart >= etaArrRel) {
      stopState = 'AT_STATION';
    }

    return {
      stationCode: stop.stationCode,
      stationName: stop.stationName,
      dayOffset: stop.dayOffset,
      distanceKm: stop.distanceKm,
      platform: stop.platform,
      scheduledArrival: stop.arrivalTime,
      actualOrEtaArrival: formatShiftedClock(startDate, etaArrRel),
      scheduledDeparture: stop.departureTime,
      actualOrEtaDeparture: formatShiftedClock(startDate, etaDepRel),
      delayMinutes: idx === 0 ? 0 : curDelay,
      haltMinutes: stop.haltMinutes,
      stopState,
    };
  });

  const lastStop = telemetryStops[telemetryStops.length - 1]!;
  const firstStop = telemetryStops[0]!;
  const atStation = telemetryStops.find((s) => s.stopState === 'AT_STATION');
  const nextUpcoming = telemetryStops.find((s) => s.stopState === 'UPCOMING');
  const departedStops = telemetryStops.filter((s) => s.stopState === 'DEPARTED');
  const lastDeparted = departedStops[departedStops.length - 1];

  let currentStationCode = firstStop.stationCode;
  let currentStationName = firstStop.stationName;
  let overallDelayMinutes = 0;
  let runningState: TrainRunningStatus['runningState'] = 'YET_TO_START';
  let statusSummary = `Scheduled to depart ${firstStop.stationName} (${firstStop.stationCode}) at ${firstStop.scheduledDeparture}.`;

  if (lastStop.stopState === 'DEPARTED') {
    currentStationCode = lastStop.stationCode;
    currentStationName = lastStop.stationName;
    overallDelayMinutes = lastStop.delayMinutes;
    runningState = 'TERMINATED';
    statusSummary =
      overallDelayMinutes > 5
        ? `Arrived at ${lastStop.stationName} (${lastStop.stationCode}) at ${lastStop.actualOrEtaArrival} (${overallDelayMinutes}m late).`
        : `Arrived on time at ${lastStop.stationName} (${lastStop.stationCode}) at ${lastStop.actualOrEtaArrival}.`;
  } else if (atStation) {
    currentStationCode = atStation.stationCode;
    currentStationName = atStation.stationName;
    overallDelayMinutes = atStation.delayMinutes;
    runningState = overallDelayMinutes > 5 ? 'DELAYED' : 'ON_TIME';
    statusSummary = `Currently at ${atStation.stationName} (${atStation.stationCode}, PF ${atStation.platform})${
      overallDelayMinutes > 5 ? ` · Running ${overallDelayMinutes}m late` : ' · Right Time'
    }.`;
  } else if (lastDeparted && nextUpcoming) {
    currentStationCode = lastDeparted.stationCode;
    currentStationName = lastDeparted.stationName;
    overallDelayMinutes = nextUpcoming.delayMinutes;
    runningState = overallDelayMinutes > 5 ? 'DELAYED' : 'ON_TIME';
    statusSummary = `Departed ${lastDeparted.stationName} (${lastDeparted.stationCode}) at ${lastDeparted.actualOrEtaDeparture} · Next: ${nextUpcoming.stationName} (${nextUpcoming.stationCode}) ETA ${nextUpcoming.actualOrEtaArrival}${
      overallDelayMinutes > 5 ? ` (+${overallDelayMinutes}m)` : ' (On Time)'
    }.`;
  }

  return {
    trainNumber,
    trainName,
    trainType,
    startDate,
    currentStationCode,
    currentStationName,
    ...(nextUpcoming
      ? { nextStationCode: nextUpcoming.stationCode, nextStationName: nextUpcoming.stationName }
      : {}),
    overallDelayMinutes,
    runningState,
    statusSummary,
    lastUpdatedIso: now.toISOString(),
    stops: telemetryStops,
    source: 'SANDBOX_SIMULATED',
  };
}
