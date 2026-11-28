'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Armchair, ArrowLeft, Calendar, Clock, Radio, Utensils } from 'lucide-react';
import type { TrainCoachLayout, TrainRunningStatus, TrainScheduleDetail } from '@/lib/schemas';
import { CoachLayoutViewer } from '@/components/trains/CoachLayoutViewer';
import { formatLocalIsoDate } from '@/lib/date';

function TrainDetailInner() {
  const params = useParams<{ trainNumber: string }>();
  const searchParams = useSearchParams();
  const trainNumber = params?.trainNumber || '12809';
  const highlightCoach = searchParams.get('coach') || undefined;
  const rawBerth = searchParams.get('berth');
  const highlightBerth = rawBerth && /^\d+$/.test(rawBerth) ? Number(rawBerth) : undefined;

  const [tab, setTab] = useState<'coaches' | 'timetable' | 'running'>('coaches');
  const [schedule, setSchedule] = useState<TrainScheduleDetail | null>(null);
  const [coachLayout, setCoachLayout] = useState<TrainCoachLayout | null>(null);
  const [running, setRunning] = useState<TrainRunningStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    const today = formatLocalIsoDate();

    Promise.all([
      fetch(`/api/trains/${encodeURIComponent(trainNumber)}/schedule`).then((r) => r.json()),
      fetch(`/api/trains/${encodeURIComponent(trainNumber)}/coaches`).then((r) => r.json()),
      fetch(`/api/trains/${encodeURIComponent(trainNumber)}/running-status?startDate=${today}`).then((r) => r.json()),
    ])
      .then(([schedJson, coachJson, runJson]) => {
        if (!active) return;
        if (schedJson?.error) {
          setErrorMsg(schedJson.error.message || 'Train not found.');
          return;
        }
        setSchedule(schedJson.data as TrainScheduleDetail);
        setCoachLayout(coachJson.data as TrainCoachLayout);
        if (runJson?.data) setRunning(runJson.data as TrainRunningStatus);
      })
      .catch(() => {
        if (active) setErrorMsg('Failed to load train command center.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [trainNumber]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="h-44 animate-pulse rounded-3xl bg-white" />
        <div className="h-80 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  if (errorMsg || !schedule || !coachLayout) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-[#DC2626]/30 bg-[#FEF2F2] p-8 text-center">
        <h1 className="text-lg font-bold text-[#991B1B]">Unable to load train #{trainNumber}</h1>
        <p className="mt-1 text-sm text-[#7F1D1D]">{errorMsg || 'Train record unavailable.'}</p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#0F172A] px-4 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Search
        </Link>
      </div>
    );
  }

  const originStop = schedule.stops[0]!;
  const destStop = schedule.stops[schedule.stops.length - 1]!;
  const hrs = Math.floor(schedule.totalDurationMinutes / 60);
  const mins = schedule.totalDurationMinutes % 60;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="rail-grid-bg overflow-hidden rounded-3xl bg-[#0F172A] p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-code rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-[#F4A261]">
                #{schedule.trainNumber}
              </span>
              <span className="rounded-full bg-[#0D9468]/20 px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-[#34D399]">
                {schedule.rakeType.replace('_', ' ')} RAKE
              </span>
              {schedule.hasPantry && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold">
                  <Utensils className="h-3 w-3 text-[#F4A261]" />
                  Pantry Car
                </span>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{schedule.trainName}</h1>
            <p className="mt-1 text-xs text-[#CBD5E1]">
              {originStop.stationName} ({originStop.stationCode}) → {destStop.stationName} ({destStop.stationCode}) ·{' '}
              {schedule.totalDistanceKm} km · {hrs}h {String(mins).padStart(2, '0')}m ·{' '}
              <span className="font-semibold text-[#34D399]">{schedule.punctualityScore}% On-Time</span>
            </p>
          </div>

          <Link
            href={`/?from=${originStop.stationCode}&to=${destStop.stationCode}`}
            className="interactive-surface inline-flex min-h-10 items-center rounded-xl bg-[#D94E28] px-4 text-xs font-bold text-white hover:bg-[#BD3F1D]"
          >
            Check Seats &amp; Book
          </Link>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => setTab('coaches')}
            className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold ${
              tab === 'coaches' ? 'bg-white text-[#0F172A]' : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Armchair className="h-4 w-4" />
            Coach Position &amp; Seat Map
          </button>
          <button
            type="button"
            onClick={() => setTab('timetable')}
            className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold ${
              tab === 'timetable' ? 'bg-white text-[#0F172A]' : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Calendar className="h-4 w-4" />
            Full Timetable ({schedule.stops.length} halts)
          </button>
          <button
            type="button"
            onClick={() => setTab('running')}
            className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold ${
              tab === 'running' ? 'bg-white text-[#0F172A]' : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Radio className="h-4 w-4" />
            Live Running Status
          </button>
        </div>
      </section>

      {tab === 'coaches' && (
        <section className="rounded-3xl border border-[#E5DFD2] bg-white p-6 shadow-xs">
          <CoachLayoutViewer
            layout={coachLayout}
            highlightCoach={highlightCoach}
            highlightBerth={highlightBerth}
          />
        </section>
      )}

      {tab === 'timetable' && (
        <section className="overflow-hidden rounded-3xl border border-[#E5DFD2] bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-[#0F172A]">
            Complete Route Halts (Runs: {schedule.runningDays.join(', ')})
          </h2>
          <div className="divide-y divide-[#F2EDE3]">
            {schedule.stops.map((stop, idx) => (
              <div
                key={`${stop.stationCode}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono-code flex h-7 w-7 items-center justify-center rounded-lg bg-[#FAF8F4] font-bold text-[#64748B]">
                    {idx + 1}
                  </span>
                  <div>
                    <Link
                      href={`/stations/${stop.stationCode}`}
                      className="font-bold text-[#0F172A] hover:text-[#D94E28]"
                    >
                      {stop.stationName} ({stop.stationCode})
                    </Link>
                    <div className="font-mono-code text-[11px] text-[#64748B]">
                      Day {stop.dayOffset + 1} · {stop.distanceKm} km · PF {stop.platform}
                    </div>
                  </div>
                </div>
                <div className="font-mono-code flex items-center gap-4 text-[#0F172A]">
                  <span>Arr: <strong>{stop.arrivalTime}</strong></span>
                  <span>Dep: <strong>{stop.departureTime}</strong></span>
                  <span className="text-[#64748B]">{stop.haltMinutes}m halt</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'running' && running && (
        <section className="rounded-3xl border border-[#E5DFD2] bg-white p-6 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FAF8F4] p-4">
            <div className="text-sm font-bold text-[#0F172A]">{running.statusSummary}</div>
            <Link
              href={`/running-status?train=${running.trainNumber}`}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#D94E28] hover:underline"
            >
              <Clock className="h-3.5 w-3.5" />
              Open Full Tracker
            </Link>
          </div>
          <div className="divide-y divide-[#F2EDE3]">
            {running.stops.map((st, idx) => (
              <div key={`${st.stationCode}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <Link
                  href={`/stations/${st.stationCode}`}
                  className="font-semibold text-[#0F172A] hover:text-[#D94E28]"
                >
                  {idx + 1}. {st.stationName} ({st.stationCode})
                </Link>
                <div className="font-mono-code flex items-center gap-3">
                  <span>ETA {st.actualOrEtaArrival} / ETD {st.actualOrEtaDeparture}</span>
                  <span className={st.delayMinutes > 5 ? 'font-bold text-[#B45309]' : 'font-bold text-[#0D9468]'}>
                    {st.delayMinutes > 5 ? `+${st.delayMinutes}m` : 'On Time'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function TrainCommandCenterPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl py-12 text-center text-sm text-[#64748B]">Loading train schedule...</div>}>
      <TrainDetailInner />
    </Suspense>
  );
}
