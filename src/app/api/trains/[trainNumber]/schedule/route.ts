import { NextRequest } from 'next/server';
import { TrainNumberSchema } from '@/lib/schemas';
import { getTravelProvider } from '@/lib/providers/provider-registry';
import { ValidationError } from '@/lib/http/errors';
import { handleApiError, ok } from '@/lib/http/response';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ trainNumber: string }> }
) {
  try {
    const { trainNumber: rawTrain } = await context.params;
    const parsed = TrainNumberSchema.safeParse(rawTrain);
    if (!parsed.success) {
      throw new ValidationError('Train number must be 5 digits');
    }

    const provider = getTravelProvider();
    const schedule = await provider.getTrainSchedule(parsed.data);
    return ok(
      schedule,
      {},
      { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=86400' }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
