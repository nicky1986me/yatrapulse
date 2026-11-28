import { z } from 'zod';
import {
  AvailabilityStatusSchema,
  ClassCodeSchema,
  IsoDateSchema,
  QuotaCodeSchema,
  StationCodeSchema,
  TrainNumberSchema,
} from './common';

export const StationSchema = z.object({
  code: StationCodeSchema,
  name: z.string().min(2),
  city: z.string().min(2),
  state: z.string().min(2),
  zone: z.string().min(2),
  isMajorHub: z.boolean(),
  aliases: z.array(z.string()),
  nearbyGroup: z.string().optional(),
});

export const PredictionFactorSchema = z.object({
  key: z.string(),
  impact: z.enum(['POSITIVE', 'NEUTRAL', 'NEGATIVE']),
  summary: z.string(),
});

export const ConfirmationPredictionSchema = z.object({
  probability: z.number().int().min(0).max(100),
  confidenceBand: z.enum(['HIGH', 'MEDIUM', 'LOW']),
  label: z.enum(['Confirmed', 'High Chance', 'Moderate', 'Low Chance', 'Not Available']),
  factors: z.array(PredictionFactorSchema),
});

export const FareBreakdownSchema = z.object({
  currency: z.literal('INR'),
  baseFarePerPax: z.number().int().nonnegative(),
  reservationChargePerPax: z.number().int().nonnegative(),
  superfastChargePerPax: z.number().int().nonnegative(),
  tatkalChargePerPax: z.number().int().nonnegative(),
  gstPerPax: z.number().int().nonnegative(),
  convenienceFeeTotal: z.number().int().nonnegative(),
  cancellationShieldTotal: z.number().int().nonnegative(),
  passengerCount: z.number().int().min(1).max(6),
  totalFareInr: z.number().int().nonnegative(),
});

export const ClassAvailabilitySchema = z.object({
  classCode: ClassCodeSchema,
  quota: QuotaCodeSchema,
  status: AvailabilityStatusSchema,
  displayStatus: z.string(),
  availableCount: z.number().int().nonnegative(),
  waitlistPosition: z.number().int().nonnegative(),
  racPosition: z.number().int().nonnegative(),
  fare: FareBreakdownSchema,
  prediction: ConfirmationPredictionSchema,
  lastUpdatedIso: z.string(),
});

export const RouteStopSchema = z.object({
  stationCode: StationCodeSchema,
  stationName: z.string(),
  arrivalTime: z.string(),
  departureTime: z.string(),
  haltMinutes: z.number().int().nonnegative(),
  dayOffset: z.number().int().nonnegative(),
  distanceKm: z.number().int().nonnegative(),
  platform: z.string(),
});

export const TrainTypeSchema = z.enum([
  'VANDE_BHARAT',
  'RAJDHANI',
  'SHATABDI',
  'DURONTO',
  'SUPERFAST',
  'MAIL_EXPRESS',
]);

