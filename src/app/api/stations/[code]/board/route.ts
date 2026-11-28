import { NextRequest } from 'next/server';
import { StationBoardQuerySchema } from '@/lib/schemas';
import { getTravelProvider } from '@/lib/providers/provider-registry';
import { handleApiError, ok } from '@/lib/http/response';
import { checkRateLimit } from '@/lib/http/rate-limit';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    checkRateLimit(req, 'station-board', 60, 60_000);
    const { code } = await context.params;
    const parsed = StationBoardQuerySchema.parse({
      stationCode: code,
      windowHours: req.nextUrl.searchParams.get('windowHours') ?? undefined,
      direction: req.nextUrl.searchParams.get('direction') ?? undefined,
    });

    const provider = getTravelProvider();
    const board = await provider.getStationBoard(parsed);
    return ok(board, { count: board.entries.length }, { 'Cache-Control': 'no-store' });
  } catch (error) {
    return handleApiError(error);
  }
}
