import { NextRequest } from 'next/server';
import { z } from 'zod';
import { ClassCodeSchema, QuotaCodeSchema, StationCodeSchema, TrainNumberSchema } from '@/lib/schemas';
import { getTravelProvider } from '@/lib/providers/provider-registry';
import { BadRequestError } from '@/lib/http/errors';
import { handleApiError, ok } from '@/lib/http/response';

const FareQuoteBodySchema = z
  .object({
    trainNumber: TrainNumberSchema,
    from: StationCodeSchema.optional(),
    to: StationCodeSchema.optional(),
    classCode: ClassCodeSchema,
    quota: QuotaCodeSchema.default('GN'),
    passengerCount: z.number().int().min(1).max(6).default(1),
    freeCancellation: z.boolean().default(false),
  })
  .strict();

export async function POST(req: NextRequest) {
  try {
    let raw: unknown;
    try {
      raw = await req.json();
    } catch {
      throw new BadRequestError('INVALID_JSON', 'Request body must be valid JSON');
    }
    const parsed = FareQuoteBodySchema.parse(raw);
    const provider = getTravelProvider();
    const breakdown = await provider.quoteFare(parsed);
    return ok(breakdown, {}, { 'Cache-Control': 'no-store' });
  } catch (error) {
    return handleApiError(error);
  }
}
