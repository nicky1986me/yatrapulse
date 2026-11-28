import { NextRequest } from 'next/server';
import { TrainSearchQuerySchema } from '@/lib/schemas';
import { getTravelProvider } from '@/lib/providers/provider-registry';
import { ValidationError } from '@/lib/http/errors';
import { handleApiError, ok } from '@/lib/http/response';
import { checkRateLimit } from '@/lib/http/rate-limit';
import { formatLocalIsoDate } from '@/lib/date';

export async function GET(req: NextRequest) {
  try {
    checkRateLimit(req, 'trains-search', 90, 60_000);
    const rawInclude = req.nextUrl.searchParams.get('includeNonRunning');
    const parsed = TrainSearchQuerySchema.parse({
      from: req.nextUrl.searchParams.get('from') ?? '',
      to: req.nextUrl.searchParams.get('to') ?? '',
      date: req.nextUrl.searchParams.get('date') ?? '',
      classCode: req.nextUrl.searchParams.get('classCode') || undefined,
      quota: req.nextUrl.searchParams.get('quota') || undefined,
      includeNonRunning: rawInclude === 'true' ? true : undefined,
    });

    if (parsed.date < formatLocalIsoDate()) {
      throw new ValidationError('Journey date cannot be in the past');
    }

    const provider = getTravelProvider();
    const result = await provider.searchTrains(parsed);

    return ok(
      result,
      { totalTrains: result.trains.length },
      { 'Cache-Control': 'no-store' }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
