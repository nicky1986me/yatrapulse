import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getTravelProvider } from '@/lib/providers/provider-registry';
import { handleApiError, ok } from '@/lib/http/response';

const LookupQuerySchema = z.object({
  q: z.string().trim().max(60).optional().default(''),
  limit: z.coerce.number().int().min(1).max(25).optional().default(12),
});

export async function GET(req: NextRequest) {
  try {
    const parsed = LookupQuerySchema.parse({
      q: req.nextUrl.searchParams.get('q') ?? undefined,
      limit: req.nextUrl.searchParams.get('limit') ?? undefined,
    });

    const provider = getTravelProvider();
    const trains = await provider.lookupTrains(parsed.q, parsed.limit);

    return ok(
      { trains },
      { count: trains.length },
      { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
