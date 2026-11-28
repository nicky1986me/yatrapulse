'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  Armchair,
  Check,
  ClipboardCopy,
  ExternalLink,
  Plus,
  ShieldCheck,
  Sparkles,
  TrainFront,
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

interface BookingDrawerProps {
  train: TrainService;
  selectedClass: ClassAvailability;
  journeyDate: string;
  quota: QuotaCode;
  boardingStationCode?: string;
  onClose: () => void;
  onBooked?: (booking: BookingRecord) => void;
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
}: BookingDrawerProps) {
  const formId = useId();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const maxPassengers = quota === 'SS' ? 2 : quota === 'TQ' || quota === 'PT' ? 4 : 6;
  const [passengers, setPassengers] = useState<DraftPassenger[]>([
    {
      clientKey: createClientId(),
      name: '',
      age: quota === 'SS' ? '62' : '28',
      gender: quota === 'LD' ? 'F' : 'M',
      berthPreference: 'LB',
    },
  ]);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const updatePassenger = (clientKey: string, patch: Partial<DraftPassenger>) => {
    setPassengers((prev) =>
      prev.map((item) => (item.clientKey === clientKey ? { ...item, ...patch } : item))
    );
  };

  const addPassenger = () => {
    if (passengers.length >= maxPassengers) return;
    setPassengers((prev) => [
      ...prev,
      {
        clientKey: createClientId(),
        name: '',
        age: '28',
        gender: 'M',
        berthPreference: 'NONE',
      },
    ]);
  };

  const removePassenger = (clientKey: string) => {
    if (passengers.length <= 1) return;
    setPassengers((prev) => prev.filter((item) => item.clientKey !== clientKey));
  };

  const handleCopyPassengerList = async () => {
    const validPax = passengers.filter((p) => p.name.trim().length > 0);
    if (validPax.length === 0) {
      setNotice('Please enter at least one passenger name first.');
      return;
    }

    const formatted = validPax
      .map(
        (p, idx) =>
          `Passenger ${idx + 1}: ${p.name.trim()} | Age: ${p.age} | Gender: ${p.gender} | Berth: ${p.berthPreference}`
      )
      .join('\n');

    const copyText = `Train: ${train.trainNumber} - ${train.trainName}\nRoute: ${train.origin.code} to ${train.destination.code}\nDate: ${journeyDate} | Class: ${selectedClass.classCode} | Quota: ${quota}\n\n${formatted}`;

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      setNotice('Copied! Open IRCTC and quickly fill details before Tatkal seats fill!');
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setNotice('Clipboard access denied. Please copy manually.');
    }
  };

  const irctcSearchUrl = 'https://www.irctc.co.in/nget/train-search';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/70 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="irctc-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E5DFD2] bg-[#0F172A] p-5 text-white">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0D9468]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#34D399]">
                <ShieldCheck className="h-3 w-3" />
                OFFICIAL IRCTC DIRECT BOOKING
              </span>
              <span className="font-mono-code rounded bg-white/10 px-2 py-0.5 text-xs text-[#F4A261]">
                Quota: {quota}
              </span>
            </div>
            <h2 id="irctc-drawer-title" className="mt-1.5 text-lg font-bold text-white sm:text-xl">
              #{train.trainNumber} · {train.trainName}
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              {train.origin.name} ({train.origin.code}) → {train.destination.name} ({train.destination.code}) ·{' '}
              <span className="text-white">{journeyDate}</span> · Class{' '}
              <span className="font-bold text-[#F4A261]">{selectedClass.classCode}</span>
              {boardingStationCode && boardingStationCode !== train.origin.code && (
                <span className="ml-1 text-[#34D399]">· Boarding: {boardingStationCode}</span>
              )}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close booking assistant"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm text-[#0F172A]">
          {/* Direct IRCTC Action Banner */}
          <div className="rounded-2xl border-2 border-[#0D9468] bg-[#ECFDF5] p-4 text-[#065F46]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-1.5 font-bold text-[#065F46]">
                  <TrainFront className="h-4 w-4" />
                  <span>Book Real Ticket on Official IRCTC Portal</span>
                </div>
                <p className="mt-0.5 text-xs text-[#047857]">
                  Real seat numbers, official PNR, and government-verified tickets are generated directly on IRCTC with zero convenience markup.
                </p>
              </div>
              <a
                href={irctcSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0D9468] px-5 py-2.5 font-bold text-white shadow-md transition-all hover:bg-[#087451] hover:shadow-lg focus:outline-none"
              >
                <span>Launch IRCTC ↗</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Tatkal & Fast Booking Assistant Tool */}
          <div className="rounded-2xl border border-[#E5DFD2] bg-[#FAF8F4] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD2] pb-3">
              <div>
                <h3 className="font-bold text-[#0F172A] flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-[#D94E28]" />
                  <span>Tatkal Fast-Fill Passenger Master List</span>
                </h3>
                <p className="text-xs text-[#64748B]">
                  Pre-fill passenger details beforehand. 1-click copy during Tatkal rush (10 AM AC / 11 AM Sleeper) saves 2+ minutes!
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyPassengerList}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F172A] bg-[#0F172A] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#D94E28]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#34D399]" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied to Clipboard!' : 'Copy Passenger Details'}</span>
              </button>
            </div>

            {notice && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#0F172A] px-3 py-2 text-xs text-white">
                <AlertCircle className="h-3.5 w-3.5 text-[#F4A261] shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            {/* Passenger input list */}
            <div className="mt-3 space-y-3">
              {passengers.map((pax, idx) => {
                const rowPrefix = `${formId}-pax-${idx}`;
                return (
                  <div
                    key={pax.clientKey}
                    className="rounded-xl border border-[#E5DFD2] bg-white p-3 shadow-2xs"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-mono-code text-xs font-bold text-[#0F172A]">
                        Passenger #{idx + 1}
                      </span>
                      {passengers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removePassenger(pax.clientKey)}
                          className="text-xs text-[#DC2626] hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <label htmlFor={`${rowPrefix}-name`} className="block text-[11px] font-semibold text-[#64748B]">
                          Full Name (as per Govt ID)
                        </label>
                        <input
                          id={`${rowPrefix}-name`}
                          type="text"
                          value={pax.name}
                          onChange={(e) => updatePassenger(pax.clientKey, { name: e.target.value })}
                          placeholder="e.g. Ramesh Kumar"
                          className="mt-1 w-full rounded-lg border border-[#E5DFD2] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#0F172A] focus:border-[#0F172A] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor={`${rowPrefix}-age`} className="block text-[11px] font-semibold text-[#64748B]">
                          Age
                        </label>
                        <input
                          id={`${rowPrefix}-age`}
                          type="number"
                          min={1}
                          max={120}
                          value={pax.age}
                          onChange={(e) => updatePassenger(pax.clientKey, { age: e.target.value })}
                          className="font-mono-code mt-1 w-full rounded-lg border border-[#E5DFD2] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#0F172A] focus:border-[#0F172A] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor={`${rowPrefix}-gender`} className="block text-[11px] font-semibold text-[#64748B]">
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
                          className="mt-1 w-full rounded-lg border border-[#E5DFD2] bg-[#FAF8F4] px-2 py-1.5 text-xs text-[#0F172A] focus:border-[#0F172A] focus:bg-white focus:outline-none"
                        >
                          <option value="M">Male</option>
                          <option value="F">Female</option>
                          <option value="T">Transgender</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <label htmlFor={`${rowPrefix}-berth`} className="block text-[11px] font-semibold text-[#64748B]">
                          Berth Choice
                        </label>
                        <select
                          id={`${rowPrefix}-berth`}
                          value={pax.berthPreference}
                          onChange={(e) =>
                            updatePassenger(pax.clientKey, {
                              berthPreference: e.target.value as BerthPreference,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-[#E5DFD2] bg-[#FAF8F4] px-2 py-1.5 text-xs text-[#0F172A] focus:border-[#0F172A] focus:bg-white focus:outline-none"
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

              {passengers.length < maxPassengers && (
                <button
                  type="button"
                  onClick={addPassenger}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0F172A]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Another Passenger ({passengers.length}/{maxPassengers})
                </button>
              )}
            </div>
          </div>

          {/* Important Timings Guide */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] p-3 text-xs">
              <div className="font-bold text-[#0F172A]">🕒 IRCTC Tatkal Timings</div>
              <ul className="mt-1.5 space-y-1 text-[#475569]">
                <li>• <strong>10:00 AM IST</strong>: AC Classes (1A, 2A, 3A, 3E, CC, EC)</li>
                <li>• <strong>11:00 AM IST</strong>: Non-AC Classes (SL, 2S)</li>
                <li>• Max 4 passengers per PNR in Tatkal quota</li>
              </ul>
            </div>
            <div className="rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] p-3 text-xs">
              <div className="font-bold text-[#0F172A]">🔍 Real Vacancy & Charts</div>
              <ul className="mt-1.5 space-y-1 text-[#475569]">
                <li>• First chart prepared 4 hours before departure</li>
                <li>• Second chart 30 mins before departure</li>
                <li>
                  • Check real empty seats on{' '}
                  <a
                    href="https://www.irctc.co.in/online-charts/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#0D9468] underline"
                  >
                    IRCTC Online Charts ↗
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5DFD2] bg-[#FAF8F4] p-4">
          <div className="text-xs text-[#64748B]">
            Official Indian Railways IRCTC Integration
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-bold text-[#475569] hover:bg-[#F1F5F9]"
            >
              Close
            </button>
            <a
              href={irctcSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-5 py-2 text-xs font-bold text-white hover:bg-[#D94E28]"
            >
              <span>Continue on IRCTC ↗</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
