import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getTravelProvider } from '@/lib/providers/provider-registry';
import { handleApiError, ok } from '@/lib/http/response';

const StationsQuerySchema = z.object({
  q: z.string().trim().max(50).optional().default(''),
  limit: z.coerce.number().int().min(1).max(25).optional().default(10),
});

export async function GET(req: NextRequest) {
  try {
    const parsed = StationsQuerySchema.parse({
      q: req.nextUrl.searchParams.get('q') ?? undefined,
      limit: req.nextUrl.searchParams.get('limit') ?? undefined,
    });

    const provider = getTravelProvider();
    const stations = await provider.searchStations(parsed.q, parsed.limit);

    return ok(
      { stations },
      { count: stations.length },
      { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
