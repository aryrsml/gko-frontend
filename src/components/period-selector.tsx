"use client";

import { CalendarDays, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type PeriodOption = {
  value: string;
  label: string;
};

const months = Array.from({ length: 12 }, (_, index) =>
  String(index + 1).padStart(2, "0"),
);

const monthLabel = (month: string) =>
  new Intl.DateTimeFormat("id-ID", { month: "long" }).format(
    new Date(2020, Number(month) - 1, 1),
  );

export function PeriodSelector({
  selectedYear,
  periods,
  selected,
}: {
  selectedYear: string;
  periods: PeriodOption[];
  selected: string;
}) {
  const router = useRouter();
  const pickerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeYear, setActiveYear] = useState(selectedYear);
  const years = Array.from(new Set(periods.map((period) => period.value.slice(0, 4))))
    .sort((a, b) => b.localeCompare(a));
  const selectedPeriod = periods.find((period) => period.value === selected);

  useEffect(() => {
    setActiveYear(selectedYear);
  }, [selectedYear]);

  useEffect(() => {
    if (!isOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !pickerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  const availablePeriods = new Map(
    periods
      .filter((period) => period.value.startsWith(`${activeYear}-`))
      .map((period) => [period.value.slice(5, 7), period]),
  );

  const selectYear = (year: string) => {
    setActiveYear(year);
    const latestPeriod = periods
      .filter((period) => period.value.startsWith(`${year}-`))
      .sort((a, b) => b.value.localeCompare(a.value))[0];

    if (latestPeriod) {
      router.replace(
        `/laporan?tahun=${encodeURIComponent(year)}&periode=${encodeURIComponent(latestPeriod.value)}`,
      );
    }
  };

  return (
    <div ref={pickerRef} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="flex h-11 items-center gap-2 rounded-xl border border-forest/15 bg-white px-4 text-sm font-bold text-forest outline-none transition hover:border-forest/30 focus-visible:ring-2 focus-visible:ring-leaf"
      >
        <CalendarDays className="h-4 w-4 text-leaf" />
        <span>{selectedPeriod?.label ?? selected}</span>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Pilih periode laporan"
          className="absolute right-0 z-20 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-forest/10 bg-white p-4 shadow-xl"
        >
          <label className="mb-4 block">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.1em] text-slate-400">
              Tahun
            </span>
            <select
              aria-label="Tahun laporan"
              value={activeYear}
              onChange={(event) => selectYear(event.currentTarget.value)}
              className="h-10 w-full rounded-lg border border-forest/15 bg-white px-3 text-sm font-bold text-forest outline-none focus-visible:ring-2 focus-visible:ring-leaf"
            >
              {years.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {months.map((month) => {
              const period = availablePeriods.get(month);
              const isSelected = period?.value === selected;

              return (
                <button
                  key={month}
                  type="button"
                  disabled={!period}
                  aria-pressed={isSelected}
                  onClick={() => {
                    if (!period) return;
                    router.replace(
                      `/laporan?tahun=${encodeURIComponent(activeYear)}&periode=${encodeURIComponent(period.value)}`,
                    );
                    setIsOpen(false);
                  }}
                  className={`rounded-lg px-2 py-2.5 text-sm font-semibold capitalize transition ${
                    isSelected
                      ? "bg-forest text-white"
                      : period
                        ? "text-forest hover:bg-cream"
                        : "cursor-not-allowed text-slate-300"
                  }`}
                >
                  {monthLabel(month)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
