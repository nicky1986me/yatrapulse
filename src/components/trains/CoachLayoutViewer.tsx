'use client';

import { useEffect, useMemo, useState } from 'react';
import { Armchair, TrainFront, Utensils } from 'lucide-react';
import type { CoachSpec, TrainCoachLayout } from '@/lib/schemas';

interface CoachLayoutViewerProps {
  layout: TrainCoachLayout;
  highlightCoach?: string;
  highlightBerth?: number;
}

const SLEEPER_8_LABELS = ['LB', 'MB', 'UB', 'LB', 'MB', 'UB', 'SL', 'SU'] as const;
const TWO_AC_6_LABELS = ['LB', 'UB', 'LB', 'UB', 'SL', 'SU'] as const;
const FIRST_AC_4_LABELS = ['LB', 'UB', 'LB', 'UB'] as const;

function coachBadgeStyle(coach: CoachSpec, isSelected: boolean): string {
  if (coach.layoutTemplateId === 'LOCO') {
    return 'bg-[#0F172A] text-[#F4A261] border-[#0F172A]';
  }
  if (coach.layoutTemplateId === 'EOG') {
    return 'bg-[#334155] text-white border-[#334155]';
  }
  if (coach.layoutTemplateId === 'PC') {
    return 'bg-[#FFF7ED] text-[#9A3412] border-[#FDBA74]';
  }
  if (isSelected) {
    return 'bg-[#D94E28] text-white border-[#D94E28] shadow-sm';
  }
  if (coach.classCode === '1A' || coach.classCode === '2A' || coach.classCode === 'EC') {
    return 'bg-[#ECFDF5] text-[#065F46] border-[#6EE7B7] hover:border-[#0D9468]';
  }
  if (coach.classCode === '3A' || coach.classCode === '3E' || coach.classCode === 'CC') {
    return 'bg-white text-[#0F172A] border-[#CBD5E1] hover:border-[#D94E28]';
  }
  return 'bg-[#FAF8F4] text-[#334155] border-[#E5DFD2] hover:border-[#D94E28]';
}

function buildBerthCells(coach: CoachSpec): Array<Array<{ num: number; label: string }>> {
  const cap = coach.seatCapacity;
  if (cap <= 0) return [];

  if (coach.layoutTemplateId === 'VB_CC_78' || coach.layoutTemplateId === 'VB_EC_52' || coach.layoutTemplateId === 'CHAIR_2S_108') {
    const perRow = coach.layoutTemplateId === 'VB_EC_52' ? 4 : 5;
    const rows: Array<Array<{ num: number; label: string }>> = [];
    for (let start = 1; start <= cap; start += perRow) {
      const row: Array<{ num: number; label: string }> = [];
      for (let offset = 0; offset < perRow && start + offset <= cap; offset += 1) {
        const isWindow = offset === 0 || offset === perRow - 1;
        const isAisle = offset === (perRow === 4 ? 1 : 2) || offset === (perRow === 4 ? 2 : 3);
        const label = isWindow ? 'WS' : isAisle ? 'AS' : 'MS';
        row.push({ num: start + offset, label });
      }
      rows.push(row);
    }
    return rows;
  }

  const cycle =
    coach.layoutTemplateId === 'LHB_1A_24'
      ? FIRST_AC_4_LABELS
      : coach.layoutTemplateId === 'LHB_2A_52'
        ? TWO_AC_6_LABELS
        : SLEEPER_8_LABELS;

  const bays: Array<Array<{ num: number; label: string }>> = [];
  for (let start = 1; start <= cap; start += cycle.length) {
    const bay: Array<{ num: number; label: string }> = [];
    for (let offset = 0; offset < cycle.length && start + offset <= cap; offset += 1) {
      bay.push({ num: start + offset, label: cycle[offset] ?? 'LB' });
    }
    bays.push(bay);
  }
  return bays;
}

