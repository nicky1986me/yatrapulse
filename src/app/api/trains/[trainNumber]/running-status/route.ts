import { NextRequest } from 'next/server';
import { IsoDateSchema, TrainNumberSchema } from '@/lib/schemas';
import { getTravelProvider } from '@/lib/providers/provider-registry';
import { ValidationError } from '@/lib/http/errors';
import { handleApiError, ok } from '@/lib/http/response';
import { checkRateLimit } from '@/lib/http/rate-limit';
import { formatLocalIsoDate } from '@/lib/date';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ trainNumber: string }> }
) {
  try {
    checkRateLimit(req, 'running-status', 60, 60_000);
    const { trainNumber: rawTrain } = await context.params;
    const trainParsed = TrainNumberSchema.safeParse(rawTrain);
    if (!trainParsed.success) {
      throw new ValidationError('Train number must be 5 digits');
    }

    const rawDate = req.nextUrl.searchParams.get('startDate') || formatLocalIsoDate();
    const dateParsed = IsoDateSchema.safeParse(rawDate);
    if (!dateParsed.success) {
      throw new ValidationError('startDate must be a valid YYYY-MM-DD date');
    }

    const provider = getTravelProvider();
    const status = await provider.getRunningStatus(trainParsed.data, dateParsed.data);
    return ok(status, {}, { 'Cache-Control': 'no-store' });
  } catch (error) {
    return handleApiError(error);
  }
}
