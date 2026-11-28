import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export default function TrustAndPoliciesPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-3xl border border-[#E5DFD2] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0F172A] text-[#0D9468]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">
              About YatraPulse, Privacy, Terms &amp; Refund Policies
            </h1>
            <p className="text-xs text-[#526071]">
              Authorized-partner-ready rail &amp; travel intelligence architecture.
            </p>
          </div>
        </div>
      </section>

      <section id="about" className="rounded-3xl border border-[#E5DFD2] bg-white p-6 text-sm text-[#334155]">
        <h2 className="text-base font-bold text-[#0F172A]">1. About YatraPulse</h2>
        <p className="mt-2 leading-relaxed">
          YatraPulse is a next-generation Indian Rail &amp; Transit booking platform built around legal
          Confirm-First itinerary intelligence (boarding extensions, class switches, 2-leg splits, and
          nearby terminal discovery), coach seat maps, station boards, and MakeMyTrip-style multimodal options.
        </p>
      </section>

      <section id="privacy" className="rounded-3xl border border-[#E5DFD2] bg-white p-6 text-sm text-[#334155]">
        <h2 className="text-base font-bold text-[#0F172A]">2. Privacy &amp; Data Protection</h2>
        <p className="mt-2 leading-relaxed">
          Passenger contact details and bookings are scoped via signed HTTP-only sessions, with automatic
          passenger PII redaction on unauthenticated cross-session PNR lookups. No unauthorized third-party
          scraping or automated credential storage is permitted.
        </p>
      </section>

      <section id="terms" className="rounded-3xl border border-[#E5DFD2] bg-white p-6 text-sm text-[#334155]">
        <h2 className="text-base font-bold text-[#0F172A]">3. Terms &amp; Partner Architecture</h2>
        <p className="mt-2 leading-relaxed">
          While running in Sandbox Mode (`TRAVEL_PROVIDER_MODE=sandbox`), all fares, running telemetry,
          and 10-digit PNRs are synthetic demonstrations with zero real charges. Production ticketing activates
          exclusively via official IRCTC B2C PSP / RSP partner credentials and verified payment gateway webhooks.
        </p>
      </section>

      <section id="refunds" className="rounded-3xl border border-[#E5DFD2] bg-white p-6 text-sm text-[#334155]">
        <h2 className="text-base font-bold text-[#0F172A]">4. Cancellation &amp; Refund Policy</h2>
        <p className="mt-2 leading-relaxed">
          Cancellations calculate per-passenger class clerks/cancellation deductions or return the full
          ticket fare (excluding platform convenience fee) when Free Cancellation Shield is active.
        </p>
        <div className="mt-4">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-xl bg-[#0F172A] px-4 text-xs font-bold text-white"
          >
            Return to Train Search
          </Link>
        </div>
      </section>
    </div>
  );
}
