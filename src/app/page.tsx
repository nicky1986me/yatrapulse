'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  Compass,
  Filter,
  Radar,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  TrainFront,
} from 'lucide-react';
import type {
  AlternateRouteSuggestion,
  BookingRecord,
  ClassAvailability,
  ClassCode,
  QuotaCode,
  Station,
  TrainService,
} from '@/lib/schemas';
import { offsetLocalIsoDate } from '@/lib/date';
import { StationAutocomplete } from '@/components/search/StationAutocomplete';
import { TrainResultCard } from '@/components/trains/TrainResultCard';
import { AlternateRoutesPanel } from '@/components/trains/AlternateRoutesPanel';
import { BookingDrawer } from '@/components/booking/BookingDrawer';
import { TicketPassModal } from '@/components/booking/TicketPassModal';

const DEFAULT_FROM: Station = {
  code: 'NDLS',
  name: 'New Delhi',
  city: 'New Delhi',
  state: 'Delhi',
  zone: 'NR',
  isMajorHub: true,
  aliases: ['delhi'],
};

const DEFAULT_TO: Station = {
  code: 'MMCT',
  name: 'Mumbai Central',
  city: 'Mumbai',
  state: 'Maharashtra',
  zone: 'WR',
  isMajorHub: true,
  aliases: ['mumbai'],
};

const QUICK_CORRIDORS: Array<{
  label: string;
  from: Station;
  to: Station;
  tag: string;
}> = [
  {
    label: 'Delhi → Mumbai',
    from: DEFAULT_FROM,
    to: DEFAULT_TO,
    tag: 'Rajdhani + Splits',
  },
  {
    label: 'Delhi → Varanasi',
    from: DEFAULT_FROM,
    to: {
      code: 'BSB',
      name: 'Varanasi Junction',
      city: 'Varanasi',
      state: 'Uttar Pradesh',
      zone: 'NR',
      isMajorHub: true,
      aliases: ['varanasi'],
    },
    tag: 'Vande Bharat',
  },
  {
    label: 'Delhi → Howrah',
    from: DEFAULT_FROM,
    to: {
      code: 'HWH',
      name: 'Howrah Junction',
      city: 'Kolkata',
      state: 'West Bengal',
      zone: 'ER',
      isMajorHub: true,
      aliases: ['kolkata'],
    },
    tag: 'Eastern Trunk',
  },
  {
    label: 'Bengaluru → Chennai',
    from: {
      code: 'SBC',
      name: 'KSR Bengaluru City',
      city: 'Bengaluru',
      state: 'Karnataka',
      zone: 'SWR',
      isMajorHub: true,
      aliases: ['bengaluru'],
    },
    to: {
      code: 'MAS',
      name: 'Puratchi Thalaivar Dr. MGR Chennai Central',
      city: 'Chennai',
      state: 'Tamil Nadu',
      zone: 'SR',
      isMajorHub: true,
      aliases: ['chennai'],
    },
    tag: '4h 25m Express',
  },
  {
    label: 'Mumbai → Pune',
    from: {
      code: 'CSMT',
      name: 'Chhatrapati Shivaji Maharaj Terminus',
      city: 'Mumbai',
      state: 'Maharashtra',
      zone: 'CR',
      isMajorHub: true,
      aliases: ['mumbai'],
    },
    to: {
      code: 'PUNE',
      name: 'Pune Junction',
      city: 'Pune',
      state: 'Maharashtra',
      zone: 'CR',
      isMajorHub: true,
      aliases: ['pune'],
    },
    tag: 'Deccan Queen',
  },
  {
    label: 'Kota → Mumbai',
    from: {
      code: 'KOTA',
      name: 'Kota Junction',
      city: 'Kota',
      state: 'Rajasthan',
      zone: 'WCR',
      isMajorHub: false,
      aliases: ['kota'],
    },
    to: DEFAULT_TO,
    tag: 'Boarding Extend',
  },
];

