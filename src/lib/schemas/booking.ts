import { z } from 'zod';
import {
  BerthPreferenceSchema,
  ClassCodeSchema,
  IsoDateSchema,
  PnrNumberSchema,
  QuotaCodeSchema,
  StationCodeSchema,
  TrainNumberSchema,
} from './common';
import { ConfirmationPredictionSchema, FareBreakdownSchema } from './rail';

export const PassengerSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(2).max(60),
  age: z.number().int().min(1).max(125),
  gender: z.enum(['M', 'F', 'T']),
  berthPreference: BerthPreferenceSchema,
  bookingStatus: z.string(),
  currentStatus: z.string(),
  coach: z.string().optional(),
  berthNumber: z.number().int().positive().optional(),
  berthType: BerthPreferenceSchema.optional(),
});

export const PnrRecordSchema = z.object({
  pnr: PnrNumberSchema,
  trainNumber: TrainNumberSchema,
  trainName: z.string(),
  journeyDate: IsoDateSchema,
  fromStationCode: StationCodeSchema,
  fromStationName: z.string(),
  toStationCode: StationCodeSchema,
  toStationName: z.string(),
  boardingStationCode: StationCodeSchema,
  departureTime: z.string(),
  arrivalTime: z.string(),
  classCode: ClassCodeSchema,
  quota: QuotaCodeSchema,
  chartStatus: z.enum(['CHART_NOT_PREPARED', 'CHART_PREPARED']),
  overallStatus: z.enum([
    'CONFIRMED',
    'RAC',
    'WAITLISTED',
    'PARTIALLY_CANCELLED',
    'CANCELLED',
  ]),
  passengers: z.array(PassengerSchema).min(1).max(6),
  prediction: ConfirmationPredictionSchema.optional(),
  bookedAtIso: z.string(),
  lastSyncedIso: z.string(),
  source: z.enum(['SANDBOX_SEED', 'SANDBOX_USER', 'PARTNER_API']),
});

export const PassengerInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Passenger name must be at least 2 characters')
      .max(60, 'Passenger name cannot exceed 60 characters')
      .regex(/^[a-zA-Z .'-]+$/, 'Passenger name contains invalid characters'),
    age: z.number().int().min(1).max(125),
    gender: z.enum(['M', 'F', 'T']),
    berthPreference: BerthPreferenceSchema.default('NONE'),
  })
  .strict();

export const CreateBookingRequestSchema = z
  .object({
    trainNumber: TrainNumberSchema,
    from: StationCodeSchema,
    to: StationCodeSchema,
    boardingStationCode: StationCodeSchema.optional(),
    journeyDate: IsoDateSchema,
    classCode: ClassCodeSchema,
    quota: QuotaCodeSchema.default('GN'),
    passengers: z.array(PassengerInputSchema).min(1).max(6),
    contactEmail: z.string().trim().max(254).email('Valid contact email is required'),
    contactPhone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'Contact phone must be a valid 10-digit Indian mobile number'),
    irctcUserId: z
      .string()
      .trim()
      .min(3, 'Partner/IRCTC user ID must be at least 3 characters')
      .max(35)
      .regex(/^[a-zA-Z0-9_.-]+$/, 'User ID may contain letters, numbers, _, ., -')
      .optional(),
    freeCancellation: z.boolean().default(false),
    quotedTotalFareInr: z.number().int().positive().optional(),
  })
  .strict()
  .refine((v) => v.from !== v.to, {
    message: 'Origin and destination stations must differ',
    path: ['to'],
  })
  .refine(
    (v) => !((v.quota === 'TQ' || v.quota === 'PT') && v.passengers.length > 4),
    {
      message: 'Maximum 4 passengers are permitted per booking in Tatkal/Premium Tatkal quota',
      path: ['passengers'],
    }
  )
  .refine(
    (v) =>
      v.quota !== 'LD' ||
      v.passengers.every((p) => p.gender === 'F' || p.age <= 12),
    {
      message: 'Ladies quota (LD) is valid only for female travellers or children aged 12 and under',
      path: ['passengers'],
    }
  )
  .refine(
    (v) =>
      v.quota !== 'SS' ||
      (v.passengers.length <= 2 &&
        v.passengers.every(
          (p) => (p.gender === 'M' && p.age >= 60) || (p.gender === 'F' && p.age >= 45)
        )),
    {
      message:
        'Senior Citizen Lower Berth quota (SS) supports up to 2 travellers aged 60+ (male) or 45+ (female)',
      path: ['passengers'],
    }
  );

export const BookingRecordSchema = z.object({
  bookingId: z.string(),
  pnr: PnrNumberSchema,
  sessionId: z.string().optional(),
  idempotencyKey: z.string().optional(),
  contactEmail: z.string(),
  contactPhone: z.string(),
  irctcUserId: z.string().optional(),
  freeCancellation: z.boolean(),
  trainNumber: TrainNumberSchema,
  trainName: z.string(),
  journeyDate: IsoDateSchema,
  from: StationCodeSchema,
  fromName: z.string(),
  boardingStationCode: StationCodeSchema.optional(),
  to: StationCodeSchema,
  toName: z.string(),
  departureTime: z.string(),
  arrivalTime: z.string(),
  classCode: ClassCodeSchema,
  quota: QuotaCodeSchema,
  passengers: z.array(PassengerSchema),
  fareBreakdown: FareBreakdownSchema,
  bookingStatus: z.enum(['CONFIRMED', 'RAC', 'WAITLISTED', 'CANCELLED']),
  paymentStatus: z.enum(['SANDBOX_PAID', 'REFUND_INITIATED', 'REFUNDED']),
  refundAmountInr: z.number().int().nonnegative().optional(),
  cancellationFeeInr: z.number().int().nonnegative().optional(),
  createdAtIso: z.string(),
  cancelledAtIso: z.string().optional(),
});

export type Passenger = z.infer<typeof PassengerSchema>;
export type PnrRecord = z.infer<typeof PnrRecordSchema>;
export type PassengerInput = z.infer<typeof PassengerInputSchema>;
export type CreateBookingRequest = z.infer<typeof CreateBookingRequestSchema>;
export type BookingRecord = z.infer<typeof BookingRecordSchema>;
