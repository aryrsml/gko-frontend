"use client";

import { useRouter } from "next/navigation";

type PeriodOption = {
  value: string;
  label: string;
};

export function PeriodSelector({
  periods,
  selected,
}: {
  periods: PeriodOption[];
  selected: string;
}) {
  const router = useRouter();

  return (
    <label>
      <span className="sr-only">Periode laporan</span>
      <select
        id="period"
        name="periode"
        value={selected}
        onChange={(event) => {
          router.replace(`/laporan?periode=${encodeURIComponent(event.currentTarget.value)}`);
        }}
        className="h-11 rounded-xl border border-forest/15 bg-white px-4 text-sm font-bold text-forest outline-none"
      >
        {periods.map((period) => (
          <option key={period.value} value={period.value}>
            {period.label}
          </option>
        ))}
      </select>
    </label>
  );
}
