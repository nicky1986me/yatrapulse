'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import type { Station } from '@/lib/schemas';

interface StationAutocompleteProps {
  id: string;
  label: string;
  value: Station;
  onSelect: (station: Station) => void;
}

export function StationAutocomplete({
  id,
  label,
  value,
  onSelect,
}: StationAutocompleteProps) {
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(`${value.city} (${value.code})`);
  const [results, setResults] = useState<Station[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(`${value.city} (${value.code})`);
  }, [value.code, value.city]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery(`${value.city} (${value.code})`);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [value.city, value.code]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const rawSearch = query.includes('(') ? '' : query;
    fetch(`/api/stations?q=${encodeURIComponent(rawSearch)}&limit=8`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.data?.stations) {
          setResults(json.data.stations);
          setActiveIndex(0);
        }
      })
      .catch(() => {
        // Ignore aborted fetches
      });
    return () => controller.abort();
  }, [open, query]);

  const selectStation = (station: Station) => {
    onSelect(station);
    setQuery(`${station.city} (${station.code})`);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) {
      if (e.key === 'ArrowDown') {
        setOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      setQuery(`${value.city} (${value.code})`);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length === 0 ? 0 : (prev + 1) % results.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length === 0 ? 0 : (prev - 1 + results.length) % results.length
      );
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      selectStation(results[activeIndex]!);
    }
  };

  return (
    <div
      ref={containerRef}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
          setQuery(`${value.city} (${value.code})`);
        }
      }}
      className="relative min-w-0 flex-1"
    >
      <label
        htmlFor={id}
        className="block font-mono-code text-[10px] font-semibold uppercase tracking-wider text-[#64748B]"
      >
        {label}
      </label>
      <div className="mt-1 flex items-center gap-2">
        <span className="font-mono-code inline-flex h-7 shrink-0 items-center rounded-lg bg-[#0F172A] px-2 text-xs font-bold text-[#FAF8F4]">
          {value.code}
        </span>
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && results[activeIndex] ? `${listboxId}-${results[activeIndex]!.code}` : undefined
          }
          value={query}
          autoComplete="off"
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onChange={(e) => {
            setOpen(true);
            setQuery(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search any Indian city or station code..."
          className="w-full min-w-0 bg-transparent text-sm font-semibold text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
        />
      </div>
      <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
        {value.name} · {value.zone}
      </p>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={`${label} suggestions`}
          className="absolute left-0 right-0 top-full z-40 mt-2 max-h-64 overflow-y-auto rounded-2xl border border-[#E5DFD2] bg-white p-1.5 shadow-xl"
        >
          {results.length === 0 ? (
            <div className="px-3 py-4 text-center text-xs text-[#64748B]">
              No matching rail hubs found. Try NDLS, MMCT, CPH, BSP, R, HWH, SBC.
            </div>
          ) : (
            results.map((station, index) => (
              <button
                key={station.code}
                id={`${listboxId}-${station.code}`}
                type="button"
                role="option"
                aria-selected={station.code === value.code}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectStation(station)}
                className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left focus-visible:outline-none ${
                  index === activeIndex ? 'bg-[#FAF8F4]' : 'hover:bg-[#FAF8F4]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <MapPin className="h-4 w-4 shrink-0 text-[#D94E28]" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#0F172A]">
                      {station.name}
                    </div>
                    <div className="truncate text-[11px] text-[#64748B]">
                      {station.city}, {station.state}
                    </div>
                  </div>
                </div>
                <span className="font-mono-code shrink-0 rounded-md border border-[#E5DFD2] bg-[#FAF8F4] px-2 py-0.5 text-xs font-bold text-[#0F172A]">
                  {station.code}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
