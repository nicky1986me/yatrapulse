'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Building2,
  Compass,
  Radar,
  Radio,
  ShieldCheck,
  TrainFront,
  X,
  CheckCircle2,
  ExternalLink,
  Server,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Trains', icon: TrainFront },
  { href: '/running-status', label: 'Spot Train', icon: Radio },
  { href: '/stations', label: 'Stations', icon: Building2 },
  { href: '/pnr', label: 'PNR Radar', icon: Radar },
  { href: '/explore', label: 'Explore', icon: Compass },
  { href: '/bookings', label: 'My Trips', icon: Briefcase },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [showAdapterModal, setShowAdapterModal] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!showAdapterModal) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAdapterModal(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAdapterModal]);

  const closeModal = () => {
    setShowAdapterModal(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <header className="no-print sticky top-0 z-40 border-b border-[#E5DFD2] bg-[#FAF8F4]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex min-h-11 items-center gap-2.5 rounded-xl pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F172A] text-[#FAF8F4] shadow-sm">
              <TrainFront className="h-5 w-5 text-[#F4A261]" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-base font-bold tracking-tight text-[#0F172A]">
                Yatra<span className="text-[#D94E28]">Pulse</span>
              </span>
              <span className="font-mono-code text-[10px] uppercase tracking-widest text-[#64748B]">
                Rail &amp; Transit OS
              </span>
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-2xl border border-[#E5DFD2] bg-white p-1 shadow-xs lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`interactive-surface flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold xl:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] ${
                    isActive
                      ? 'bg-[#0F172A] text-[#FAF8F4] shadow-xs'
                      : 'text-[#475569] hover:bg-[#F2EDE3] hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href="https://www.irctc.co.in/nget/train-search"
              target="_blank"
              rel="noopener noreferrer"
              className="interactive-surface inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#0D9468] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#087451] focus-visible:outline-none"
              title="Open Official Indian Railways IRCTC Portal"
            >
              <span>IRCTC Official</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              ref={triggerRef}
              type="button"
              onClick={() => setShowAdapterModal(true)}
              className="interactive-surface flex min-h-10 items-center gap-2 rounded-xl border border-[#E5DFD2] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] shadow-xs hover:border-[#D94E28]/50 hover:bg-[#FFF9F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
            >
              <span className="h-2 w-2 rounded-full bg-[#0D9468]" />
              <span className="hidden sm:inline">Direct Mode ·</span>
              <span className="font-mono-code text-[11px] text-[#0D9468]">IRCTC Ready</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-1 overflow-x-auto border-t border-[#E5DFD2] bg-white px-2 py-1.5 lg:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-10 shrink-0 flex-1 flex-col items-center justify-center rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  isActive ? 'text-[#D94E28]' : 'text-[#526071]'
                }`}
              >
                <Icon className="mb-0.5 h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      {showAdapterModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="adapter-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="w-full max-w-lg rounded-3xl border border-[#E5DFD2] bg-[#FAF8F4] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0F172A] text-[#FAF8F4]">
                  <ShieldCheck className="h-5 w-5 text-[#0D9468]" />
                </span>
                <div>
                  <h2 id="adapter-modal-title" className="text-lg font-bold text-[#0F172A]">
                    Authorized Partner Architecture
                  </h2>
                  <p className="text-xs text-[#526071]">
                    Hexagonal TravelProviderAdapter · Compliant by Design
                  </p>
                </div>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Close dialog"
                onClick={closeModal}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5DFD2] bg-white text-[#475569] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-sm text-[#334155]">
              <div className="rounded-2xl border border-[#E5DFD2] bg-white p-4">
                <div className="flex items-center gap-2 font-semibold text-[#0F172A]">
                  <Server className="h-4 w-4 text-[#D94E28]" />
                  <span>Current Mode: Local Sandbox Engine</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#526071]">
                  Trains, fares, confirmation probabilities, and 10-digit PNRs run deterministically
                  inside <code className="font-mono-code">SandboxRailProvider</code> with server-side
                  fare calculation and session-bound bookings.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E5DFD2] bg-white p-4">
                <div className="flex items-center gap-2 font-semibold text-[#0F172A]">
                  <CheckCircle2 className="h-4 w-4 text-[#0D9468]" />
                  <span>Production Upgrade Path (IRCTC B2C PSP / RSP)</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#526071]">
                  To connect live inventory legally, configure official IRCTC Principal Service
                  Provider (PSP) credentials in <code className="font-mono-code">.env</code> and switch{' '}
                  <code className="font-mono-code">TRAVEL_PROVIDER_MODE=irctc_psp</code>. Zero
                  scraping or automated bypasses exist in this codebase.
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={closeModal}
                className="interactive-surface min-h-10 rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white hover:bg-[#1E293B]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
