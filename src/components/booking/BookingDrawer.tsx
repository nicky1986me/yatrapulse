'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Armchair,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BerthPreference,
  BookingRecord,
  ClassAvailability,
  QuotaCode,
  TrainService,
} from '@/lib/schemas';
import { calculateFareBreakdown } from '@/lib/domain/fare-calculator';

interface BookingDrawerProps {
  train: TrainService;
  selectedClass: ClassAvailability;
  journeyDate: string;
  quota: QuotaCode;
  boardingStationCode?: string;
  onClose: () => void;
  onBooked: (booking: BookingRecord) => void;
}

interface DraftPassenger {
  clientKey: string;
  name: string;
  age: string;
  gender: 'M' | 'F' | 'T';
  berthPreference: BerthPreference;
}

const BERTH_OPTIONS: Array<{ code: BerthPreference; label: string }> = [
  { code: 'NONE', label: 'No Preference' },
  { code: 'LB', label: 'Lower Berth' },
  { code: 'MB', label: 'Middle Berth' },
  { code: 'UB', label: 'Upper Berth' },
  { code: 'SL', label: 'Side Lower' },
  { code: 'SU', label: 'Side Upper' },
  { code: 'WS', label: 'Window Seat' },
];

function createClientId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function BookingDrawer({
  train,
  selectedClass,
  journeyDate,
  quota,
  boardingStationCode,
  onClose,
  onBooked,
}: BookingDrawerProps) {
  const formId = useId();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const idempotencyKeyRef = useRef<string>(
    `web-${train.trainNumber}-${journeyDate}-${createClientId().slice(0, 12)}`
  );

  const maxPassengers =
    quota === 'SS' ? 2 : quota === 'TQ' || quota === 'PT' ? 4 : 6;
  const [passengers, setPassengers] = useState<DraftPassenger[]>(() => [
    {
      clientKey: createClientId(),
      name: '',
      age: quota === 'SS' ? '62' : '28',
      gender: quota === 'LD' ? 'F' : 'M',
      berthPreference: 'LB',
    },
  ]);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [irctcUserId, setIrctcUserId] = useState('');
  const [freeCancellation, setFreeCancellation] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const liveFare = useMemo(
    () =>
      calculateFareBreakdown({
        baseFarePerPax: selectedClass.fare.baseFarePerPax,
        trainType: train.trainType,
        classCode: selectedClass.classCode,
        quota,
        passengerCount: passengers.length,
        freeCancellation,
      }),
    [selectedClass, train.trainType, quota, passengers.length, freeCancellation]
  );

  const updatePassenger = (clientKey: string, patch: Partial<DraftPassenger>) => {
    setPassengers((prev) =>
      prev.map((item) => (item.clientKey === clientKey ? { ...item, ...patch } : item))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Client-side validation: ensure passenger name, email, and 10-digit mobile are filled
    const invalidPax = passengers.find((p) => !p.name.trim() || p.name.trim().length < 2);
    if (invalidPax) {
      setErrorMsg('Please enter a valid passenger name (at least 2 characters).');
      return;
    }
    if (!contactEmail.trim() || !contactEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address for e-ticket delivery.');
      return;
    }
    const cleanPhone = contactPhone.trim().replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number (starts with 6-9).');
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        trainNumber: train.trainNumber,
        from: train.origin.code,
        to: train.destination.code,
        ...(boardingStationCode ? { boardingStationCode } : {}),
        journeyDate,
        classCode: selectedClass.classCode,
        quota,
        passengers: passengers.map((p) => ({
          name: p.name.trim(),
          age: Number(p.age),
          gender: p.gender,
          berthPreference: p.berthPreference,
        })),
        contactEmail: contactEmail.trim(),
        contactPhone: cleanPhone,
        irctcUserId: irctcUserId.trim() || undefined,
        freeCancellation,
        quotedTotalFareInr: liveFare.totalFareInr,
      };

      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'idempotency-key': idempotencyKeyRef.current,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        const firstDetail = json?.error?.details?.[0]?.message;
        setErrorMsg(firstDetail || json?.error?.message || 'Unable to complete booking');
        setSubmitting(false);
        return;
      }

      onBooked(json.data as BookingRecord);
    } catch {
      setErrorMsg('Network error while creating sandbox booking.');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-[#FAF8F4] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5DFD2] bg-white px-6 py-4">
          <div>
            <span className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-[#D94E28]">
              Sandbox Partner Checkout · {selectedClass.classCode} ({selectedClass.displayStatus})
            </span>
            <h2 id="checkout-drawer-title" className="text-lg font-bold text-[#0F172A]">
              {train.trainNumber} · {train.trainName}
            </h2>
            <p className="text-xs text-[#64748B]">
              {train.origin.code} ({train.departureTime}) → {train.destination.code} ({train.arrivalTime}) · {journeyDate}
              {boardingStationCode && boardingStationCode !== train.origin.code && (
                <span className="ml-2 inline-flex rounded-md bg-[#0D9468]/15 px-2 py-0.5 font-mono-code font-bold text-[#065F46]">
                  Boarding at {boardingStationCode}
                </span>
              )}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] text-[#475569] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-6 p-6">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-[#DC2626]/30 bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {(quota === 'LD' || quota === 'SS') && (
            <div className="rounded-2xl border border-[#0D9468]/30 bg-[#ECFDF5] p-3.5 text-xs font-medium text-[#065F46]">
              {quota === 'LD'
                ? 'Ladies Quota (LD): Eligible for female passengers or children aged 12 and under.'
                : 'Senior Citizen Quota (SS): Up to 2 passengers — males aged 60+ or females aged 45+.'}
            </div>
          )}

          {/* Interactive Berth Visualizer */}
          <div className="rounded-2xl border border-[#E5DFD2] bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                <Armchair className="h-4 w-4 text-[#D94E28]" />
                <span>Primary Coach Bay Visualizer (Passenger 1)</span>
              </div>
              <span className="font-mono-code text-[11px] text-[#64748B]">
                Tap berth to set preference
              </span>
            </div>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {(['LB', 'MB', 'UB', 'SL', 'SU'] as BerthPreference[]).map((berth) => {
                const primaryKey = passengers[0]?.clientKey;
                const selected = passengers[0]?.berthPreference === berth;
                return (
                  <button
                    key={berth}
                    type="button"
                    onClick={() => {
                      if (primaryKey) updatePassenger(primaryKey, { berthPreference: berth });
                    }}
                    className={`interactive-surface flex min-h-11 flex-col items-center justify-center rounded-xl border px-2 py-2 text-xs font-semibold ${
                      selected
                        ? 'border-[#D94E28] bg-[#D94E28] text-white shadow-xs'
                        : 'border-[#E5DFD2] bg-[#FAF8F4] text-[#0F172A] hover:border-[#D94E28]/50'
                    }`}
                  >
                    <span className="font-mono-code font-bold">{berth}</span>
                    <span className={`text-[10px] ${selected ? 'text-white/90' : 'text-[#64748B]'}`}>
                      {berth === 'LB'
                        ? 'Lower'
                        : berth === 'MB'
                          ? 'Middle'
                          : berth === 'UB'
                            ? 'Upper'
                            : berth === 'SL'
                              ? 'Side L'
                              : 'Side U'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Passengers List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F172A]">
                Traveller Details ({passengers.length}/{maxPassengers})
              </h3>
              {passengers.length < maxPassengers && (
                <button
                  type="button"
                  onClick={() =>
                    setPassengers((prev) => [
                      ...prev,
                      {
                        clientKey: createClientId(),
                        name: '',
                        age: '26',
                        gender: 'F',
                        berthPreference: 'NONE',
                      },
                    ])
                  }
                  className="interactive-surface inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E5DFD2] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:border-[#D94E28]"
                >
                  <Plus className="h-3.5 w-3.5 text-[#D94E28]" />
                  Add Passenger
                </button>
              )}
            </div>

            {passengers.map((pax, index) => {
              const rowPrefix = `${formId}-pax-${pax.clientKey}`;
              return (
                <div
                  key={pax.clientKey}
                  className="rounded-2xl border border-[#E5DFD2] bg-white p-4 shadow-2xs"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono-code text-xs font-bold text-[#475569]">
                      PASSENGER {index + 1}
                    </span>
                    {passengers.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setPassengers((prev) =>
                            prev.filter((item) => item.clientKey !== pax.clientKey)
                          )
                        }
                        className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-[#DC2626] hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <label
                        htmlFor={`${rowPrefix}-name`}
                        className="block text-[11px] font-semibold text-[#526071]"
                      >
                        Full Name (as per ID) *
                      </label>
                      <input
                        id={`${rowPrefix}-name`}
                        type="text"
                        required
                        minLength={2}
                        value={pax.name}
                        onChange={(e) =>
                          updatePassenger(pax.clientKey, { name: e.target.value })
                        }
                        placeholder="e.g. Aarav Sharma (min 2 chars)"
                        className="mt-1 w-full rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-3 py-2 text-sm text-[#0F172A] focus:border-[#D94E28] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`${rowPrefix}-age`}
                        className="block text-[11px] font-semibold text-[#526071]"
                      >
                        Age
                      </label>
                      <input
                        id={`${rowPrefix}-age`}
                        type="number"
                        min={1}
                        max={125}
                        required
                        value={pax.age}
                        onChange={(e) =>
                          updatePassenger(pax.clientKey, { age: e.target.value })
                        }
                        className="font-mono-code mt-1 w-full rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-3 py-2 text-sm text-[#0F172A] focus:border-[#D94E28] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`${rowPrefix}-gender`}
                        className="block text-[11px] font-semibold text-[#526071]"
                      >
                        Gender
                      </label>
                      <select
                        id={`${rowPrefix}-gender`}
                        value={pax.gender}
                        onChange={(e) =>
                          updatePassenger(pax.clientKey, {
                            gender: e.target.value as 'M' | 'F' | 'T',
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-2.5 py-2 text-sm text-[#0F172A] focus:border-[#D94E28] focus:bg-white focus:outline-none"
                      >
                        <option value="M">Male</option>
                        <option value="F">Female</option>
                        <option value="T">Other</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label
                        htmlFor={`${rowPrefix}-berth`}
                        className="block text-[11px] font-semibold text-[#526071]"
                      >
                        Berth
                      </label>
                      <select
                        id={`${rowPrefix}-berth`}
                        value={pax.berthPreference}
                        onChange={(e) =>
                          updatePassenger(pax.clientKey, {
                            berthPreference: e.target.value as BerthPreference,
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-2.5 py-2 text-sm text-[#0F172A] focus:border-[#D94E28] focus:bg-white focus:outline-none"
                      >
                        {BERTH_OPTIONS.map((opt) => (
                          <option key={opt.code} value={opt.code}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Partner ID + Contact Details */}
          <div className="rounded-2xl border border-[#E5DFD2] bg-white p-4">
            <h3 className="text-sm font-bold text-[#0F172A]">
              Contact &amp; Partner Account Verification
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor={`${formId}-irctc-id`}
                  className="block text-[11px] font-semibold text-[#526071]"
                >
                  IRCTC / Partner User ID
                </label>
                <input
                  id={`${formId}-irctc-id`}
                  type="text"
                  value={irctcUserId}
                  onChange={(e) => setIrctcUserId(e.target.value)}
                  className="font-mono-code mt-1 w-full rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-3 py-2 text-sm text-[#0F172A] focus:border-[#D94E28] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor={`${formId}-email`}
                  className="block text-[11px] font-semibold text-[#526071]"
                >
                  Email for E-Ticket
                </label>
                <input
                  id={`${formId}-email`}
                  type="email"
                  required
                  placeholder="aapka@email.com"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-3 py-2 text-sm text-[#0F172A] focus:border-[#D94E28] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor={`${formId}-phone`}
                  className="block text-[11px] font-semibold text-[#526071]"
                >
                  Mobile (10 digits)
                </label>
                <input
                  id={`${formId}-phone`}
                  type="tel"
                  required
                  pattern="[6-9][0-9]{9}"
                  placeholder="10-digit mobile (6xxxxxxxxx)"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="font-mono-code mt-1 w-full rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-3 py-2 text-sm text-[#0F172A] focus:border-[#D94E28] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-[#0D9468]/30 bg-[#ECFDF5]/60 p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9468]" />
              <div>
                <div className="text-sm font-bold text-[#0F172A]">
                  Zero-Fee Cancellation Shield
                </div>
                <p className="text-xs text-[#475569]">
                  Get 100% ticket fare refund on cancellation before chart prep (only ₹99/passenger).
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={freeCancellation}
              onChange={(e) => setFreeCancellation(e.target.checked)}
              className="mt-1 h-5 w-5 accent-[#0D9468]"
            />
          </label>

          {/* Authoritative Fare Breakdown */}
          <div className="rounded-2xl border border-[#E5DFD2] bg-[#0F172A] p-5 text-[#FAF8F4]">
            <h3 className="font-mono-code text-[11px] uppercase tracking-wider text-[#94A3B8]">
              Server-Verified Fare Breakdown
            </h3>
            <div className="mt-3 space-y-1.5 text-xs text-[#CBD5E1]">
              <div className="flex justify-between">
                <span>
                  Base Fare + Reservation + Superfast ({liveFare.passengerCount} pax)
                </span>
                <span className="font-mono-code">
                  ₹
                  {(
                    (liveFare.baseFarePerPax +
                      liveFare.reservationChargePerPax +
                      liveFare.superfastChargePerPax) *
                    liveFare.passengerCount
                  ).toLocaleString('en-IN')}
                </span>
              </div>
              {liveFare.tatkalChargePerPax > 0 && (
                <div className="flex justify-between">
                  <span>Tatkal Surcharge</span>
                  <span className="font-mono-code">
                    ₹{(liveFare.tatkalChargePerPax * liveFare.passengerCount).toLocaleString('en-IN')}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>GST (5% AC Classes)</span>
                <span className="font-mono-code">
                  ₹{(liveFare.gstPerPax * liveFare.passengerCount).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Partner Convenience Fee</span>
                <span className="font-mono-code">₹{liveFare.convenienceFeeTotal}</span>
              </div>
              {liveFare.cancellationShieldTotal > 0 && (
                <div className="flex justify-between text-[#34D399]">
                  <span>Cancellation Shield</span>
                  <span className="font-mono-code">₹{liveFare.cancellationShieldTotal}</span>
                </div>
              )}
              <div className="mt-2 flex items-center justify-between border-t border-white/15 pt-2.5 text-base font-bold text-white">
                <span>Total Payable (Sandbox)</span>
                <span className="font-mono-code text-xl text-[#F4A261]">
                  ₹{liveFare.totalFareInr.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="interactive-surface mt-4 flex min-h-12 w-full items-center justify-center rounded-xl bg-[#D94E28] px-5 text-sm font-bold text-white shadow-md hover:bg-[#BD3F1D] disabled:opacity-60"
            >
              {submitting ? 'Generating Sandbox PNR...' : 'Confirm & Issue Digital E-Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
