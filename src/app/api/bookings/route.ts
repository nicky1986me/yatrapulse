import { NextRequest } from 'next/server';
import { z } from 'zod';
import { BookingRecord, CreateBookingRequestSchema } from '@/lib/schemas';
import { getTravelProvider } from '@/lib/providers/provider-registry';
import { BadRequestError, ValidationError } from '@/lib/http/errors';
import { created, handleApiError, ok } from '@/lib/http/response';
import { attachSessionCookie, resolveSession } from '@/lib/http/session';
import { checkRateLimit } from '@/lib/http/rate-limit';
import { formatLocalIsoDate } from '@/lib/date';

const ListBookingsQuerySchema = z.object({
  status: z.enum(['CONFIRMED', 'RAC', 'WAITLISTED', 'CANCELLED']).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

const IdempotencyKeySchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_-]{1,64}$/, 'Invalid Idempotency-Key header format');

function sanitizeBooking(booking: BookingRecord): Omit<BookingRecord, 'sessionId'> {
  const { sessionId: _omitSession, ...publicBooking } = booking;
  return publicBooking;
}

export async function GET(req: NextRequest) {
  try {
    checkRateLimit(req, 'bookings-read', 90, 60_000);
    const { sessionId, isNew } = resolveSession(req);
    const parsed = ListBookingsQuerySchema.parse({
      status: req.nextUrl.searchParams.get('status') || undefined,
      limit: req.nextUrl.searchParams.get('limit') ?? undefined,
      offset: req.nextUrl.searchParams.get('offset') ?? undefined,
    });

    const provider = getTravelProvider();
    const bookings = (await provider.listBookings(sessionId, parsed)).map(sanitizeBooking);

    const res = ok(
      { bookings },
      { total: bookings.length, limit: parsed.limit, offset: parsed.offset },
      { 'Cache-Control': 'no-store' }
    );
    if (isNew) attachSessionCookie(res, sessionId);
    return res;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    checkRateLimit(req, 'bookings-write', 30, 60_000);
    const { sessionId, isNew } = resolveSession(req);

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new BadRequestError('INVALID_JSON', 'Request body must be valid JSON');
    }

    const request = CreateBookingRequestSchema.parse(rawBody);
    const todayIso = formatLocalIsoDate();
    if (request.journeyDate < todayIso) {
      throw new ValidationError('Journey date cannot be in the past');
    }

    const rawIdem = req.headers.get('idempotency-key');
    const idempotencyKey = rawIdem ? IdempotencyKeySchema.parse(rawIdem) : undefined;

    const provider = getTravelProvider();
    const booking = await provider.createBooking({
      request,
      sessionId,
      idempotencyKey,
    });

    const res = created(
      sanitizeBooking(booking),
      { pnr: booking.pnr },
      {
        Location: `/api/pnr/${booking.pnr}`,
        'Cache-Control': 'no-store',
      }
    );
    if (isNew) attachSessionCookie(res, sessionId);
    return res;
  } catch (error) {
    return handleApiError(error);
  }
}
