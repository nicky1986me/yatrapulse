'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Briefcase, Radar, Ticket, XCircle } from 'lucide-react';
import type { BookingRecord } from '@/lib/schemas';
import { TicketPassModal } from '@/components/booking/TicketPassModal';

export default function BookingsPage() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingPnr, setCancellingPnr] = useState<string | null>(null);
  const [activeTicket, setActiveTicket] = useState<BookingRecord | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/bookings');
      const json = await res.json();
      if (!res.ok) {
        setErrorMessage(json?.error?.message || 'Unable to load trips.');
        return;
      }
      setBookings(json?.data?.bookings || []);
    } catch {
      setErrorMessage('Network error while loading your trips.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleCancel = async (pnr: string) => {
    if (cancellingPnr) return;
    setCancellingPnr(pnr);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/bookings/${pnr}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) {
        setErrorMessage(json?.error?.message || 'Unable to cancel booking.');
        return;
      }
      setStatusMessage(
        `PNR ${pnr} cancelled. Refund ₹${json.data.refundAmountInr.toLocaleString('en-IN')} credited.`
      );
      await fetchBookings();
    } catch {
      setErrorMessage('Network error while cancelling ticket.');
    } finally {
      setCancellingPnr(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E5DFD2] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0F172A] text-[#F4A261]">
            <Briefcase className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">My Sandbox Trips</h1>
            <p className="text-xs text-[#526071]">
              Session-isolated bookings issued in this browser session.
            </p>
          </div>
        </div>
        <Link
          href="/"
          className="interactive-surface inline-flex min-h-10 items-center rounded-xl bg-[#D94E28] px-4 text-xs font-bold text-white hover:bg-[#BD3F1D]"
        >
          Book New Journey
        </Link>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && (
        <div className="rounded-2xl border border-[#0D9468]/30 bg-[#ECFDF5] p-4 text-sm font-semibold text-[#065F46] tabular-nums">
          {statusMessage}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Loading your trips...</div>
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border border-[#E5DFD2] bg-white p-10 text-center">
          <Ticket className="mx-auto h-10 w-10 text-[#94A3B8]" />
          <h2 className="mt-3 text-base font-bold text-[#0F172A]">No trips booked yet in this session</h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Search any train on the Trains tab and click Book to issue an instant 10-digit sandbox PNR.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-[#0F172A] px-5 text-xs font-bold text-white"
          >
            Search Trains
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <article
              key={b.bookingId}
              className="rounded-3xl border border-[#E5DFD2] bg-white p-5 shadow-2xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-code rounded-lg bg-[#0F172A] px-2.5 py-1 text-xs font-bold text-[#F4A261]">
                      PNR {b.pnr}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        b.bookingStatus === 'CONFIRMED'
                          ? 'bg-[#0D9468]/10 text-[#0D9468]'
                          : b.bookingStatus === 'CANCELLED'
                            ? 'bg-[#DC2626]/10 text-[#DC2626]'
                            : 'bg-[#D97706]/10 text-[#B45309]'
                      }`}
                    >
                      {b.bookingStatus}
                    </span>
                  </div>
                  <h2 className="mt-2 text-base font-bold text-[#0F172A]">
                    {b.trainNumber} · {b.trainName}
                  </h2>
                  <p className="text-xs text-[#526071]">
                    {b.from} ({b.departureTime}) → {b.to} ({b.arrivalTime}) ·{' '}
                    <span className="font-mono-code">{b.journeyDate}</span> · Class {b.classCode} ·{' '}
                    <span className="tabular-nums">{b.passengers.length}</span> pax
                  </p>
                </div>

                <div className="text-right">
                  <div className="font-mono-code text-lg font-bold text-[#0F172A]">
                    ₹{b.fareBreakdown.totalFareInr.toLocaleString('en-IN')}
                  </div>
                  {b.refundAmountInr !== undefined && (
                    <div className="tabular-nums text-xs font-semibold text-[#0D9468]">
                      Refunded: ₹{b.refundAmountInr.toLocaleString('en-IN')}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#F2EDE3] pt-3">
                <Link
                  href={`/pnr?pnr=${b.pnr}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-3.5 text-xs font-semibold text-[#0F172A]"
                >
                  <Radar className="h-3.5 w-3.5 text-[#D94E28]" />
                  PNR Radar
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTicket(b)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-xs font-bold text-white"
                >
                  <Ticket className="h-3.5 w-3.5" />
                  Digital Ticket
                </button>
                {b.bookingStatus !== 'CANCELLED' && (
                  <button
                    type="button"
                    disabled={cancellingPnr === b.pnr}
                    onClick={() => handleCancel(b.pnr)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-3.5 text-xs font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    {cancellingPnr === b.pnr ? 'Cancelling...' : 'Cancel'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {activeTicket && (
        <TicketPassModal booking={activeTicket} onClose={() => setActiveTicket(null)} />
      )}
    </div>
  );
}