export default function HomePage() {
  const [fromStation, setFromStation] = useState<Station>(DEFAULT_FROM);
  const [toStation, setToStation] = useState<Station>(DEFAULT_TO);
  const [journeyDate, setJourneyDate] = useState<string>(() => offsetLocalIsoDate(4));
  const [classFilter, setClassFilter] = useState<ClassCode | ''>('');
  const [quota, setQuota] = useState<QuotaCode>('GN');

  const [trains, setTrains] = useState<TrainService[]>([]);
  const [alternates, setAlternates] = useState<AlternateRouteSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [sortBy, setSortBy] = useState<'departure' | 'duration' | 'price' | 'probability'>('departure');
  const [highChanceOnly, setHighChanceOnly] = useState(false);

  const [checkoutTarget, setCheckoutTarget] = useState<{
    train: TrainService;
    cls: ClassAvailability;
    boardingStationCode?: string;
    pendingSecondLeg?: AlternateRouteSuggestion['legs'][number] | null;
    legDate?: string;
  } | null>(null);
  const [issuedTicket, setIssuedTicket] = useState<{
    booking: BookingRecord;
    pendingSecondLeg?: AlternateRouteSuggestion['legs'][number] | null;
    legDate?: string;
  } | null>(null);

  const openAlternateLegCheckout = useCallback(
    async (
      leg: AlternateRouteSuggestion['legs'][number],
      boardingStationCode?: string,
      pendingSecondLeg?: AlternateRouteSuggestion['legs'][number] | null,
      targetDate?: string
    ) => {
      const bookingDate = targetDate || journeyDate;
      try {
        const params = new URLSearchParams({
          from: leg.from,
          to: leg.to,
          date: bookingDate,
          quota,
          classCode: leg.classCode,
          includeNonRunning: 'true',
        });
        const res = await fetch(`/api/trains/search?${params.toString()}`);
        if (!res.ok) return;
        const json = await res.json();
        const matchedTrain = (json?.data?.trains as TrainService[] | undefined)?.find(
          (t) => t.trainNumber === leg.trainNumber
        );
        const matchedClass = matchedTrain?.classes.find(
          (c) => c.classCode === leg.classCode
        );
        if (matchedTrain && matchedClass) {
          setCheckoutTarget({
            train: matchedTrain,
            cls: matchedClass,
            boardingStationCode,
            pendingSecondLeg: pendingSecondLeg ?? null,
            legDate: bookingDate,
          });
        }
      } catch {
        setErrorMsg('Unable to open confirmed alternative checkout.');
      }
    },
    [journeyDate, quota]
  );

  const handleBookAlternative = useCallback(
    async (alt: AlternateRouteSuggestion) => {
      const leg1 = alt.legs[0];
      if (!leg1) return;
      const leg2 = alt.legs[1] ?? null;
      await openAlternateLegCheckout(leg1, alt.boardingStationCode, leg2, journeyDate);
    },
    [journeyDate, openAlternateLegCheckout]
  );

  const searchControllerRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(
    async (
      fromCode: string,
      toCode: string,
      date: string,
      clsCode: ClassCode | '',
      quotaCode: QuotaCode,
      includeNonRunning = false
    ) => {
      searchControllerRef.current?.abort();
      const controller = new AbortController();
      searchControllerRef.current = controller;

      setLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams({
          from: fromCode,
          to: toCode,
          date,
          quota: quotaCode,
        });
        if (clsCode) params.set('classCode', clsCode);
        if (includeNonRunning) params.set('includeNonRunning', 'true');

        const res = await fetch(`/api/trains/search?${params.toString()}`, {
          signal: controller.signal,
        });
        const json = await res.json();
        if (controller.signal.aborted) return;

        if (!res.ok) {
          setErrorMsg(json?.error?.message || 'Could not load train schedules.');
          setTrains([]);
          setAlternates([]);
          setLoading(false);
          return;
        }
        if (json.data?.route?.from) setFromStation(json.data.route.from);
        if (json.data?.route?.to) setToStation(json.data.route.to);
        setTrains(json.data.trains || []);
        setAlternates(json.data.alternateRoutes || []);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setErrorMsg('Network error while contacting YatraPulse schedule engine.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const paramFrom = sp.get('from')?.trim().toUpperCase();
    const paramTo = sp.get('to')?.trim().toUpperCase();
    const startFrom =
      paramFrom && paramFrom !== toStation.code ? paramFrom : fromStation.code;
    const startTo =
      paramTo && paramTo !== startFrom
        ? paramTo
        : startFrom === DEFAULT_TO.code
          ? DEFAULT_FROM.code
          : toStation.code;
    runSearch(startFrom, startTo, journeyDate, classFilter, quota);
    return () => searchControllerRef.current?.abort();
    // Initial load only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSwap = () => {
    setFromStation(toStation);
    setToStation(fromStation);
    runSearch(toStation.code, fromStation.code, journeyDate, classFilter, quota);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(fromStation.code, toStation.code, journeyDate, classFilter, quota);
  };

  const filteredTrains = useMemo(() => {
    const base = highChanceOnly
      ? trains.filter((t) => t.classes.some((c) => c.prediction.probability >= 75))
      : trains;

    return [...base].sort((a, b) => {
      if (sortBy === 'duration') return a.durationMinutes - b.durationMinutes;
      if (sortBy === 'price') {
        const minA = Math.min(...a.classes.map((c) => c.fare.totalFareInr));
        const minB = Math.min(...b.classes.map((c) => c.fare.totalFareInr));
        return minA - minB;
      }
      if (sortBy === 'probability') {
        const maxA = Math.max(...a.classes.map((c) => c.prediction.probability));
        const maxB = Math.max(...b.classes.map((c) => c.prediction.probability));
        return maxB - maxA;
      }
      return a.departureTime.localeCompare(b.departureTime);
    });
  }, [trains, sortBy, highChanceOnly]);

  return (
    <div className="space-y-8">
      {/* Editorial Hero + Command Search Deck (avoid overflow-hidden so dropdown never clips) */}
      <section className="rounded-[28px] border border-[#E5DFD2] bg-white shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#0D9468]/30 bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#065F46]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0D9468]" />
              <span>Official IRCTC Direct Booking &amp; Tatkal Fast-Assistant</span>
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
              Book directly on <span className="text-[#0D9468]">Official IRCTC</span> with zero guesswork.
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#475569]">
              Search verified Indian Railway timetables, compare real routes, and launch direct official IRCTC booking with pre-filled Tatkal passenger master lists.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {QUICK_CORRIDORS.map((corridor) => {
                const active =
                  fromStation.code === corridor.from.code &&
                  toStation.code === corridor.to.code;
                return (
                  <button
                    key={corridor.label}
                    type="button"
                    onClick={() => {
                      setFromStation(corridor.from);
                      setToStation(corridor.to);
                      runSearch(
                        corridor.from.code,
                        corridor.to.code,
                        journeyDate,
                        classFilter,
                        quota
                      );
                    }}
                    className={`interactive-surface inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold ${
                      active
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : 'border-[#E5DFD2] bg-[#FAF8F4] text-[#0F172A] hover:border-[#D94E28]'
                    }`}
                  >
                    <span>{corridor.label}</span>
                    <span
                      className={`font-mono-code text-[10px] ${
                        active ? 'text-[#F4A261]' : 'text-[#64748B]'
                      }`}
                    >
                      · {corridor.tag}
                    </span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="mt-6 rounded-2xl border border-[#E5DFD2] bg-[#FAF8F4] p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 rounded-xl border border-[#E5DFD2] bg-white px-3.5 py-2.5">
                  <StationAutocomplete
                    id="from-station"
                    label="From Origin"
                    value={fromStation}
                    onSelect={setFromStation}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label="Swap origin and destination"
                  className="interactive-surface mx-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E5DFD2] bg-white text-[#0F172A] shadow-2xs hover:border-[#D94E28] hover:text-[#D94E28]"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </button>

                <div className="min-w-0 flex-1 rounded-xl border border-[#E5DFD2] bg-white px-3.5 py-2.5">
                  <StationAutocomplete
                    id="to-station"
                    label="To Destination"
                    value={toStation}
                    onSelect={setToStation}
                  />
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="rounded-xl border border-[#E5DFD2] bg-white px-3.5 py-2 sm:col-span-5">
                  <label
                    htmlFor="journey-date"
                    className="flex items-center gap-1.5 font-mono-code text-[10px] font-semibold uppercase tracking-wider text-[#64748B]"
                  >
                    <Calendar className="h-3 w-3 text-[#D94E28]" />
                    Journey Date
                  </label>
                  <input
                    id="journey-date"
                    type="date"
                    value={journeyDate}
                    min={offsetLocalIsoDate(0)}
                    onChange={(e) => setJourneyDate(e.target.value)}
                    className="font-mono-code mt-1 w-full bg-transparent text-sm font-semibold text-[#0F172A] focus:outline-none"
                  />
                </div>

                <div className="rounded-xl border border-[#E5DFD2] bg-white px-3.5 py-2 sm:col-span-3">
                  <label
                    htmlFor="class-select"
                    className="block font-mono-code text-[10px] font-semibold uppercase tracking-wider text-[#64748B]"
                  >
                    Class
                  </label>
                  <select
                    id="class-select"
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value as ClassCode | '')}
                    className="mt-1 w-full bg-transparent text-sm font-semibold text-[#0F172A] focus:outline-none"
                  >
                    <option value="">All Classes</option>
                    <option value="1A">1A · First AC</option>
                    <option value="2A">2A · Second AC</option>
                    <option value="3A">3A · Third AC</option>
                    <option value="3E">3E · AC 3 Economy</option>
                    <option value="SL">SL · Sleeper</option>
                    <option value="CC">CC · Chair Car</option>
                    <option value="EC">EC · Exec Chair</option>
                    <option value="2S">2S · Second Sitting</option>
                  </select>
                </div>

                <div className="rounded-xl border border-[#E5DFD2] bg-white px-3.5 py-2 sm:col-span-4">
                  <label
                    htmlFor="quota-select"
                    className="block font-mono-code text-[10px] font-semibold uppercase tracking-wider text-[#64748B]"
                  >
                    Quota
                  </label>
                  <select
                    id="quota-select"
                    value={quota}
                    onChange={(e) => setQuota(e.target.value as QuotaCode)}
                    className="mt-1 w-full bg-transparent text-sm font-semibold text-[#0F172A] focus:outline-none"
                  >
                    <option value="GN">GN · General</option>
                    <option value="TQ">TQ · Tatkal (Sandbox)</option>
                    <option value="PT">PT · Premium Tatkal</option>
                    <option value="LD">LD · Ladies</option>
                    <option value="SS">SS · Senior Citizen</option>
                    <option value="CU">CU · Current Booking (24h)</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {[
                    { label: 'Tomorrow', days: 1 },
                    { label: '+4 Days', days: 4 },
                    { label: '+10 Days', days: 10 },
                  ].map((preset) => {
                    const targetIso = offsetLocalIsoDate(preset.days);
                    const isPicked = journeyDate === targetIso;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setJourneyDate(targetIso)}
                        className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          isPicked
                            ? 'bg-[#0F172A] text-white'
                            : 'border border-[#E5DFD2] bg-white text-[#475569] hover:border-[#D94E28]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  className="interactive-surface inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#D94E28] px-6 text-sm font-bold text-white shadow-sm hover:bg-[#BD3F1D]"
                >
                  <Search className="h-4 w-4" />
                  <span>Search Trains</span>
                </button>
              </div>
            </form>
          </div>

          <div className="relative flex flex-col justify-between overflow-hidden rounded-b-[28px] bg-[#0F172A] p-6 text-white lg:col-span-5 lg:rounded-r-[28px] lg:rounded-bl-none">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/15">
              <Image
                src="/images/hero-express.jpg"
                alt="Editorial illustration of an Indian high-speed express train crossing a sunlit viaduct"
                fill
                priority
                className="object-cover"
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <a
                href="https://www.irctc.co.in/nget/train-search"
                target="_blank"
                rel="noopener noreferrer"
                className="interactive-surface group rounded-2xl border border-[#0D9468]/50 bg-[#0D9468]/15 p-3.5 hover:border-[#34D399] hover:bg-[#0D9468]/25"
              >
                <div className="flex items-center justify-between">
                  <TrainFront className="h-4 w-4 text-[#34D399]" />
                  <span className="font-mono-code text-[10px] text-[#34D399]">OFFICIAL</span>
                </div>
                <div className="mt-2 text-sm font-bold text-white">IRCTC Portal ↗</div>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                  Direct official booking &amp; ticket download
                </p>
              </a>

              <Link
                href="/pnr"
                className="interactive-surface group rounded-2xl border border-white/10 bg-white/5 p-3.5 hover:border-[#F4A261]/60 hover:bg-white/10"
              >
                <div className="flex items-center justify-between">
                  <Radar className="h-4 w-4 text-[#F4A261]" />
                  <span className="font-mono-code text-[10px] text-[#CBD5E1]">RAILWAYS</span>
                </div>
                <div className="mt-2 text-sm font-bold text-white">PNR Status</div>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                  Live Ministry of Railways PNR lookup
                </p>
              </Link>

              <Link
                href="/running-status"
                className="interactive-surface group rounded-2xl border border-white/10 bg-white/5 p-3.5 hover:border-[#F4A261]/60 hover:bg-white/10"
              >
                <div className="flex items-center justify-between">
                  <Radio className="h-4 w-4 text-[#F4A261]" />
                  <span className="font-mono-code text-[10px] text-[#CBD5E1]">NTES</span>
                </div>
                <div className="mt-2 text-sm font-bold text-white">Running Status</div>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                  Live train delay &amp; current station
                </p>
              </Link>

              <a
                href="https://www.irctc.co.in/online-charts/"
                target="_blank"
                rel="noopener noreferrer"
                className="interactive-surface group rounded-2xl border border-white/10 bg-white/5 p-3.5 hover:border-[#F4A261]/60 hover:bg-white/10"
              >
                <div className="flex items-center justify-between">
                  <Compass className="h-4 w-4 text-[#F4A261]" />
                  <span className="font-mono-code text-[10px] text-[#34D399]">CHARTS</span>
                </div>
                <div className="mt-2 text-sm font-bold text-white">Vacant Berths ↗</div>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                  Real empty seats after chart preparation
                </p>
              </a>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Train search results" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <TrainFront className="h-5 w-5 text-[#D94E28]" />
            <h2 className="text-lg font-bold text-[#0F172A] sm:text-xl">
              {fromStation.city} ({fromStation.code}) → {toStation.city} ({toStation.code})
            </h2>
            <span className="font-mono-code rounded-full border border-[#E5DFD2] bg-white px-3 py-0.5 text-xs font-semibold text-[#475569]">
              {loading
                ? 'Loading...'
                : `${filteredTrains.length} ${filteredTrains.length === 1 ? 'train' : 'trains'}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setHighChanceOnly((v) => !v)}
              className={`interactive-surface inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                highChanceOnly
                  ? 'border-[#0D9468] bg-[#0D9468] text-white'
                  : 'border-[#E5DFD2] bg-white text-[#0F172A]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>75%+ Confirm Only</span>
            </button>

            <div className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E5DFD2] bg-white px-3 text-xs">
              <Filter className="h-3.5 w-3.5 text-[#64748B]" />
              <label htmlFor="sort-select" className="sr-only">
                Sort trains
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'departure' | 'duration' | 'price' | 'probability'
                  )
                }
                className="bg-transparent font-semibold text-[#0F172A] focus:outline-none"
              >
                <option value="departure">Sort: Earliest Departure</option>
                <option value="duration">Sort: Fastest Journey</option>
                <option value="price">Sort: Lowest Fare</option>
                <option value="probability">Sort: Best Confirm %</option>
              </select>
            </div>
          </div>
        </div>

        {!loading && !errorMsg && (
          <AlternateRoutesPanel
            suggestions={alternates}
            onQuickSearchLeg={(fromCode, toCode, cls) => {
              setClassFilter(cls);
              runSearch(fromCode, toCode, journeyDate, cls, quota);
            }}
            onBookAlternative={handleBookAlternative}
          />
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="motion-safe:animate-pulse h-52 rounded-3xl border border-[#E5DFD2] bg-white/70 p-6"
              />
            ))}
          </div>
        ) : errorMsg ? (
          <div
            role="alert"
            className="rounded-3xl border border-[#DC2626]/30 bg-[#FEF2F2] p-6 text-sm text-[#991B1B]"
          >
            <strong>Search error:</strong> {errorMsg}
          </div>
        ) : filteredTrains.length === 0 ? (
          <div className="rounded-3xl border border-[#E5DFD2] bg-white p-8 text-center">
            <h3 className="text-base font-bold text-[#0F172A]">
              No direct trains matched this exact filter or weekday
            </h3>
            <p className="mt-1 text-xs text-[#64748B]">
              Try clearing the class filter, showing trains running on other weekdays, or picking one of the flagship corridors above.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setClassFilter('');
                  setHighChanceOnly(false);
                  runSearch(fromStation.code, toStation.code, journeyDate, '', quota);
                }}
                className="inline-flex min-h-10 items-center rounded-xl bg-[#0F172A] px-4 text-xs font-semibold text-white"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={() => {
                  setClassFilter('');
                  setHighChanceOnly(false);
                  runSearch(fromStation.code, toStation.code, journeyDate, '', quota, true);
                }}
                className="inline-flex min-h-10 items-center rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#0F172A] hover:border-[#D94E28]"
              >
                Show All Weekly Trains
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTrains.map((train) => (
              <TrainResultCard
                key={train.trainNumber}
                train={train}
                onSelectClass={(selectedTrain, cls) =>
                  setCheckoutTarget({ train: selectedTrain, cls, legDate: journeyDate })
                }
              />
            ))}
          </div>
        )}
      </section>

      {checkoutTarget && (
        <BookingDrawer
          train={checkoutTarget.train}
          selectedClass={checkoutTarget.cls}
          journeyDate={checkoutTarget.legDate || journeyDate}
          quota={quota}
          boardingStationCode={checkoutTarget.boardingStationCode}
          onClose={() => setCheckoutTarget(null)}
          onBooked={(booking) => {
            const pendingLeg = checkoutTarget.pendingSecondLeg ?? null;
            const legDate = checkoutTarget.legDate || journeyDate;
            setCheckoutTarget(null);
            setIssuedTicket({ booking, pendingSecondLeg: pendingLeg, legDate });
            runSearch(fromStation.code, toStation.code, journeyDate, classFilter, quota);
          }}
        />
      )}

      {issuedTicket && (
        <TicketPassModal
          booking={issuedTicket.booking}
          pendingSecondLeg={issuedTicket.pendingSecondLeg}
          onProceedSecondLeg={(leg) => {
            const dateToUse = issuedTicket.legDate || journeyDate;
            setIssuedTicket(null);
            openAlternateLegCheckout(leg, undefined, null, dateToUse);
          }}
          onClose={() => setIssuedTicket(null)}
        />
      )}
    </div>
  );
}