export function CoachLayoutViewer({
  layout,
  highlightCoach,
  highlightBerth,
}: CoachLayoutViewerProps) {
  const passengerCoaches = useMemo(
    () => layout.coaches.filter((c) => c.seatCapacity > 0 && c.layoutTemplateId !== 'GS'),
    [layout.coaches]
  );

  const defaultCoach = useMemo(() => {
    if (highlightCoach && passengerCoaches.some((c) => c.coachCode === highlightCoach)) {
      return highlightCoach;
    }
    return passengerCoaches[0]?.coachCode ?? '';
  }, [highlightCoach, passengerCoaches]);

  const [userSelectedCode, setUserSelectedCode] = useState<string | null>(null);

  useEffect(() => {
    setUserSelectedCode(null);
  }, [layout.trainNumber, highlightCoach]);

  const selectedCode = userSelectedCode ?? defaultCoach;

  const activeCoach = useMemo(
    () =>
      passengerCoaches.find((c) => c.coachCode === selectedCode) ??
      passengerCoaches[0] ??
      null,
    [passengerCoaches, selectedCode]
  );

  const bays = useMemo(
    () => (activeCoach ? buildBerthCells(activeCoach) : []),
    [activeCoach]
  );

  const isSeatCoach =
    activeCoach?.layoutTemplateId === 'VB_CC_78' ||
    activeCoach?.layoutTemplateId === 'VB_EC_52' ||
    activeCoach?.layoutTemplateId === 'CHAIR_2S_108';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0F172A] sm:text-lg">
            Rake Sequence &amp; Coach Berth Map
          </h2>
          <p className="text-xs text-[#526071]">{layout.sourceNotice}</p>
        </div>
        <span className="font-mono-code rounded-full border border-[#E5DFD2] bg-[#FAF8F4] px-3 py-1 text-xs font-bold text-[#0F172A]">
          {layout.rakeType.replace('_', ' ')} RAKE · {layout.coaches.length} UNITS
        </span>
      </div>

      {/* Horizontal Coach Strip (Engine to Guard) */}
      <div className="overflow-x-auto rounded-2xl border border-[#E5DFD2] bg-[#FAF8F4] p-4">
        <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-[#64748B]">
          <TrainFront className="h-3.5 w-3.5 text-[#D94E28]" />
          <span>Direction of Travel (Front Locomotive → Rear Guard)</span>
        </div>
        <div className="flex min-w-max items-center gap-1.5 pb-1">
          {layout.coaches.map((coach) => {
            const clickable = coach.seatCapacity > 0 && coach.layoutTemplateId !== 'GS';
            const isSelected = activeCoach?.coachCode === coach.coachCode;
            const hasUserSeat = highlightCoach === coach.coachCode;
            return (
              <button
                key={`${coach.position}-${coach.coachCode}`}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && setUserSelectedCode(coach.coachCode)}
                className={`relative flex h-14 min-w-12 flex-col items-center justify-center rounded-xl border px-2.5 transition-all ${coachBadgeStyle(
                  coach,
                  isSelected
                )} ${clickable ? 'cursor-pointer' : 'cursor-default opacity-85'}`}
              >
                {hasUserSeat && (
                  <span className="absolute -top-2 rounded-full bg-[#0D9468] px-1.5 py-0.5 font-mono-code text-[9px] font-bold text-white">
                    YOU
                  </span>
                )}
                <span className="font-mono-code text-xs font-bold">
                  {coach.coachCode}
                </span>
                <span className="font-mono-code text-[9px] opacity-80">
                  {coach.layoutTemplateId === 'PC' ? (
                    <Utensils className="inline h-3 w-3" />
                  ) : coach.classCode ? (
                    coach.classCode
                  ) : coach.layoutTemplateId}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Coach Berth Map */}
      {activeCoach && (
        <div className="rounded-3xl border border-[#E5DFD2] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F2EDE3] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F172A] font-mono-code text-sm font-bold text-[#F4A261]">
                {activeCoach.coachCode}
              </span>
              <div>
                <div className="text-sm font-bold text-[#0F172A]">
                  Coach {activeCoach.coachCode} ({activeCoach.classCode || activeCoach.layoutTemplateId})
                </div>
                <div className="text-xs text-[#64748B]">
                  {activeCoach.seatCapacity} berths/seats · Layout {activeCoach.layoutTemplateId.replaceAll('_', ' ')}
                </div>
              </div>
            </div>

            {highlightCoach === activeCoach.coachCode && highlightBerth && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D94E28] px-3 py-1 font-mono-code text-xs font-bold text-white">
                <Armchair className="h-3.5 w-3.5" />
                Allocated Seat: #{highlightBerth}
              </span>
            )}
          </div>

          {isSeatCoach ? (
            <div className="mt-4 space-y-2 overflow-x-auto">
              {bays.map((row, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="font-mono-code w-10 shrink-0 text-[10px] font-semibold text-[#94A3B8]">
                    R{idx + 1}
                  </span>
                  <div className="flex flex-1 flex-wrap gap-1.5">
                    {row.map((cell) => {
                      const isTarget =
                        highlightCoach === activeCoach.coachCode && highlightBerth === cell.num;
                      return (
                        <div
                          key={cell.num}
                          className={`flex h-11 w-14 flex-col items-center justify-center rounded-xl border font-mono-code text-xs ${
                            isTarget
                              ? 'border-[#D94E28] bg-[#D94E28] font-bold text-white shadow-md'
                              : 'border-[#E5DFD2] bg-[#FAF8F4] text-[#0F172A]'
                          }`}
                        >
                          <span className="font-bold">{cell.num}</span>
                          <span className={`text-[9px] ${isTarget ? 'text-white/90' : 'text-[#64748B]'}`}>
                            {cell.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {bays.map((bay, bayIdx) => {
                const mainCount = bay.length > 4 && activeCoach.layoutTemplateId !== 'LHB_1A_24' ? bay.length - 2 : bay.length;
                const mainBerths = bay.slice(0, mainCount);
                const sideBerths = bay.slice(mainCount);
                return (
                  <div
                    key={bayIdx}
                    className="rounded-2xl border border-[#E5DFD2] bg-[#FAF8F4]/70 p-3"
                  >
                    <div className="font-mono-code mb-2 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      {activeCoach.layoutTemplateId === 'LHB_1A_24' ? `Cabin ${String.fromCharCode(65 + bayIdx)}` : `Bay ${bayIdx + 1}`}
                    </div>
                    <div className="flex items-stretch justify-between gap-2">
                      <div className="grid flex-1 grid-cols-3 gap-1.5">
                        {mainBerths.map((b) => {
                          const isTarget =
                            highlightCoach === activeCoach.coachCode && highlightBerth === b.num;
                          return (
                            <div
                              key={b.num}
                              className={`flex h-11 flex-col items-center justify-center rounded-lg border font-mono-code text-xs ${
                                isTarget
                                  ? 'border-[#D94E28] bg-[#D94E28] font-bold text-white shadow-sm'
                                  : 'border-[#E5DFD2] bg-white text-[#0F172A]'
                              }`}
                            >
                              <span className="font-bold">{b.num}</span>
                              <span className={`text-[9px] ${isTarget ? 'text-white/90' : 'text-[#64748B]'}`}>
                                {b.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {sideBerths.length > 0 && (
                        <div className="flex flex-col justify-between gap-1.5 border-l border-dashed border-[#CBD5E1] pl-2">
                          {sideBerths.map((b) => {
                            const isTarget =
                              highlightCoach === activeCoach.coachCode && highlightBerth === b.num;
                            return (
                              <div
                                key={b.num}
                                className={`flex h-11 w-12 flex-col items-center justify-center rounded-lg border font-mono-code text-xs ${
                                  isTarget
                                    ? 'border-[#D94E28] bg-[#D94E28] font-bold text-white shadow-sm'
                                    : 'border-[#E5DFD2] bg-[#ECFDF5]/60 text-[#065F46]'
                                }`}
                              >
                                <span className="font-bold">{b.num}</span>
                                <span className={`text-[9px] ${isTarget ? 'text-white/90' : 'text-[#0D9468]'}`}>
                                  {b.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
