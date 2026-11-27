import { NextRequest } from 'next/server';
import { PnrNumberSchema } from '@/lib/schemas';
import { getTravelProvider } from '@/lib/providers/provider-registry';
import { ValidationError } from '@/lib/http/errors';
import { handleApiError, ok } from '@/lib/http/response';
import { resolveSession } from '@/lib/http/session';
import { checkRateLimit } from '@/lib/http/rate-limit';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ pnr: string }> }
) {
  try {
    checkRateLimit(req, 'pnr-simulate-chart', 30, 60_000);
    const { pnr: rawPnr } = await context.params;
    const parsed = PnrNumberSchema.safeParse(rawPnr);
    if (!parsed.success) {
      throw new ValidationError('PNR must be a valid 10-digit number');
    }

    const { sessionId } = resolveSession(req);
    const provider = getTravelProvider();
    const updated = await provider.simulateChartPreparation(parsed.data, sessionId);

    return ok(updated, { simulated: true }, { 'Cache-Control': 'no-store' });
  } catch (error) {
    return handleApiError(error);
  }
}
