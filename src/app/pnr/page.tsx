'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, ExternalLink, Radar, Search, Sparkles, XCircle } from 'lucide-react';
import type { PnrRecord } from '@/lib/schemas';
import { ProbabilityRing } from '@/components/ui/ProbabilityRing';
import { PassengerManifestList } from '@/components/ui/PassengerManifestList';

const SAMPLE_PNRS = [
  { pnr: '4521890341', hint: 'Confirmed · 12952 Rajdhani' },
  { pnr: '6849201157', hint: 'GNWL/11 · Prediction Demo' },
  { pnr: '8210457923', hint: 'RAC/5 · Vande Bharat' },
];

function overallStatusBadge(status: PnrRecord['overallStatus']): string {
  if (status === 'CONFIRMED') return 'bg-[#0D9468]/25 text-[#34D399]';
  if (status === 'RAC') return 'bg-[#D97706]/25 text-[#FCD34D]';
  if (status === 'CANCELLED') return 'bg-[#DC2626]/25 text-[#FCA5A5]';
  return 'bg-[#F59E0B]/20 text-[#FDE68A]';
}

function PnrRadarInner() {
  const searchParams = useSearchParams();
  const initialPnr = searchParams.get('pnr') || '6849201157';

  const [pnrInput, setPnrInput] = useState(initialPnr);
  const [record, setRecord] = useState<PnrRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [simulatingChart, setSimulatingChart] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cancelBanner, setCancelBanner] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const lookupPnr = useCallback(
    async (target: string, options?: { preserveBanner?: boolean }) => {
      const clean = target.trim();
      if (!clean) return;
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      setLoading(true);
      setErrorMsg(null);
      if (!options?.preserveBanner) {
        setCancelBanner(null);
      }

      try {
        const res = await fetch(`/api/pnr/${encodeURIComponent(clean)}`, {
          signal: controller.signal,
        });
        const json = await res.json();
        if (controller.signal.aborted) return;

        if (!res.ok) {
          setRecord(null);
          setErrorMsg(json?.error?.message || 'Unable to locate PNR.');
        } else {
          setRecord(json.data as PnrRecord);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setErrorMsg('Network error while contacting PNR Radar.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    setPnrInput(initialPnr);
    lookupPnr(initialPnr);
    return () => controllerRef.current?.abort();
  }, [initialPnr, lookupPnr]);

  const handleSimulateChart = async () => {
    if (!record || simulatingChart) return;
    setSimulatingChart(true);
    setErrorMsg(null);
    setCancelBanner(null);
    try {
      const res = await fetch(`/api/pnr/${record.pnr}/simulate-chart`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error?.message || 'Unable to simulate chart preparation.');
        return;
      }
      const next = json.data as PnrRecord;
      setRecord(next);
      setCancelBanner(
        next.overallStatus === 'CONFIRMED'
          ? `Chart Prepared! Eligible passengers upgraded to ${next.passengers[0]?.currentStatus}.`
          : 'Chart Prepared! Status updated.'
      );
    } catch {
      setErrorMsg('Failed to simulate chart preparation.');
    } finally {
      setSimulatingChart(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!record || cancelling) return;
    setCancelling(true);
    setCancelBanner(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/bookings/${record.pnr}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error?.message || 'Cannot cancel this PNR.');
        return;
      }
      setCancelBanner(
        `Cancelled! Refund ₹${json.data.refundAmountInr.toLocaleString('en-IN')} processed (Fee ₹${json.data.cancellationFeeInr}).`
      );
      await lookupPnr(record.pnr, { preserveBanner: true });
    } catch {
      setErrorMsg('Failed to cancel booking.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-3xl border border-[#E5DFD2] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0F172A] text-[#F4A261]">
            <Radar className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">
              Live PNR Telemetry &amp; Confirmation Radar
            </h1>
            <p className="text-xs text-[#526071]">
              Inspect 10-digit passenger statuses, coach/berth allocations, and waitlist probabilities.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupPnr(pnrInput);
          }}
          className="mt-5 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            maxLength={10}
            value={pnrInput}
            onChange={(e) => setPnrInput(e.target.value.replace(/\D/g, ''))}
            placeholder="Enter 10-digit PNR number"
            aria-label="10-digit PNR number"
            className="font-mono-code flex-1 rounded-2xl border border-[#E5DFD2] bg-[#FAF8F4] px-4 py-3 text-base font-bold tracking-wider text-[#0F172A] focus:border-[#D94E28] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="interactive-surface inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#D94E28] px-6 text-sm font-bold text-white hover:bg-[#BD3F1D]"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? 'Checking...' : 'Check PNR'}</span>
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#64748B]">Quick samples:</span>
          {SAMPLE_PNRS.map((item) => (
            <button
              key={item.pnr}
              type="button"
              onClick={() => {
                setPnrInput(item.pnr);
                lookupPnr(item.pnr);
              }}
              className="min-h-8 rounded-full border border-[#E5DFD2] bg-[#FAF8F4] px-3 py-1 text-xs font-semibold text-[#0F172A] hover:border-[#D94E28]"
            >
              <span className="font-mono-code text-[#D94E28]">{item.pnr}</span> · {item.hint}
            </button>
          ))}
        </div>

        <div className="mt-5 rounded-2xl border-2 border-[#0D9468]/30 bg-[#ECFDF5] p-4 text-[#065F46]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-bold text-[#065F46] flex items-center gap-1.5">
                <span>Ministry of Railways Official Real PNR Portal</span>
              </div>
              <p className="mt-0.5 text-xs text-[#047857]">
                For live counter/IRCTC booked tickets, verify real chart preparation, coach, and berth status directly on Indian Railways servers.
              </p>
            </div>
            <a
              href="https://www.indianrail.gov.in/enquiry/PNR/PnrEnquiry.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0D9468] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#087451]"
            >
              <span>Indian Railways PNR Portal ↗</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {cancelBanner && (
        <div className="rounded-2xl border border-[#0D9468]/30 bg-[#ECFDF5] p-4 text-sm font-semibold text-[#065F46] tabular-nums">
          {cancelBanner}
        </div>
      )}

      {record && (
        <section className="overflow-hidden rounded-3xl border border-[#E5DFD2] bg-white shadow-sm">
          <div className="rail-grid-bg bg-[#0F172A] p-6 text-white">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-code rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-[#F4A261]">
                    PNR {record.pnr}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${overallStatusBadge(record.overallStatus)}`}
                  >
                    {record.overallStatus}
                  </span>
                  <span className="font-mono-code text-[11px] text-[#94A3B8]">
                    {record.chartStatus.replace(/_/g, ' ')}
                  </span>
                </div>
                <h2 className="mt-2.5 text-xl font-bold">
                  {record.trainNumber} · {record.trainName}
                </h2>
                <p className="mt-1 text-xs text-[#CBD5E1]">
                  {record.fromStationName} ({record.fromStationCode}) {record.departureTime} →{' '}
                  {record.toStationName} ({record.toStationCode}) {record.arrivalTime} ·{' '}
                  <span className="font-mono-code">{record.journeyDate}</span> · Class{' '}
                  <span className="font-mono-code text-[#F4A261]">{record.classCode}</span>
                  {record.boardingStationCode !== record.fromStationCode && (
                    <span className="ml-2 rounded bg-[#0D9468]/25 px-2 py-0.5 font-mono-code text-[#34D399]">
                      Boarding: {record.boardingStationCode}
                    </span>
                  )}
                </p>
              </div>

              {record.prediction && (
                <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5">
                  <ProbabilityRing probability={record.prediction.probability} size={46} />
                  <div>
                    <div className="text-xs font-bold text-white">
                      {record.prediction.label}
                    </div>
                    <div className="text-[11px] text-[#CBD5E1]">Confirmation Forecast</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-5 p-6">
            <div>
              <h3 className="font-mono-code mb-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Passenger Statuses
              </h3>
              <PassengerManifestList passengers={record.passengers} showBookedStatus />
            </div>

            {record.prediction && record.prediction.factors.length > 0 && (
              <div className="rounded-2xl border border-[#E5DFD2] bg-[#FAF8F4] p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                  <Sparkles className="h-4 w-4 text-[#D94E28]" />
                  <span>Why this confirmation score?</span>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-[#475569]">
                  {record.prediction.factors.map((f) => (
                    <li key={f.key}>• {f.summary}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-3">
              {record.passengers.find((p) => p.coach && p.berthNumber) && (
                <Link
                  href={`/trains/${record.trainNumber}?coach=${encodeURIComponent(
                    record.passengers.find((p) => p.coach && p.berthNumber)!.coach!
                  )}&berth=${record.passengers.find((p) => p.coach && p.berthNumber)!.berthNumber}`}
                  className="interactive-surface inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-4 text-xs font-bold text-[#0F172A] hover:border-[#D94E28]"
                >
                  View Seat in Coach Map ({record.passengers.find((p) => p.coach && p.berthNumber)!.coach})
                </Link>
              )}
              <Link
                href={`/running-status?train=${record.trainNumber}`}
                className="interactive-surface inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-4 text-xs font-bold text-[#0F172A] hover:border-[#0D9468]"
              >
                Spot Train #{record.trainNumber}
              </Link>
              {record.chartStatus === 'CHART_NOT_PREPARED' &&
                record.overallStatus !== 'CANCELLED' &&
                record.overallStatus !== 'CONFIRMED' && (
                  <button
                    type="button"
                    disabled={simulatingChart}
                    onClick={handleSimulateChart}
                    className="interactive-surface inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#0D9468] px-4 text-xs font-bold text-white hover:bg-[#087451] disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>{simulatingChart ? 'Preparing Chart...' : 'Simulate Chart Preparation'}</span>
                  </button>
                )}

              {record.source === 'SANDBOX_USER' && record.overallStatus !== 'CANCELLED' && (
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancelBooking}
                  className="interactive-surface inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#DC2626]/40 bg-[#FEF2F2] px-4 text-xs font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  <span>{cancelling ? 'Cancelling...' : 'Cancel Sandbox Ticket & Calculate Refund'}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default function PnrPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-[#64748B]">Loading PNR Radar...</div>}>
      <PnrRadarInner />
    </Suspense>
  );
}
