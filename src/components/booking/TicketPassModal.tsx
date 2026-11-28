'use client';

import Link from 'next/link';
import { Armchair, ArrowRight, Check, Copy, Printer, Radar, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AlternateRouteLeg, BookingRecord } from '@/lib/schemas';
import { PassengerManifestList } from '@/components/ui/PassengerManifestList';

interface TicketPassModalProps {
  booking: BookingRecord;
  pendingSecondLeg?: AlternateRouteLeg | null;
  onProceedSecondLeg?: (leg: AlternateRouteLeg) => void;
  onClose: () => void;
}

export function TicketPassModal({
  booking,
  pendingSecondLeg,
  onProceedSecondLeg,
  onClose,
}: TicketPassModalProps) {
  const [copied, setCopied] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [onClose]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(booking.pnr);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F172A]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="boarding-pass-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[#334155] bg-[#FAF8F4] shadow-2xl">
        <div className="rail-grid-bg bg-[#0F172A] px-6 py-5 text-[#FAF8F4]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9468]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#34D399]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                {booking.bookingStatus} · SANDBOX E-TICKET
              </span>
              <h2 id="boarding-pass-title" className="mt-2 text-xl font-bold">
                {booking.trainNumber} · {booking.trainName}
              </h2>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Journey Date: <span className="font-mono-code text-[#FAF8F4]">{booking.journeyDate}</span> · Class{' '}
                <span className="font-mono-code text-[#F4A261]">{booking.classCode}</span> · Quota{' '}
                <span className="font-mono-code text-[#FAF8F4]">{booking.quota}</span>
                {booking.boardingStationCode && booking.boardingStationCode !== booking.from && (
                  <span className="ml-2 rounded-md bg-[#0D9468]/25 px-2 py-0.5 font-mono-code text-[#34D399]">
                    Boarding Point: {booking.boardingStationCode}
                  </span>
                )}
              </p>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close e-ticket"
              className="no-print flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white/80 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4A261]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-3 items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
            <div>
              <div className="font-mono-code text-2xl font-bold text-white">{booking.from}</div>
              <div className="truncate text-xs text-[#CBD5E1]">{booking.fromName}</div>
              <div className="font-mono-code mt-1 text-sm font-semibold text-[#F4A261]">
                {booking.departureTime}
              </div>
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="font-mono-code text-[10px] uppercase tracking-widest text-[#94A3B8]">
                PNR Number
              </span>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="font-mono-code text-lg font-bold tracking-wider text-white">
                  {booking.pnr}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy PNR"
                  className="no-print rounded-md p-1 text-[#94A3B8] hover:bg-white/10 hover:text-white"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#34D399]" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono-code text-2xl font-bold text-white">{booking.to}</div>
              <div className="truncate text-xs text-[#CBD5E1]">{booking.toName}</div>
              <div className="font-mono-code mt-1 text-sm font-semibold text-[#F4A261]">
                {booking.arrivalTime}
              </div>
            </div>
          </div>
        </div>

        <div className="relative flex items-center justify-between bg-white px-6 py-2">
          <span className="-ml-9 h-6 w-6 rounded-full bg-[#0F172A]/75" />
          <div className="w-full border-t-2 border-dashed border-[#E5DFD2]" />
          <span className="-mr-9 h-6 w-6 rounded-full bg-[#0F172A]/75" />
        </div>

        <div className="bg-white px-6 pb-6 pt-3">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex-1 space-y-2.5">
              <h3 className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Passenger Manifest ({booking.passengers.length})
              </h3>
              <PassengerManifestList passengers={booking.passengers} />

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FAF8F4] px-4 py-3 text-xs text-[#475569]">
                <span>
                  Server-verified Total Paid:{' '}
                  <strong className="font-mono-code text-sm text-[#0F172A]">
                    ₹{booking.fareBreakdown.totalFareInr.toLocaleString('en-IN')}
                  </strong>
                </span>
                {booking.freeCancellation && (
                  <span className="rounded-full bg-[#0D9468]/10 px-2.5 py-0.5 font-semibold text-[#0D9468]">
                    Free Cancellation Shield Active
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-center rounded-2xl border border-[#E5DFD2] bg-[#FAF8F4] p-3">
              <svg
                width="88"
                height="88"
                viewBox="0 0 21 21"
                role="img"
                aria-label={`Digital ticket verification QR for PNR ${booking.pnr}`}
                className="rounded-lg bg-white p-1"
              >
                <rect x="1" y="1" width="5" height="5" fill="#0F172A" />
                <rect x="2" y="2" width="3" height="3" fill="#FAF8F4" />
                <rect x="3" y="3" width="1" height="1" fill="#0F172A" />
                <rect x="15" y="1" width="5" height="5" fill="#0F172A" />
                <rect x="16" y="2" width="3" height="3" fill="#FAF8F4" />
                <rect x="17" y="3" width="1" height="1" fill="#0F172A" />
                <rect x="1" y="15" width="5" height="5" fill="#0F172A" />
                <rect x="2" y="16" width="3" height="3" fill="#FAF8F4" />
                <rect x="3" y="17" width="1" height="1" fill="#0F172A" />
                {Array.from(booking.pnr).map((digit, i) => {
                  const val = Number(digit);
                  const x = 7 + (i % 7);
                  const y = 7 + Math.floor(i / 2);
                  return (
                    <g key={`${i}-${digit}`}>
                      <rect x={x} y={y} width="1" height="1" fill={val % 2 === 0 ? '#0F172A' : '#D94E28'} />
                      <rect x={14 - (val % 6)} y={8 + (i % 6)} width="1" height="1" fill="#0F172A" />
                    </g>
                  );
                })}
              </svg>
              <span className="font-mono-code mt-1.5 text-[10px] text-[#64748B]">
                DEMO QR · {booking.pnr.slice(-4)}
              </span>
            </div>
          </div>

          {pendingSecondLeg && onProceedSecondLeg && (
            <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0D9468]/35 bg-[#ECFDF5] p-3.5 text-xs">
              <div>
                <div className="font-bold text-[#065F46]">Leg 1 Confirmed! Ready for Connecting Leg 2</div>
                <div className="text-[#047857]">
                  #{pendingSecondLeg.trainNumber} {pendingSecondLeg.trainName} · {pendingSecondLeg.from} → {pendingSecondLeg.to} ({pendingSecondLeg.classCode})
                </div>
              </div>
              <button
                type="button"
                onClick={() => onProceedSecondLeg(pendingSecondLeg)}
                className="interactive-surface inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#0D9468] px-4 font-bold text-white hover:bg-[#087451]"
              >
                <span>Book Leg 2 Now</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="interactive-surface inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#E5DFD2] bg-white px-4 text-xs font-semibold text-[#0F172A] hover:bg-[#FAF8F4]"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Ticket
              </button>
              <Link
                href={`/pnr?pnr=${booking.pnr}`}
                onClick={onClose}
                className="interactive-surface inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#E5DFD2] bg-white px-4 text-xs font-semibold text-[#0F172A] hover:bg-[#FAF8F4]"
              >
                <Radar className="h-3.5 w-3.5 text-[#D94E28]" />
                PNR Radar
              </Link>
              {booking.passengers.find((p) => p.coach && p.berthNumber) && (
                <Link
                  href={`/trains/${booking.trainNumber}?coach=${encodeURIComponent(
                    booking.passengers.find((p) => p.coach && p.berthNumber)!.coach!
                  )}&berth=${booking.passengers.find((p) => p.coach && p.berthNumber)!.berthNumber}`}
                  onClick={onClose}
                  className="interactive-surface inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#E5DFD2] bg-white px-4 text-xs font-semibold text-[#0F172A] hover:bg-[#FAF8F4]"
                >
                  <Armchair className="h-3.5 w-3.5 text-[#0D9468]" />
                  Coach Seat Map
                </Link>
              )}
            </div>
            <Link
              href="/bookings"
              onClick={onClose}
              className="interactive-surface inline-flex min-h-10 items-center rounded-xl bg-[#D94E28] px-5 text-xs font-semibold text-white hover:bg-[#BD3F1D]"
            >
              View in My Trips
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
