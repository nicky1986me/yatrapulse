import { z } from 'zod';
import { StationCodeSchema } from './common';

export const FlightOptionSchema = z.object({
  id: z.string(),
  airlineCode: z.string(),
  airlineName: z.string(),
  flightNumber: z.string(),
  originCity: z.string(),
  originAirport: z.string().length(3),
  destinationCity: z.string(),
  destinationAirport: z.string().length(3),
  departureTime: z.string(),
  arrivalTime: z.string(),
  durationMinutes: z.number().int().positive(),
  stops: z.number().int().min(0).max(2),
  cabinClass: z.enum(['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS']),
  fareInr: z.number().int().positive(),
  seatsLeft: z.number().int().nonnegative(),
  refundable: z.boolean(),
  nearRailHubCode: StationCodeSchema,
});

export const HotelOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  neighborhood: z.string(),
  nearestStationCode: StationCodeSchema,
  distanceToStationKm: z.number().nonnegative(),
  starRating: z.number().min(1).max(5),
  guestRating: z.number().min(1).max(5),
  reviewCount: z.number().int().nonnegative(),
  pricePerNightInr: z.number().int().positive(),
  taxesInr: z.number().int().nonnegative(),
  amenities: z.array(z.string()),
  freeCancellation: z.boolean(),
  checkInWindow: z.string(),
  tagline: z.string(),
});

export const ExploreQuerySchema = z.object({
  city: z.string().trim().max(40).optional(),
  stationCode: StationCodeSchema.optional(),
  kind: z.enum(['all', 'flights', 'hotels']).default('all'),
  maxPriceInr: z.coerce.number().int().positive().optional(),
  sortBy: z.enum(['price', 'rating', 'distance']).default('price'),
});

export type FlightOption = z.infer<typeof FlightOptionSchema>;
export type HotelOption = z.infer<typeof HotelOptionSchema>;
export type ExploreQuery = z.infer<typeof ExploreQuerySchema>;
