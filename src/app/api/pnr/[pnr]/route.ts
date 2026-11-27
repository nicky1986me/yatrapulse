import { NextRequest } from 'next/server';
import { PnrNumberSchema, type PnrRecord } from '@/lib/schemas';
import { getTravelProvider } from '@/lib/providers/provider-registry';
import { SandboxRailProvider } from '@/lib/providers/sandbox/SandboxRailProvider';
import { NotFoundError, ValidationError } from '@/lib/http/errors';
import { handleApiError, ok } from '@/lib/http/response';
import { resolveSession } from '@/lib/http/session';
import { checkRateLimit } from '@/lib/http/rate-limit';

function redactPassengerPii(record: PnrRecord): PnrRecord {
  return {
    ...record,
    passengers: record.passengers.map((pax, idx) => ({
      ...pax,
      name: `Passenger ${idx + 1}`,
    })),
  };
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ pnr: string }> }
) {
  try {
    checkRateLimit(req, 'pnr-lookup', 60, 60_000);
    const { pnr: rawPnr } = await context.params;
    const parsed = PnrNumberSchema.safeParse(rawPnr);
    if (!parsed.success) {
      throw new ValidationError('PNR must be a valid 10-digit number');
    }

    const provider = getTravelProvider();
    const record = await provider.lookupPnr(parsed.data);
    if (!record) {
      throw new NotFoundError(
        'PNR_NOT_FOUND',
        `No sandbox or partner PNR record found for ${parsed.data}`
      );
    }

    const { sessionId, isNew } = resolveSession(req);
    const isOwner =
      record.source === 'SANDBOX_SEED' ||
      (!isNew &&
        provider instanceof SandboxRailProvider &&
        provider.isBookingOwnedBy(record.pnr, sessionId));

    const payload = isOwner ? record : redactPassengerPii(record);
    return ok(payload, { piiRedacted: !isOwner }, { 'Cache-Control': 'no-store' });
  } catch (error) {
    return handleApiError(error);
  }
}