export const DayOfWeekSchema = z.enum(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']);

export const TrainServiceSchema = z.object({
  trainNumber: TrainNumberSchema,
  trainName: z.string().min(3),
  trainType: TrainTypeSchema,
  origin: StationSchema,
  destination: StationSchema,
  departureTime: z.string().regex(/^\d{2}:\d{2}$/),
  arrivalTime: z.string().regex(/^\d{2}:\d{2}$/),
  arrivalDayOffset: z.number().int().nonnegative(),
  durationMinutes: z.number().int().positive(),
  distanceKm: z.number().int().positive(),
  punctualityScore: z.number().int().min(50).max(100),
  hasPantry: z.boolean(),
  runningDays: z.array(DayOfWeekSchema),
  stops: z.array(RouteStopSchema),
  classes: z.array(ClassAvailabilitySchema),
});

export const AlternateRouteLegSchema = z.object({
  trainNumber: TrainNumberSchema,
  trainName: z.string(),
  from: StationCodeSchema,
  to: StationCodeSchema,
  departureTime: z.string(),
  arrivalTime: z.string(),
  classCode: ClassCodeSchema,
  displayStatus: z.string(),
  fareInr: z.number().int().positive(),
  prediction: ConfirmationPredictionSchema,
});

export const AlternateRouteSuggestionSchema = z.object({
  id: z.string(),
  kind: z.enum(['CLASS_SWITCH', 'SPLIT_RAIL', 'NEARBY_TERMINAL', 'BOARDING_EXTEND']),
  summary: z.string(),
  layoverStationCode: StationCodeSchema.optional(),
  layoverMinutes: z.number().int().positive().optional(),
  boardingStationCode: StationCodeSchema.optional(),
  combinedConfirmationProbability: z.number().int().min(0).max(100),
  totalFareInr: z.number().int().positive(),
  legs: z.array(AlternateRouteLegSchema).min(1).max(2),
});

export const TrainSearchQuerySchema = z
  .object({
    from: StationCodeSchema,
    to: StationCodeSchema,
    date: IsoDateSchema,
    classCode: ClassCodeSchema.optional(),
    quota: QuotaCodeSchema.default('GN'),
    includeNonRunning: z.boolean().optional(),
  })
  .refine((v) => v.from !== v.to, {
    message: 'Origin and destination stations must differ',
    path: ['to'],
  });

export const RakeTypeSchema = z.enum(['LHB', 'ICF', 'VANDE_BHARAT']);

export const CoachLayoutTemplateIdSchema = z.enum([
  'LOCO',
  'EOG',
  'PC',
  'GS',
  'LHB_1A_24',
  'LHB_2A_52',
  'LHB_3A_72',
  'LHB_3E_83',
  'LHB_SL_72',
  'ICF_SL_72',
  'VB_CC_78',
  'VB_EC_52',
  'CHAIR_2S_108',
]);

export const CoachSpecSchema = z.object({
  position: z.number().int().positive(),
  coachCode: z.string().min(1).max(8),
  classCode: ClassCodeSchema.optional(),
  seatCapacity: z.number().int().nonnegative(),
  layoutTemplateId: CoachLayoutTemplateIdSchema,
});

export const TrainCoachLayoutSchema = z.object({
  trainNumber: TrainNumberSchema,
  trainName: z.string(),
  rakeType: RakeTypeSchema,
  coaches: z.array(CoachSpecSchema),
  sourceNotice: z.string(),
});

export const LiveStopTelemetrySchema = z.object({
  stationCode: StationCodeSchema,
  stationName: z.string(),
  dayOffset: z.number().int().nonnegative(),
  distanceKm: z.number().int().nonnegative(),
  platform: z.string(),
  scheduledArrival: z.string(),
  actualOrEtaArrival: z.string(),
  scheduledDeparture: z.string(),
  actualOrEtaDeparture: z.string(),
  delayMinutes: z.number().int(),
  haltMinutes: z.number().int().nonnegative(),
  stopState: z.enum(['DEPARTED', 'AT_STATION', 'UPCOMING']),
});

export const TrainRunningStatusSchema = z.object({
  trainNumber: TrainNumberSchema,
  trainName: z.string(),
  trainType: TrainTypeSchema,
  startDate: IsoDateSchema,
  currentStationCode: StationCodeSchema,
  currentStationName: z.string(),
  nextStationCode: StationCodeSchema.optional(),
  nextStationName: z.string().optional(),
  overallDelayMinutes: z.number().int(),
  runningState: z.enum([
    'ON_TIME',
    'DELAYED',
    'BEFORE_TIME',
    'TERMINATED',
    'YET_TO_START',
  ]),
  statusSummary: z.string(),
  lastUpdatedIso: z.string(),
  stops: z.array(LiveStopTelemetrySchema),
  source: z.enum(['SANDBOX_SIMULATED', 'PARTNER_NTES']),
});

export const TrainScheduleDetailSchema = z.object({
  trainNumber: TrainNumberSchema,
  trainName: z.string(),
  trainType: TrainTypeSchema,
  rakeType: RakeTypeSchema,
  punctualityScore: z.number().int().min(50).max(100),
  hasPantry: z.boolean(),
  runningDays: z.array(DayOfWeekSchema),
  totalDistanceKm: z.number().int().positive(),
  totalDurationMinutes: z.number().int().positive(),
  stops: z.array(RouteStopSchema),
  classes: z.array(ClassCodeSchema),
});

export const StationBoardQuerySchema = z.object({
  stationCode: StationCodeSchema,
  windowHours: z.coerce
    .number()
    .int()
    .refine((n) => n === 2 || n === 4 || n === 8, 'windowHours must be 2, 4, or 8')
    .default(4),
  direction: z.enum(['all', 'arrivals', 'departures']).default('all'),
});

export const StationBoardEntrySchema = z.object({
  trainNumber: TrainNumberSchema,
  trainName: z.string(),
  trainType: TrainTypeSchema,
  originCode: StationCodeSchema,
  originName: z.string(),
  destinationCode: StationCodeSchema,
  destinationName: z.string(),
  scheduledArrival: z.string(),
  scheduledDeparture: z.string(),
  etaArrival: z.string(),
  etaDeparture: z.string(),
  delayMinutes: z.number().int(),
  haltMinutes: z.number().int().nonnegative(),
  platform: z.string(),
  runningDays: z.array(DayOfWeekSchema),
  runsToday: z.boolean(),
  classes: z.array(ClassCodeSchema),
});

export const StationBoardResultSchema = z.object({
  station: StationSchema,
  siblingHubs: z.array(StationSchema),
  windowHours: z.number().int(),
  direction: z.enum(['all', 'arrivals', 'departures']),
  entries: z.array(StationBoardEntrySchema),
  source: z.enum(['SANDBOX_TIMETABLE', 'PARTNER_NTES']),
});

export const TrainLookupItemSchema = z.object({
  trainNumber: TrainNumberSchema,
  trainName: z.string(),
  trainType: TrainTypeSchema,
  originCode: StationCodeSchema,
  originName: z.string(),
  destinationCode: StationCodeSchema,
  destinationName: z.string(),
  runningDays: z.array(DayOfWeekSchema),
});

export type Station = z.infer<typeof StationSchema>;
export type PredictionFactor = z.infer<typeof PredictionFactorSchema>;
export type ConfirmationPrediction = z.infer<typeof ConfirmationPredictionSchema>;
export type FareBreakdown = z.infer<typeof FareBreakdownSchema>;
export type ClassAvailability = z.infer<typeof ClassAvailabilitySchema>;
export type RouteStop = z.infer<typeof RouteStopSchema>;
export type TrainType = z.infer<typeof TrainTypeSchema>;
export type DayOfWeek = z.infer<typeof DayOfWeekSchema>;
export type TrainService = z.infer<typeof TrainServiceSchema>;
export type AlternateRouteLeg = z.infer<typeof AlternateRouteLegSchema>;
export type AlternateRouteSuggestion = z.infer<typeof AlternateRouteSuggestionSchema>;
export type TrainSearchQuery = z.infer<typeof TrainSearchQuerySchema>;
export type RakeType = z.infer<typeof RakeTypeSchema>;
export type CoachLayoutTemplateId = z.infer<typeof CoachLayoutTemplateIdSchema>;
export type CoachSpec = z.infer<typeof CoachSpecSchema>;
export type TrainCoachLayout = z.infer<typeof TrainCoachLayoutSchema>;
export type LiveStopTelemetry = z.infer<typeof LiveStopTelemetrySchema>;
export type TrainRunningStatus = z.infer<typeof TrainRunningStatusSchema>;
export type TrainScheduleDetail = z.infer<typeof TrainScheduleDetailSchema>;
export type StationBoardQuery = z.infer<typeof StationBoardQuerySchema>;
export type StationBoardEntry = z.infer<typeof StationBoardEntrySchema>;
export type StationBoardResult = z.infer<typeof StationBoardResultSchema>;
export type TrainLookupItem = z.infer<typeof TrainLookupItemSchema>;
