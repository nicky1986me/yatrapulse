import { getTravelProvider } from '@/lib/providers/provider-registry';
import { ok } from '@/lib/http/response';

export const dynamic = 'force-dynamic';

export async function GET() {
  const provider = getTravelProvider();
  return ok({
    status: 'healthy',
    capabilities: provider.getCapabilities(),
    timestampIso: new Date().toISOString(),
  });
}
