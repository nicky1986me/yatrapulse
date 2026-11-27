import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as getStations } from '@/app/api/stations/route';
import { GET as searchTrains } from '@/app/api/trains/search/route';
import { GET as lookupPnr } from '@/app/api/pnr/[pnr]/route';
import { GET as listBookings, POST as createBooking } from '@/app/api/bookings/route';
import { DELETE as cancelBooking } from '@/app/api/bookings/[pnr]/route';
import { POST as simulateChart } from '@/app/api/pnr/[pnr]/simulate-chart/route';
import { GET as exploreTravel } from '@/app/api/explore/route';

describe('API Route Handlers integration', () => {
  it('GET /api/stations searches hubs and rejects invalid limit', async () => {
    const okRes = await getStations(new NextRequest('http://localhost/api/stations?q=ndls'));
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.data.stations[0].code).toBe('NDLS');

    const badRes = await getStations(new NextRequest('http://localhost/api/stations?limit=999'));
    expect(badRes.status).toBe(422);
  });

  it('GET /api/trains/search returns trains and validates inputs', async () => {
    const res = await searchTrains(
      new NextRequest('http://localhost/api/trains/search?from=NDLS&to=MMCT&date=2026-12-05')
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.trains.length).toBeGreaterThan(0);

    const sameStation = await searchTrains(
      new NextRequest('http://localhost/api/trains/search?from=NDLS&to=NDLS&date=2026-12-05')
    );
    expect(sameStation.status).toBe(422);
  });

  it('GET /api/pnr/[pnr] returns seeded PNR, 404 for unknown, 422 for bad format', async () => {
    const seeded = await lookupPnr(new NextRequest('http://localhost/api/pnr/4521890341'), {
      params: Promise.resolve({ pnr: '4521890341' }),
    });
    expect(seeded.status).toBe(200);

    const missing = await lookupPnr(new NextRequest('http://localhost/api/pnr/9999999999'), {
      params: Promise.resolve({ pnr: '9999999999' }),
    });
    expect(missing.status).toBe(404);

    const invalid = await lookupPnr(new NextRequest('http://localhost/api/pnr/BADPNR'), {
      params: Promise.resolve({ pnr: 'BADPNR' }),
    });
    expect(invalid.status).toBe(422);
  });

  it('POST /api/bookings enforces server fare, sets session cookie, and supports DELETE cancel', async () => {
    const tampered = await createBooking(
      new NextRequest('http://localhost/api/bookings', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          trainNumber: '12952',
          from: 'NDLS',
          to: 'MMCT',
          journeyDate: '2026-12-06',
          classCode: '3A',
          quota: 'GN',
          passengers: [{ name: 'Neha Singh', age: 26, gender: 'F', berthPreference: 'LB' }],
          contactEmail: 'neha@example.com',
          contactPhone: '9876543210',
          totalFareInr: 1,
        }),
      })
    );
    expect(tampered.status).toBe(422);

    const createdRes = await createBooking(
      new NextRequest('http://localhost/api/bookings', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'idempotency-key': 'test-idem-101',
        },
        body: JSON.stringify({
          trainNumber: '12952',
          from: 'NDLS',
          to: 'MMCT',
          journeyDate: '2026-12-06',
          classCode: '3A',
          quota: 'GN',
          passengers: [{ name: 'Neha Singh', age: 26, gender: 'F', berthPreference: 'LB' }],
          contactEmail: 'neha@example.com',
          contactPhone: '9876543210',
          freeCancellation: false,
        }),
      })
    );
    expect(createdRes.status).toBe(201);
    const createdBody = await createdRes.json();
    const pnr = createdBody.data.pnr as string;
    expect(pnr).toMatch(/^\d{10}$/);
    expect(createdBody.data.sessionId).toBeUndefined();
    const setCookie = createdRes.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('yatrapulse_sid=');
    const cookieHeader = setCookie.split(';')[0] ?? '';

    // Cross-session PNR lookup redacts passenger PII while keeping status visible
    const anonPnrRes = await lookupPnr(new NextRequest(`http://localhost/api/pnr/${pnr}`), {
      params: Promise.resolve({ pnr }),
    });
    expect(anonPnrRes.status).toBe(200);
    const anonPnrBody = await anonPnrRes.json();
    expect(anonPnrBody.data.passengers[0].name).toBe('Passenger 1');

    // Past journey date rejected on POST /api/bookings
    const pastBooking = await createBooking(
      new NextRequest('http://localhost/api/bookings', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          trainNumber: '12952',
          from: 'NDLS',
          to: 'MMCT',
          journeyDate: '2020-01-01',
          classCode: '3A',
          quota: 'GN',
          passengers: [{ name: 'Neha Singh', age: 26, gender: 'F', berthPreference: 'LB' }],
          contactEmail: 'neha@example.com',
          contactPhone: '9876543210',
        }),
      })
    );
    expect(pastBooking.status).toBe(422);

    // Mismatched Idempotency-Key payload returns 409 Conflict
    const conflictIdem = await createBooking(
      new NextRequest('http://localhost/api/bookings', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'idempotency-key': 'test-idem-101',
          cookie: cookieHeader,
        },
        body: JSON.stringify({
          trainNumber: '12952',
          from: 'NDLS',
          to: 'MMCT',
          journeyDate: '2026-12-06',
          classCode: '2A',
          quota: 'GN',
          passengers: [{ name: 'Neha Singh', age: 26, gender: 'F', berthPreference: 'LB' }],
          contactEmail: 'neha@example.com',
          contactPhone: '9876543210',
        }),
      })
    );
    expect(conflictIdem.status).toBe(409);

    const listRes = await listBookings(
      new NextRequest('http://localhost/api/bookings', {
        headers: { cookie: cookieHeader },
      })
    );
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.data.bookings.some((b: { pnr: string }) => b.pnr === pnr)).toBe(true);

    // Other session cannot cancel
    const forbiddenCancel = await cancelBooking(
      new NextRequest(`http://localhost/api/bookings/${pnr}`, { method: 'DELETE' }),
      { params: Promise.resolve({ pnr }) }
    );
    expect(forbiddenCancel.status).toBe(403);

    // Owning session can cancel
    const okCancel = await cancelBooking(
      new NextRequest(`http://localhost/api/bookings/${pnr}`, {
        method: 'DELETE',
        headers: { cookie: cookieHeader },
      }),
      { params: Promise.resolve({ pnr }) }
    );
    expect(okCancel.status).toBe(200);
    const cancelBody = await okCancel.json();
    expect(cancelBody.data.bookingStatus).toBe('CANCELLED');
  });

  it('GET /api/explore filters flights and station-adjacent hotels', async () => {
    const res = await exploreTravel(
      new NextRequest('http://localhost/api/explore?kind=all&sortBy=price')
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.flights.length).toBeGreaterThan(0);
    expect(body.data.hotels.length).toBeGreaterThan(0);
  });

  it('POST /api/pnr/[pnr]/simulate-chart prepares chart and rejects double simulation', async () => {
    const first = await simulateChart(
      new NextRequest('http://localhost/api/pnr/8210457923/simulate-chart', { method: 'POST' }),
      { params: Promise.resolve({ pnr: '8210457923' }) }
    );
    expect(first.status).toBe(200);
    const body = await first.json();
    expect(body.data.chartStatus).toBe('CHART_PREPARED');
    expect(body.data.overallStatus).toBe('CONFIRMED');

    const second = await simulateChart(
      new NextRequest('http://localhost/api/pnr/8210457923/simulate-chart', { method: 'POST' }),
      { params: Promise.resolve({ pnr: '8210457923' }) }
    );
    expect(second.status).toBe(409);
  });
});
