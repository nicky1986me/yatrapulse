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
  })
  .refine((v) => v.from !== v.to, {
    message: 'Origin and destination stations must differ',
    path: ['to'],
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
