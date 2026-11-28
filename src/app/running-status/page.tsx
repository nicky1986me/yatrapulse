'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, Clock, MapPin, Radio, Search, TrainFront } from 'lucide-react';
import type { TrainLookupItem, TrainRunningStatus } from '@/lib/schemas';
import { formatLocalIsoDate, offsetLocalIsoDate } from '@/lib/date';

const QUICK_TRAINS = [
  { num: '12952', label: '12952 · Tejas Rajdhani' },
  { num: '12809', label: '12809 · CSMT–Howrah Mail' },
  { num: '12129', label: '12129 · Azad Hind SF' },
  { num: '18237', label: '18237 · Chhattisgarh Exp' },
];

function RunningStatusInner() {
  const searchParams = useSearchParams();
  const initialTrain = searchParams.get('train') || '12809';

  const [trainQuery, setTrainQuery] = useState(initialTrain);
  const [selectedTrain, setSelectedTrain] = useState(initialTrain);
  const [startDate, setStartDate] = useState(() => formatLocalIsoDate());
  const [suggestions, setSuggestions] = useState<TrainLookupItem[]>([]);
  const [status, setStatus] = useState<TrainRunningStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchStatus = useCallback(async (trainNum: string, dateIso: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/trains/${encodeURIComponent(trainNum)}/running-status?startDate=${encodeURIComponent(dateIso)}`
      );
      const json = await res.json();
      if (!res.ok) {
        setStatus(null);
        setErrorMsg(json?.error?.message || 'Unable to retrieve train running status.');
      } else {
        setStatus(json.data as TrainRunningStatus);
      }
    } catch {
      setErrorMsg('Network error loading train running telemetry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus(selectedTrain, startDate);
  }, [selectedTrain, startDate, fetchStatus]);

  useEffect(() => {
    const clean = trainQuery.trim();
    if (!clean || clean === selectedTrain) {
      setSuggestions([]);
      return;
    }
    const ctrl = new AbortController();
    fetch(`/api/trains/lookup?q=${encodeURIComponent(clean)}&limit=7`, {
      signal: ctrl.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data?.trains) setSuggestions(json.data.trains);
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [trainQuery, selectedTrain]);

  const pickTrain = (num: string) => {
    setTrainQuery(num);
    setSelectedTrain(num);
    setSuggestions([]);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="rounded-3xl border border-[#E5DFD2] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0F172A] text-[#34D399]">
            <Radio className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">
              Spot Your Train · Live Running Status
            </h1>
            <p className="text-xs text-[#526071]">
              Track station-by-station progress, ETAs, platform numbers, and delay status across 2,348 Indian trains.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (/^\d{5}$/.test(trainQuery.trim())) {
              pickTrain(trainQuery.trim());
            } else if (suggestions[0]) {
              pickTrain(suggestions[0].trainNumber);
            }
          }}
          className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-12"
        >
          <div className="relative sm:col-span-6">
            <div className="flex items-center gap-2 rounded-2xl border border-[#E5DFD2] bg-[#FAF8F4] px-3.5 py-2.5 focus-within:border-[#D94E28] focus-within:bg-white">
              <Search className="h-4 w-4 text-[#64748B]" />
              <input
                type="text"
                value={trainQuery}
                onChange={(e) => setTrainQuery(e.target.value)}
                placeholder="Enter 5-digit train number or name (e.g. 12809, Azad Hind)..."
                aria-label="Train number or name"
                className="w-full bg-transparent text-sm font-semibold text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>

            {suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-64 overflow-y-auto rounded-2xl border border-[#E5DFD2] bg-white p-1.5 shadow-xl">
                {suggestions.map((item) => (
                  <button
                    key={item.trainNumber}
                    type="button"
                    onClick={() => pickTrain(item.trainNumber)}
                    className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs hover:bg-[#FAF8F4]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold text-[#0F172A]">{item.trainName}</div>
                      <div className="truncate text-[11px] text-[#64748B]">
                        {item.originCode} → {item.destinationCode}
                      </div>
                    </div>
                    <span className="font-mono-code shrink-0 rounded bg-[#0F172A] px-2 py-0.5 text-[11px] font-bold text-white">
                      {item.trainNumber}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Train start date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-full min-h-11 w-full rounded-2xl border border-[#E5DFD2] bg-[#FAF8F4] px-3.5 text-sm font-semibold text-[#0F172A] focus:border-[#D94E28] focus:outline-none"
            >
              <option value={offsetLocalIsoDate(-1)}>Started Yesterday ({offsetLocalIsoDate(-1)})</option>
              <option value={formatLocalIsoDate()}>Started Today ({formatLocalIsoDate()})</option>
              <option value={offsetLocalIsoDate(1)}>Starts Tomorrow ({offsetLocalIsoDate(1)})</option>
            </select>
          </div>

          <button
            type="submit"
            className="interactive-surface inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-[#D94E28] px-5 text-sm font-bold text-white hover:bg-[#BD3F1D] sm:col-span-3"
          >
            <TrainFront className="h-4 w-4" />
            <span>Spot Train</span>
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#64748B]">Popular trains:</span>
          {QUICK_TRAINS.map((qt) => (
            <button
              key={qt.num}
              type="button"
              onClick={() => pickTrain(qt.num)}
              className={`min-h-8 rounded-full border px-3 py-1 text-xs font-semibold ${
                selectedTrain === qt.num
                  ? 'border-[#0F172A] bg-[#0F172A] text-white'
                  : 'border-[#E5DFD2] bg-[#FAF8F4] text-[#0F172A] hover:border-[#D94E28]'
              }`}
            >
              {qt.label}
            </button>
          ))}
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-3xl border border-[#E5DFD2] bg-white" />
      ) : (
        status && (
          <section className="overflow-hidden rounded-3xl border border-[#E5DFD2] bg-white shadow-sm">
            <div className="rail-grid-bg bg-[#0F172A] p-6 text-white">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-[#F4A261]">
                      #{status.trainNumber}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        status.overallDelayMinutes > 5
                          ? 'bg-[#D97706]/25 text-[#FCD34D]'
                          : 'bg-[#0D9468]/25 text-[#34D399]'
                      }`}
                    >
                      {status.runningState.replaceAll('_', ' ')}
                    </span>
                  </div>
                  <h2 className="mt-2 text-xl font-bold">{status.trainName}</h2>
                  <p className="mt-1 text-sm text-[#CBD5E1]">{status.statusSummary}</p>
                </div>

                <Link
                  href={`/trains/${status.trainNumber}`}
                  className="inline-flex min-h-10 items-center rounded-xl bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/20"
                >
                  Open Coach Map &amp; Schedule
                </Link>
              </div>
            </div>

            <div className="p-6">
              <div className="space-y-0">
                {status.stops.map((stop, idx) => {
                  const isAtStation = stop.stopState === 'AT_STATION';
                  const isDeparted = stop.stopState === 'DEPARTED';
                  return (
                    <div key={`${stop.stationCode}-${idx}`} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                            isAtStation
                              ? 'border-[#0D9468] bg-[#0D9468] text-white'
                              : isDeparted
                                ? 'border-[#0F172A] bg-[#0F172A] text-white'
                                : 'border-[#CBD5E1] bg-white text-[#64748B]'
                          }`}
                        >
                          <MapPin className="h-3 w-3" />
                        </span>
                        {idx < status.stops.length - 1 && (
                          <div
                            className={`w-0.5 flex-1 my-1 ${
                              isDeparted ? 'bg-[#0F172A]' : 'bg-[#E5DFD2]'
                            }`}
                          />
                        )}
                      </div>

                      <div className="flex flex-1 flex-wrap items-center justify-between gap-2 pb-5">
                        <div>
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/stations/${stop.stationCode}`}
                              className="font-mono-code text-xs font-bold text-[#D94E28] hover:underline"
                            >
                              {stop.stationCode}
                            </Link>
                            <Link
                              href={`/stations/${stop.stationCode}`}
                              className="text-sm font-bold text-[#0F172A] hover:underline"
                            >
                              {stop.stationName}
                            </Link>
                            {isAtStation && (
                              <span className="rounded-full bg-[#0D9468]/15 px-2 py-0.5 text-[10px] font-bold text-[#0D9468]">
                                CURRENTLY HERE
                              </span>
                            )}
                          </div>
                          <div className="font-mono-code text-[11px] text-[#64748B]">
                            Day {stop.dayOffset + 1} · {stop.distanceKm} km · PF {stop.platform}
                          </div>
                        </div>

                        <div className="flex items-center gap-4 font-mono-code text-xs">
                          <div>
                            <span className="text-[#64748B]">Arr:</span>{' '}
                            <strong className="text-[#0F172A]">{stop.actualOrEtaArrival}</strong>
                            {stop.scheduledArrival !== stop.actualOrEtaArrival && (
                              <span className="ml-1 text-[10px] text-[#94A3B8] line-through">
                                {stop.scheduledArrival}
                              </span>
                            )}
                          </div>
                          <div>
                            <span className="text-[#64748B]">Dep:</span>{' '}
                            <strong className="text-[#0F172A]">{stop.actualOrEtaDeparture}</strong>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              stop.delayMinutes > 5
                                ? 'bg-[#FEF3C7] text-[#B45309]'
                                : 'bg-[#ECFDF5] text-[#0D9468]'
                            }`}
                          >
                            <Clock className="h-3 w-3" />
                            {stop.delayMinutes > 5 ? `+${stop.delayMinutes}m` : 'On Time'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )
      )}
    </div>
  );
}

export default function RunningStatusPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl py-12 text-center text-sm text-[#64748B]">Loading Running Status...</div>}>
      <RunningStatusInner />
    </Suspense>
  );
}
