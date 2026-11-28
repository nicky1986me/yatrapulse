'use client';

import { ArrowRight, GitBranch, Sparkles, Ticket } from 'lucide-react';
import type { AlternateRouteSuggestion, ClassCode } from '@/lib/schemas';
import { ProbabilityRing } from '@/components/ui/ProbabilityRing';

interface AlternateRoutesPanelProps {
  suggestions: readonly AlternateRouteSuggestion[];
  onQuickSearchLeg?: (from: string, to: string, classCode: ClassCode) => void;
  onBookAlternative?: (suggestion: AlternateRouteSuggestion) => void;
}

const KIND_LABELS: Record<AlternateRouteSuggestion['kind'], string> = {
  BOARDING_EXTEND: 'Boarding Extend · Same Train',
  CLASS_SWITCH: 'Class Upgrade',
  SPLIT_RAIL: 'Smart 2-Leg Split',
  NEARBY_TERMINAL: 'Nearby Hub',
};

export function AlternateRoutesPanel({
  suggestions,
  onQuickSearchLeg,
  onBookAlternative,
}: AlternateRoutesPanelProps) {
  if (suggestions.length === 0) return null;

  return (
    <section
      aria-label="Smart confirmation alternatives"
      className="rounded-3xl border border-[#0D9468]/30 bg-gradient-to-r from-[#ECFDF5]/90 via-[#FAF8F4] to-[#FFF7ED] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#0D9468] text-white">
            <GitBranch className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#0F172A] sm:text-base">
              Smart Confirmation Alternatives (Confirm-First Engine)
            </h2>
            <p className="text-xs text-[#475569]">
              Legal same-train boarding extensions, class upgrades, 2-leg junction splits, and nearby hubs.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#0D9468]/25 bg-white px-3 py-1 text-[11px] font-semibold text-[#0D9468] tabular-nums">
          <Sparkles className="h-3.5 w-3.5" />
          {suggestions.length} options found
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {suggestions.map((alt) => {
          const singleLeg = alt.legs.length === 1;
          return (
            <div
              key={alt.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E5DFD2] bg-white p-4 shadow-2xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`font-mono-code rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        alt.kind === 'BOARDING_EXTEND'
                          ? 'bg-[#0D9468]/15 text-[#065F46]'
                          : 'bg-[#0F172A]/5 text-[#0F172A]'
                      }`}
                    >
                      {KIND_LABELS[alt.kind]}
                    </span>
                    <h3 className="mt-1.5 text-sm font-bold text-[#0F172A]">
                      {alt.summary}
                    </h3>
                  </div>
                  <ProbabilityRing probability={alt.combinedConfirmationProbability} size={40} />
                </div>

                <div className="mt-3 space-y-1.5">
                  {alt.legs.map((leg, i) => (
                    <div
                      key={`${leg.trainNumber}-${i}`}
                      className="flex items-center justify-between rounded-xl bg-[#FAF8F4] px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#0F172A]">
                          {leg.from} → {leg.to} · {leg.classCode}
                        </div>
                        <div className="font-mono-code text-[11px] text-[#64748B]">
                          #{leg.trainNumber} · {leg.departureTime}–{leg.arrivalTime}
                        </div>
                      </div>
                      <span className="font-mono-code font-bold text-[#0D9468]">
                        {leg.displayStatus}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F2EDE3] pt-3">
                <span className="font-mono-code text-sm font-bold text-[#0F172A]">
                  ₹{alt.totalFareInr.toLocaleString('en-IN')}
                </span>
                <div className="flex items-center gap-2">
                  {onBookAlternative && (
                    <button
                      type="button"
                      onClick={() => onBookAlternative(alt)}
                      className="interactive-surface inline-flex min-h-8 items-center gap-1.5 rounded-xl bg-[#0D9468] px-3 text-xs font-bold text-white hover:bg-[#087451]"
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      <span>{singleLeg ? 'Book Confirmed' : 'Book 2-Leg Split'}</span>
                    </button>
                  )}
                  {!singleLeg &&
                    onQuickSearchLeg &&
                    alt.legs[0] && (
                      <button
                        type="button"
                        onClick={() =>
                          onQuickSearchLeg(
                            alt.legs[0]!.from,
                            alt.legs[0]!.to,
                            alt.legs[0]!.classCode
                          )
                        }
                        className="inline-flex min-h-8 items-center gap-1 text-xs font-bold text-[#D94E28] hover:underline"
                      >
                        <span>Inspect Leg 1</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
