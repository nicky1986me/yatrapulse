'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import {
  Armchair,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Radio,
  Sparkles,
  Utensils,
} from 'lucide-react';
import type { ClassAvailability, TrainService } from '@/lib/schemas';
import { ProbabilityRing } from '@/components/ui/ProbabilityRing';

interface TrainResultCardProps {
  train: TrainService;
  onSelectClass: (train: TrainService, cls: ClassAvailability) => void;
}

const TRAIN_TYPE_STYLES: Record<TrainService['trainType'], string> = {
  VANDE_BHARAT: 'bg-[#D94E28]/12 text-[#B83B19] border-[#D94E28]/30',
  RAJDHANI: 'bg-[#0F172A] text-[#F4A261] border-[#0F172A]',
  SHATABDI: 'bg-[#0D9468]/12 text-[#087451] border-[#0D9468]/30',
  DURONTO: 'bg-[#334155]/10 text-[#1E293B] border-[#334155]/25',
  SUPERFAST: 'bg-[#F2EDE3] text-[#334155] border-[#E5DFD2]',
  MAIL_EXPRESS: 'bg-[#F2EDE3] text-[#475569] border-[#E5DFD2]',
};

const ALL_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;

function formatDuration(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

export function TrainResultCard({ train, onSelectClass }: TrainResultCardProps) {
  const cardId = useId();
  const [showRoute, setShowRoute] = useState(false);
  const [inspectedClass, setInspectedClass] = useState<string | null>(null);

  const activeFactorCls = train.classes.find((c) => c.classCode === inspectedClass);
  const routePanelId = `${cardId}-route`;
  const telemetryPanelId = `${cardId}-telemetry`;

  return (
    <article className="rounded-3xl border border-[#E5DFD2] bg-white p-5 shadow-xs transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono-code rounded-lg bg-[#0F172A] px-2.5 py-1 text-xs font-bold text-[#FAF8F4]">
            #{train.trainNumber}
          </span>
          <h3 className="text-base font-bold text-[#0F172A] sm:text-lg">
            {train.trainName}
          </h3>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider ${TRAIN_TYPE_STYLES[train.trainType]}`}
          >
            {train.trainType.replace('_', ' ')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#E5DFD2] bg-[#FAF8F4] px-2.5 py-1 font-medium text-[#334155]">
            <Clock className="h-3.5 w-3.5 text-[#0D9468]" />
            <span className="tabular-nums font-semibold">{train.punctualityScore}%</span> on-time
          </span>
          {train.hasPantry && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#E5DFD2] bg-[#FAF8F4] px-2.5 py-1 font-medium text-[#334155]">
              <Utensils className="h-3.5 w-3.5 text-[#D94E28]" />
              Pantry
            </span>
          )}
          <div
            className="flex items-center gap-1"
            aria-label={`Runs on ${train.runningDays.join(', ')}`}
          >
            {ALL_DAYS.map((day) => {
              const runs = train.runningDays.includes(day);
              return (
                <span
                  key={day}
                  className={`font-mono-code flex h-6 w-5 items-center justify-center rounded text-[10px] font-bold ${
                    runs
                      ? 'bg-[#0F172A]/10 text-[#0F172A]'
                      : 'text-[#94A3B8] line-through opacity-55'
                  }`}
                  title={`${day}: ${runs ? 'Runs' : 'Does not run'}`}
                >
                  {day[0]}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 items-center gap-4 rounded-2xl bg-[#FAF8F4] p-4 sm:grid-cols-12">
        <div className="sm:col-span-4">
          <div className="font-mono-code text-2xl font-bold text-[#0F172A]">
            {train.departureTime}
          </div>
          <div className="text-xs font-semibold text-[#334155]">
            {train.origin.name} ({train.origin.code})
          </div>
          <div className="font-mono-code text-[11px] text-[#64748B]">
            Platform {train.stops[0]?.platform || '1'}
          </div>
        </div>

        <div className="flex flex-col items-center justify-center sm:col-span-4">
          <span className="font-mono-code text-xs font-semibold text-[#475569]">
            {formatDuration(train.durationMinutes)} · {train.distanceKm} km
          </span>
          <div className="my-2 flex w-full items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#0F172A]" />
            <div className="h-[2px] flex-1 bg-gradient-to-r from-[#0F172A] via-[#D94E28] to-[#0D9468]" />
            <span className="h-2 w-2 rounded-full bg-[#0D9468]" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              aria-expanded={showRoute}
              aria-controls={routePanelId}
              onClick={() => setShowRoute((v) => !v)}
              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#E5DFD2] bg-white px-3 text-[11px] font-semibold text-[#0F172A] hover:border-[#D94E28]"
            >
              <span>{Math.max(0, train.stops.length - 2)} intermediate halts</span>
              {showRoute ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            <Link
              href={`/trains/${train.trainNumber}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#E5DFD2] bg-white px-2.5 text-[11px] font-semibold text-[#0F172A] hover:border-[#D94E28]"
            >
              <Armchair className="h-3 w-3 text-[#D94E28]" />
              <span>Coach Map</span>
            </Link>
            <Link
              href={`/running-status?train=${train.trainNumber}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#E5DFD2] bg-white px-2.5 text-[11px] font-semibold text-[#0F172A] hover:border-[#0D9468]"
            >
              <Radio className="h-3 w-3 text-[#0D9468]" />
              <span>Spot</span>
            </Link>
          </div>
        </div>

        <div className="sm:col-span-4 sm:text-right">
          <div className="flex items-baseline gap-1.5 sm:justify-end">
            <span className="font-mono-code text-2xl font-bold text-[#0F172A]">
              {train.arrivalTime}
            </span>
            {train.arrivalDayOffset > 0 && (
              <span className="font-mono-code rounded bg-[#D94E28]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#D94E28]">
                +{train.arrivalDayOffset}d
              </span>
            )}
          </div>
          <div className="text-xs font-semibold text-[#334155]">
            {train.destination.name} ({train.destination.code})
          </div>
          <div className="font-mono-code text-[11px] text-[#64748B]">
            Platform {train.stops[train.stops.length - 1]?.platform || '2'}
          </div>
        </div>
      </div>

      {showRoute && (
        <div
          id={routePanelId}
          className="mt-3 rounded-2xl border border-[#E5DFD2] bg-[#FAF8F4]/70 p-4"
        >
          <div className="font-mono-code mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Route &amp; Station Halts (Click station for Live Board)
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {train.stops.map((stop, idx) => (
              <Link
                key={`${stop.stationCode}-${idx}`}
                href={`/stations/${stop.stationCode}`}
                className="flex items-start justify-between rounded-xl border border-[#E5DFD2] bg-white p-2.5 text-xs transition-colors hover:border-[#D94E28]"
              >
                <div>
                  <span className="font-mono-code font-bold text-[#D94E28]">
                    {idx + 1}. {stop.stationCode}
                  </span>
                  <div className="font-semibold text-[#0F172A]">{stop.stationName}</div>
                  <div className="font-mono-code text-[11px] text-[#64748B]">
                    {stop.distanceKm} km · PF {stop.platform}
                  </div>
                </div>
                <div className="font-mono-code text-right text-[11px] text-[#334155]">
                  <div>{stop.departureTime}</div>
                  {stop.haltMinutes > 0 && (
                    <div className="text-[#64748B]">{stop.haltMinutes}m halt</div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {train.classes.map((cls) => {
          const statusTone =
            cls.prediction.probability >= 75
              ? 'border-[#0D9468]/30 bg-[#ECFDF5]/60 hover:border-[#0D9468]'
              : cls.prediction.probability >= 45
                ? 'border-[#D97706]/35 bg-[#FFFBEB]/70 hover:border-[#D97706]'
                : 'border-[#DC2626]/30 bg-[#FEF2F2]/60 hover:border-[#DC2626]';

          const badgeColor =
            cls.prediction.probability >= 75
              ? 'text-[#0D9468]'
              : cls.prediction.probability >= 45
                ? 'text-[#B45309]'
                : 'text-[#DC2626]';

          const isExpanded = inspectedClass === cls.classCode;

          return (
            <div
              key={cls.classCode}
              className={`interactive-surface flex flex-col justify-between rounded-2xl border p-3.5 ${statusTone}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-code text-sm font-bold text-[#0F172A]">
                      {cls.classCode}
                    </span>
                    <span className="font-mono-code rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]">
                      {cls.quota}
                    </span>
                  </div>
                  <div className={`font-mono-code mt-1 text-sm font-bold ${badgeColor}`}>
                    {cls.displayStatus}
                  </div>
                  <div className="text-[11px] font-medium text-[#475569]">
                    {cls.prediction.label}
                  </div>
                </div>
                <ProbabilityRing probability={cls.prediction.probability} />
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/5 pt-2.5">
                <div>
                  <span className="font-mono-code text-base font-bold text-[#0F172A]">
                    ₹{cls.fare.totalFareInr.toLocaleString('en-IN')}
                  </span>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={telemetryPanelId}
                    onClick={() =>
                      setInspectedClass((prev) =>
                        prev === cls.classCode ? null : cls.classCode
                      )
                    }
                    className="mt-0.5 block min-h-8 py-1 text-[11px] font-semibold text-[#475569] underline decoration-dotted hover:text-[#0F172A] tabular-nums"
                  >
                    Why {cls.prediction.probability}%?
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <a
                    href="https://www.irctc.co.in/nget/train-search"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-surface inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#0D9468] px-3 text-xs font-bold text-white shadow-xs hover:bg-[#087451]"
                    title="Book directly on official IRCTC portal"
                  >
                    <span>Book on IRCTC</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onSelectClass(train, cls)}
                    className="interactive-surface min-h-10 rounded-xl border border-[#CBD5E1] bg-white px-2.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
                    title="Open Tatkal fast passenger assistant"
                  >
                    Tatkal Helper 📋
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {activeFactorCls && (
        <div
          id={telemetryPanelId}
          className="mt-3 rounded-2xl border border-[#E5DFD2] bg-[#0F172A] p-4 text-xs text-[#FAF8F4]"
        >
          <div className="flex items-center gap-2 font-semibold text-[#F4A261]">
            <Sparkles className="h-4 w-4" />
            <span className="tabular-nums">
              Prediction Telemetry · {activeFactorCls.classCode} ({activeFactorCls.prediction.probability}%)
            </span>
          </div>
          <ul className="mt-2 space-y-1 text-[#CBD5E1]">
            {activeFactorCls.prediction.factors.map((f) => (
              <li key={f.key} className="flex items-center gap-2">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    f.impact === 'POSITIVE'
                      ? 'bg-[#34D399]'
                      : f.impact === 'NEGATIVE'
                        ? 'bg-[#F87171]'
                        : 'bg-[#FBBF24]'
                  }`}
                />
                <span>{f.summary}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
