'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Building2, CheckCircle2, MapPin, Plane, Star } from 'lucide-react';
import type { FlightOption, HotelOption } from '@/lib/schemas';

export default function ExplorePage() {
  const [kind, setKind] = useState<'all' | 'flights' | 'hotels'>('all');
  const [city, setCity] = useState('');
  const [sortBy, setSortBy] = useState<'price' | 'rating' | 'distance'>('price');
  const [flights, setFlights] = useState<FlightOption[]>([]);
  const [hotels, setHotels] = useState<HotelOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reservedToast, setReservedToast] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const loadExplore = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({ kind, sortBy });
      if (city.trim()) params.set('city', city.trim());
      const res = await fetch(`/api/explore?${params.toString()}`, {
        signal: controller.signal,
      });
      const json = await res.json();
      if (controller.signal.aborted) return;

      if (!res.ok) {
        setErrorMsg(json?.error?.message || 'Unable to load travel options.');
        setFlights([]);
        setHotels([]);
        return;
      }

      setFlights(json?.data?.flights || []);
      setHotels(json?.data?.hotels || []);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setErrorMsg('Network error while loading Flights & Stays.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [kind, sortBy, city]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadExplore();
    }, 180);
    return () => {
      clearTimeout(timer);
      controllerRef.current?.abort();
    };
  }, [loadExplore]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#E5DFD2] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[#D94E28]">
              Multi-Modal MakeMyTrip Companion
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-[#0F172A]">
              Backup Flights &amp; Rail-Adjacent Boutique Stays
            </h1>
            <p className="mt-1 text-xs text-[#526071]">
              When trains are tight or you need a flexible check-in suite near the station concourse.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'flights', 'hotels'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setKind(tab)}
                className={`interactive-surface min-h-10 rounded-xl px-4 text-xs font-bold capitalize ${
                  kind === tab
                    ? 'bg-[#0F172A] text-white'
                    : 'border border-[#E5DFD2] bg-[#FAF8F4] text-[#0F172A]'
                }`}
              >
                {tab === 'all' ? 'All Options' : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <input
            type="text"
            maxLength={40}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-label="Filter flights and stays by city"
            placeholder="Filter by city (Mumbai, Delhi, Varanasi, Jaipur)..."
            className="min-w-[220px] flex-1 rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#D94E28] focus:bg-white focus:outline-none"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'price' | 'rating' | 'distance')}
            aria-label="Sort explore results"
            className="rounded-xl border border-[#E5DFD2] bg-[#FAF8F4] px-3.5 py-2 text-sm font-semibold text-[#0F172A]"
          >
            <option value="price">Sort: Lowest Price</option>
            <option value="rating">Sort: Guest Rating</option>
            <option value="distance">Sort: Nearest to Station</option>
          </select>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-[#DC2626]/30 bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {reservedToast && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#0D9468]/30 bg-[#ECFDF5] p-4 text-sm font-semibold text-[#065F46]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{reservedToast}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Loading curated travel options...</div>
      ) : (
        <div className="space-y-8">
          {flights.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Plane className="h-5 w-5 text-[#D94E28]" />
                <h2 className="text-lg font-bold text-[#0F172A]">Domestic Backup Flights</h2>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {flights.map((flt) => (
                  <article
                    key={flt.id}
                    className="flex flex-col justify-between rounded-3xl border border-[#E5DFD2] bg-white p-5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono-code rounded-lg bg-[#0F172A] px-2.5 py-1 text-xs font-bold text-[#F4A261]">
                          {flt.flightNumber}
                        </span>
                        <h3 className="mt-2 text-base font-bold text-[#0F172A]">
                          {flt.originCity} ({flt.originAirport}) → {flt.destinationCity} ({flt.destinationAirport})
                        </h3>
                        <p className="font-mono-code mt-0.5 text-xs text-[#526071]">
                          {flt.departureTime} – {flt.arrivalTime} · {Math.floor(flt.durationMinutes / 60)}h{' '}
                          {flt.durationMinutes % 60}m · Non-stop
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="font-mono-code text-xl font-bold text-[#0F172A]">
                          ₹{flt.fareInr.toLocaleString('en-IN')}
                        </div>
                        <div className="tabular-nums text-[11px] font-semibold text-[#D94E28]">
                          {flt.seatsLeft} seats left
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#F2EDE3] pt-3 text-xs">
                      <span className="text-[#475569]">
                        Connects near <strong className="font-mono-code">{flt.nearRailHubCode}</strong> rail hub ·{' '}
                        {flt.refundable ? 'Refundable' : 'Saver Fare'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setReservedToast(
                            `Sandbox Hold created for ${flt.airlineName} ${flt.flightNumber} (${flt.originAirport}→${flt.destinationAirport}).`
                          )
                        }
                        className="interactive-surface min-h-10 rounded-xl bg-[#0F172A] px-4 font-bold text-white hover:bg-[#D94E28]"
                      >
                        Hold Fare
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {hotels.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-[#0D9468]" />
                <h2 className="text-lg font-bold text-[#0F172A]">Rail-Adjacent Boutique Stays</h2>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {hotels.map((htl) => (
                  <article
                    key={htl.id}
                    className="flex flex-col justify-between rounded-3xl border border-[#E5DFD2] bg-white p-5 shadow-2xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#0D9468]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#0D9468] tabular-nums">
                              <Star className="h-3 w-3 fill-current" />
                              {htl.guestRating} ({htl.reviewCount})
                            </span>
                            <span className="font-mono-code text-[11px] font-semibold text-[#64748B]">
                              {htl.distanceToStationKm} km from {htl.nearestStationCode}
                            </span>
                          </div>
                          <h3 className="mt-2 text-base font-bold text-[#0F172A]">{htl.name}</h3>
                          <p className="flex items-center gap-1 text-xs text-[#526071]">
                            <MapPin className="h-3.5 w-3.5 text-[#D94E28]" />
                            {htl.neighborhood}, {htl.city}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="font-mono-code text-xl font-bold text-[#0F172A]">
                            ₹{htl.pricePerNightInr.toLocaleString('en-IN')}
                          </div>
                          <div className="tabular-nums text-[11px] text-[#64748B]">
                            + ₹{htl.taxesInr} taxes / night
                          </div>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-[#475569]">{htl.tagline}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {htl.amenities.map((a) => (
                          <span
                            key={a}
                            className="rounded-lg border border-[#E5DFD2] bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-medium text-[#334155]"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#F2EDE3] pt-3 text-xs">
                      <span className="text-[#475569]">{htl.checkInWindow}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setReservedToast(
                            `Sandbox Stay reserved at ${htl.name} (${htl.city}) with Free Cancellation.`
                          )
                        }
                        className="interactive-surface min-h-10 rounded-xl bg-[#D94E28] px-4 font-bold text-white hover:bg-[#BD3F1D]"
                      >
                        Reserve Stay
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
