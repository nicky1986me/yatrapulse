import Link from 'next/link';
import type { Metadata } from 'next';
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { SiteHeader } from '@/components/layout/SiteHeader';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'YatraPulse — Precision Indian Rail & Travel Discovery',
  description:
    'Authorized-partner-ready Indian railway search, confirmation probability intelligence, PNR telemetry, and curated stays & flights.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased selection:bg-[#D94E28]/15 selection:text-[#0F172A]">
        <SiteHeader />
        <main className="mx-auto max-w-7xl px-4 pb-20 pt-5 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="no-print border-t border-[#E5DFD2] bg-[#F5F1E8]">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-[#526071] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-[#0D9468]" />
              <span>
                <strong className="text-[#0F172A]">YatraPulse Sandbox</strong> ·
                Built on an authorized-partner <code className="font-mono-code">TravelProviderAdapter</code>{' '}
                (zero scraping, zero unofficial bots).
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono-code text-[11px] text-[#64748B]">
              <Link href="/trust#about" className="font-semibold text-[#0F172A] hover:text-[#D94E28]">
                About &amp; Policies
              </Link>
              <span>·</span>
              <Link href="/trust#refunds" className="hover:text-[#0F172A]">
                Refund Rules
              </Link>
              <span>·</span>
              <span>Demo PNRs &amp; fares are synthetic for workflow verification.</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
