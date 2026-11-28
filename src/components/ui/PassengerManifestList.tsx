'use client';

import type { Passenger } from '@/lib/schemas';

interface PassengerManifestListProps {
  passengers: readonly Passenger[];
  showBookedStatus?: boolean;
}

function statusPillClasses(statusText: string): string {
  if (statusText.startsWith('CNF')) return 'bg-[#0D9468]/10 text-[#0D9468]';
  if (statusText.startsWith('RAC')) return 'bg-[#D97706]/10 text-[#B45309]';
  return 'bg-[#DC2626]/10 text-[#DC2626]';
}

function seatInfo(pax: Passenger): string | null {
  if (pax.coach && pax.berthNumber) {
    return `Coach ${pax.coach} · Berth ${pax.berthNumber}${pax.berthType ? ` (${pax.berthType})` : ''}`;
  }
  if (pax.currentStatus.startsWith('RAC')) {
    return 'Side berth shared — seat assigned after chart prep';
  }
  if (pax.currentStatus.startsWith('WL') || pax.currentStatus.startsWith('GNWL') || pax.currentStatus.startsWith('PQWL')) {
    return 'Waitlisted — seat assigned if confirmed';
  }
  return null;
}

export function PassengerManifestList({
  passengers,
  showBookedStatus = false,
}: PassengerManifestListProps) {
  return (
    <div className="divide-y divide-[#F2EDE3] rounded-2xl border border-[#E5DFD2]">
      {passengers.map((pax, idx) => {
        const seat = seatInfo(pax);
        return (
          <div
            key={pax.id}
            className="px-4 py-2.5 text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-semibold text-[#0F172A]">
                  {idx + 1}. {pax.name}
                </span>
                <span className="ml-2 text-xs text-[#64748B] tabular-nums">
                  {pax.age} yrs · {pax.gender === 'M' ? 'Male' : pax.gender === 'F' ? 'Female' : 'Other'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                {showBookedStatus && (
                  <span className="font-mono-code text-xs text-[#64748B]">
                    Booked: {pax.bookingStatus}
                  </span>
                )}
                <span
                  className={`font-mono-code rounded-lg px-2.5 py-1 text-xs font-bold ${statusPillClasses(pax.currentStatus)}`}
                >
                  {pax.currentStatus}
                </span>
              </div>
            </div>
            {seat && (
              <p className={`mt-1 font-mono-code text-[11px] ${pax.coach && pax.berthNumber ? 'text-[#0D9468] font-semibold' : 'text-[#94A3B8]'}`}>
                {seat}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
