'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Building2, Clock, Radio, Search, TrainFront } from 'lucide-react';
import type { Station, StationBoardResult } from '@/lib/schemas';

const QUICK_BOARD_HUBS = [
  { code: 'NDLS', label: 'New Delhi (NDLS)' },
  { code: 'CPH', label: 'Champa (CPH)' },
  { code: 'BSP', label: 'Bilaspur (BSP)' },
  { code: 'R', label: 'Raipur (R)' },
  { code: 'HWH', label: 'Howrah (HWH)' },
  { code: 'CSMT', label: 'Mumbai CSMT' },
  { code: 'MMCT', label: 'Mumbai Central' },
  { code: 'SBC', label: 'Bengaluru (SBC)' },
];

export function StationBoardView({ initialCode }: { initialCode: string }) {
  const router = useRouter();
  const [stationCode, setStationCode] = useState(initialCode.toUpperCase());
  const [windowHours, setWindowHours] = useState<2 | 4 | 8>(4);
  const [direction, setDirection] = useState<'all' | 'arrivals' | 'departures'>('all');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Station[]>([]);
  const [board, setBoard] = useState<StationBoardResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setStationCode(initialCode.toUpperCase());
  }, [initialCode]);

  const loadBoard = useCallback(
    async (code: string, hours: 2 | 4 | 8, dir: 'all' | 'arrivals' | 'departures') => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/stations/${encodeURIComponent(code)}/board?windowHours=${hours}&direction=${dir}`
        );
        const json = await res.json();
        if (!res.ok) {
          setBoard(null);
          setErrorMsg(json?.error?.message || 'Unable to load station board.');
        } else {
          setBoard(json.data as StationBoardResult);
        }
      } catch {
        setErrorMsg('Network error loading live station board.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadBoard(stationCode, windowHours, direction);
  }, [stationCode, windowHours, direction, loadBoard]);

  useEffect(() => {
    const clean = query.trim();
    if (!clean) {
      setSuggestions([]);
      return;
    }
    const ctrl = new AbortController();
    fetch(`/api/stations?q=${encodeURIComponent(clean)}&limit=6`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data?.stations) setSuggestions(json.data.stations);
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [query]);

  const switchStation = (code: string) => {
    setQuery('');
    setSuggestions([]);
    setStationCode(code);
    router.push(`/stations/${encodeURIComponent(code)}`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="rounded-3xl border border-[#E5DFD2] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0F172A] text-[#F4A261]">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-extrabold text-[#0F172A]">
                Live Station Arrival &amp; Departure Board
              </h1>
              <p className="text-xs text-[#526071]">
                Real-time scheduled platforms, halt windows, and ETA across 8,965 Indian stations.
              </p>
            </div>
          </div>

          {board && (
            <Link
              href={`/?from=${board.station.code}`}
              className="interactive-surface inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#D94E28] px-4 text-xs font-bold text-white hover:bg-[#BD3F1D]"
            >
              <span>Search Trains From {board.station.code}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        <div className="relative mt-5 max-w-md">
          <div className="flex items-center gap-2 rounded-2xl border border-[#E5DFD2] bg-[#FAF8F4] px-3.5 py-2.5 focus-within:border-[#D94E28] focus-within:bg-white">
            <Search className="h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Switch station by code or name (e.g. CPH, BSP, R, NDLS)..."
              aria-label="Search station for board"
              className="w-full bg-transparent text-sm font-medium text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
            />
          </div>
          {suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-30 mt-2 rounded-2xl border border-[#E5DFD2] bg-white p-1.5 shadow-xl">
              {suggestions.map((st) => (
                <button
                  key={st.code}
                  type="button"
                  onClick={() => switchStation(st.code)}
                  className="flex min-h-10 w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-[#FAF8F4]"
                >
                  <span className="font-semibold text-[#0F172A]">
                    {st.name} <span className="font-normal text-[#64748B]">· {st.state}</span>
                  </span>
                  <span className="font-mono-code rounded bg-[#0F172A] px-2 py-0.5 text-[11px] font-bold text-white">
                    {st.code}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {QUICK_BOARD_HUBS.map((hub) => (
            <button
              key={hub.code}
              type="button"
              onClick={() => switchStation(hub.code)}
              className={`min-h-8 rounded-full border px-3 py-1 text-xs font-semibold ${
                stationCode === hub.code
                  ? 'border-[#0F172A] bg-[#0F172A] text-white'
                  : 'border-[#E5DFD2] bg-[#FAF8F4] text-[#0F172A] hover:border-[#D94E28]'
              }`}
            >
              {hub.label}
            </button>
          ))}
        </div>
      </section>

      {board && (
        <section className="rounded-3xl border border-[#E5DFD2] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F2EDE3] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-code rounded-xl bg-[#0F172A] px-3 py-1 text-sm font-bold text-[#F4A261]">
                  {board.station.code}
                </span>
                <h2 className="text-xl font-extrabold text-[#0F172A]">
                  {board.station.name}
                </h2>
                <span className="rounded-full border border-[#E5DFD2] bg-[#FAF8F4] px-2.5 py-0.5 font-mono-code text-xs font-semibold text-[#475569]">
                  {board.station.zone} · {board.station.state}
                </span>
              </div>

              {board.siblingHubs.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
                  <span>Nearby terminals:</span>
                  {board.siblingHubs.map((sib) => (
                    <button
                      key={sib.code}
                      type="button"
                      onClick={() => switchStation(sib.code)}
                      className="rounded-full border border-[#E5DFD2] bg-[#FAF8F4] px-2.5 py-0.5 font-mono-code text-[11px] font-semibold text-[#0F172A] hover:border-[#D94E28]"
                    >
                      {sib.code} · {sib.city}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {([2, 4, 8] as const).map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => setWindowHours(hrs)}
                  className={`min-h-9 rounded-xl border px-3 text-xs font-semibold ${
                    windowHours === hrs
                      ? 'border-[#D94E28] bg-[#D94E28] text-white'
                      : 'border-[#E5DFD2] bg-[#FAF8F4] text-[#0F172A]'
                  }`}
                >
                  Next {hrs}h
                </button>
              ))}
              {(['all', 'arrivals', 'departures'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => setDirection(dir)}
                  className={`min-h-9 rounded-xl border px-3 text-xs font-semibold capitalize ${
                    direction === dir
                      ? 'border-[#0F172A] bg-[#0F172A] text-white'
                      : 'border-[#E5DFD2] bg-white text-[#475569]'
                  }`}
                >
                  {dir}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="mt-4 space-y-2.5">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-16 animate-pulse rounded-2xl bg-[#FAF8F4]" />
              ))}
            </div>
          ) : errorMsg ? (
            <div className="mt-4 rounded-2xl border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
              {errorMsg}
            </div>
          ) : board.entries.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[#E5DFD2] bg-[#FAF8F4] p-8 text-center">
              <TrainFront className="mx-auto h-7 w-7 text-[#64748B]" />
              <h3 className="mt-2 text-sm font-bold text-[#0F172A]">
                No reserved trains scheduled in the next {windowHours}h window
              </h3>
              <p className="mt-1 text-xs text-[#64748B]">
                Try expanding to the Next 8h window or searching nearby hubs.
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#F2EDE3]">
              {board.entries.map((entry) => (
                <div
                  key={`${entry.trainNumber}-${entry.scheduledArrival}`}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/trains/${entry.trainNumber}`}
                        className="font-mono-code rounded-lg bg-[#0F172A] px-2 py-0.5 text-xs font-bold text-white hover:bg-[#D94E28]"
                      >
                        #{entry.trainNumber}
                      </Link>
                      <Link
                        href={`/trains/${entry.trainNumber}`}
                        className="truncate text-sm font-bold text-[#0F172A] hover:text-[#D94E28]"
                      >
                        {entry.trainName}
                      </Link>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          entry.runsToday
                            ? 'bg-[#0D9468]/10 text-[#0D9468]'
                            : 'bg-[#F2EDE3] text-[#64748B]'
                        }`}
                      >
                        {entry.runsToday ? 'Runs Today' : 'Off Day'}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#64748B]">
                      {entry.originName} ({entry.originCode}) → {entry.destinationName} ({entry.destinationCode})
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <div className="font-mono-code">
                      <div className="text-[#64748B]">
                        Arr <strong className="text-[#0F172A]">{entry.etaArrival}</strong> · Dep{' '}
                        <strong className="text-[#0F172A]">{entry.etaDeparture}</strong>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            entry.delayMinutes > 5 ? 'text-[#B45309]' : 'text-[#0D9468]'
                          }`}
                        >
                          <Clock className="h-3 w-3" />
                          {entry.delayMinutes > 5 ? `+${entry.delayMinutes}m delay` : 'On Time'}
                        </span>
                        <span className="text-[#64748B]">· PF {entry.platform}</span>
                      </div>
                    </div>

                    <Link
                      href={`/running-status?train=${entry.trainNumber}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-3 font-semibold text-[#0F172A] hover:border-[#D94E28]"
                    >
                      <Radio className="h-3.5 w-3.5 text-[#D94E28]" />
                      Spot
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
