import { NextRequest } from 'next/server';
import { ExploreQuerySchema } from '@/lib/schemas';
import { getTravelProvider } from '@/lib/providers/provider-registry';
import { handleApiError, ok } from '@/lib/http/response';

export async function GET(req: NextRequest) {
  try {
    const parsed = ExploreQuerySchema.parse({
      city: req.nextUrl.searchParams.get('city') || undefined,
      stationCode: req.nextUrl.searchParams.get('stationCode') || undefined,
      kind: req.nextUrl.searchParams.get('kind') || undefined,
      maxPriceInr: req.nextUrl.searchParams.get('maxPriceInr') || undefined,
      sortBy: req.nextUrl.searchParams.get('sortBy') || undefined,
    });

    const provider = getTravelProvider();
    const result = await provider.exploreTravel(parsed);

    return ok(
      result,
      { flightsCount: result.flights.length, hotelsCount: result.hotels.length },
      { 'Cache-Control': 'private, max-age=60' }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
