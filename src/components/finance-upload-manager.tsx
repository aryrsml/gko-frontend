"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useRouter } from "next/navigation";

export type FinanceUploadRow = {
  id: string;
  nama_file: string;
  periode: string;
  created_at: string;
};

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
});

const months = Array.from({ length: 12 }, (_, index) =>
  String(index + 1).padStart(2, "0"),
);

const monthLabel = (month: string) =>
  new Intl.DateTimeFormat("id-ID", { month: "long" }).format(
    new Date(2020, Number(month) - 1, 1),
  );

export function FinanceUploadManager({
  rows,
  availablePeriods,
}: {
  rows: FinanceUploadRow[];
  availablePeriods: string[];
}) {
  const router = useRouter();
  const periodPickerRef = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [isPeriodPickerOpen, setIsPeriodPickerOpen] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([{ id: "created_at", desc: true }]);

  const years = [...new Set(availablePeriods.map((period) => period.slice(0, 4)))]
    .sort((a, b) => b.localeCompare(a));
  const availableMonths = new Set(
    availablePeriods
      .filter((period) => selectedYear === "all" || period.startsWith(`${selectedYear}-`))
      .map((period) => period.slice(5, 7)),
  );
  const filteredRows = useMemo(
    () => rows.filter((row) =>
      (selectedYear === "all" || row.periode.startsWith(`${selectedYear}-`))
      && (selectedMonth === "all" || row.periode.slice(5, 7) === selectedMonth),
    ),
    [rows, selectedYear, selectedMonth],
  );

  useEffect(() => {
    if (!isPeriodPickerOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !periodPickerRef.current?.contains(event.target)) {
        setIsPeriodPickerOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsPeriodPickerOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isPeriodPickerOpen]);

  const selectedPeriodLabel = selectedYear === "all"
    ? selectedMonth === "all" ? "Semua periode" : monthLabel(selectedMonth)
    : selectedMonth === "all" ? selectedYear : `${monthLabel(selectedMonth)} ${selectedYear}`;

  const columns = useMemo<ColumnDef<FinanceUploadRow>[]>(() => [
    {
      accessorKey: "nama_file",
      header: "Nama file",
      cell: ({ getValue }) => <span className="font-bold text-forest">{getValue<string>()}</span>,
    },
    {
      accessorKey: "created_at",
      header: "Tanggal upload",
      cell: ({ getValue }) => {
        const value = getValue<string>();
        return <span className="whitespace-nowrap text-slate-600">{dateFormatter.format(new Date(value))}</span>;
      },
    },
    {
      accessorKey: "periode",
      header: "Periode",
      cell: ({ getValue }) => {
        const value = getValue<string>();
        const [year, month] = value.split("-");
        const label = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" })
          .format(new Date(Number(year), Number(month) - 1, 1));
        return <span className="whitespace-nowrap text-slate-600">{label}</span>;
      },
    },
  ], []);

  const table = useReactTable({
    data: filteredRows,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: "includesString",
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
    getRowId: (row) => row.id,
  });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError("");
    setStatus("");
    setWarnings([]);

    if (!file) {
      setError("Pilih file .xlsx terlebih dahulu.");
      return;
    }
    if (!/^\d{4}(0[1-9]|1[0-2])_lapkeugko\.xlsx$/.test(file.name)) {
      setError("Nama file harus berformat YYYYMM_lapkeugko.xlsx.");
      return;
    }

    const form = new FormData();
    form.set("file", file);
    setLoading(true);
    try {
      const response = await fetch("/api/laporan-upload", { method: "POST", body: form });
      const result = await response.json() as {
        error?: string;
        details?: string[];
        periode?: string;
        warnings?: string[];
      };
      if (!response.ok) {
        setError([result.error ?? "Upload gagal.", ...(result.details ?? [])].join(" "));
        return;
      }

      setStatus(`Laporan periode ${result.periode} berhasil diunggah dan disinkronkan.`);
      setWarnings(result.warnings ?? []);
      setFile(null);
      formElement.reset();
      router.refresh();
    } catch {
      setError("Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={onSubmit}>
        <label className="min-w-0 flex-1">
          <span className="mb-2 block text-sm font-bold text-forest">File Excel (.xlsx)</span>
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(event) => {
              setFile(event.currentTarget.files?.[0] ?? null);
              setError("");
              setStatus("");
              setWarnings([]);
            }}
            className="block min-h-12 w-full rounded-xl border border-forest/15 bg-white px-3 py-2 text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-cream file:px-3 file:py-2 file:text-sm file:font-bold file:text-forest"
          />
        </label>
        <button
          type="submit"
          disabled={loading || !file}
          className="h-12 shrink-0 rounded-xl bg-forest px-6 text-sm font-bold text-white transition hover:bg-[#173e2e] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Memvalidasi dan mengunggah..." : "Upload laporan"}
        </button>
      </form>

      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}
      {status && <p role="status" className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{status}</p>}
      {warnings.length > 0 && (
        <ul className="mt-3 list-inside list-disc rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {warnings.map((warning, index) => <li key={`${index}-${warning}`}>{warning}</li>)}
        </ul>
      )}

      <section className="mt-8 border-t border-forest/10 pt-6" aria-labelledby="upload-history-heading">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold text-leaf">Riwayat</p>
            <h3 id="upload-history-heading" className="mt-1 text-xl font-black text-forest">File laporan yang diunggah</h3>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div ref={periodPickerRef} className="relative w-full sm:w-auto">
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={isPeriodPickerOpen}
                onClick={() => setIsPeriodPickerOpen((open) => !open)}
                className="flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-forest/15 bg-white px-4 text-sm font-bold text-forest outline-none transition hover:border-forest/30 focus-visible:ring-2 focus-visible:ring-leaf sm:min-w-44"
              >
                <span className="inline-flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-leaf" />
                  {selectedPeriodLabel}
                </span>
                <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isPeriodPickerOpen ? "rotate-180" : ""}`} />
              </button>
              {isPeriodPickerOpen && (
                <div
                  role="dialog"
                  aria-label="Filter tahun dan bulan upload"
                  className="absolute right-0 z-20 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-forest/10 bg-white p-4 shadow-xl"
                >
                  <label className="mb-4 block">
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.1em] text-slate-400">
                      Tahun
                    </span>
                    <select
                      aria-label="Filter tahun upload"
                      value={selectedYear}
                      onChange={(event) => {
                        setSelectedYear(event.currentTarget.value);
                        setSelectedMonth("all");
                      }}
                      className="h-10 w-full rounded-lg border border-forest/15 bg-white px-3 text-sm font-bold text-forest outline-none focus-visible:ring-2 focus-visible:ring-leaf"
                    >
                      <option value="all">Semua tahun</option>
                      {years.map((year) => <option key={year} value={year}>{year}</option>)}
                    </select>
                  </label>
                  <p className="mb-2 text-xs font-bold uppercase tracking-[0.1em] text-slate-400">Bulan</p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      aria-pressed={selectedMonth === "all"}
                      onClick={() => setSelectedMonth("all")}
                      className={`col-span-3 rounded-lg px-2 py-2 text-sm font-semibold transition ${
                        selectedMonth === "all" ? "bg-forest text-white" : "text-forest hover:bg-cream"
                      }`}
                    >
                      Semua bulan
                    </button>
                    {months.map((month) => {
                      const isSelected = selectedMonth === month;
                      const isAvailable = availableMonths.has(month);
                      return (
                        <button
                          key={month}
                          type="button"
                          disabled={!isAvailable}
                          aria-pressed={isSelected}
                          onClick={() => setSelectedMonth(month)}
                          className={`rounded-lg px-2 py-2.5 text-sm font-semibold capitalize transition ${
                            isSelected
                              ? "bg-forest text-white"
                              : isAvailable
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
            <label className="relative block w-full sm:max-w-xs">
              <span className="sr-only">Cari nama file atau periode</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={globalFilter}
                onChange={(event) => table.setGlobalFilter(event.currentTarget.value)}
                placeholder="Cari nama file atau periode"
                className="h-11 w-full rounded-xl border border-forest/15 bg-white pl-10 pr-4 text-sm outline-none focus:border-leaf"
              />
            </label>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-2xl border border-forest/10">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-cream text-xs uppercase tracking-[0.1em] text-slate-500">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const sorted = header.column.getIsSorted();
                    const SortIcon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
                    return (
                      <th key={header.id} className="px-5 py-4 font-bold">
                        {header.isPlaceholder ? null : (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-2 text-left"
                            aria-label={`Urutkan berdasarkan ${String(header.column.columnDef.header)}`}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            <SortIcon className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-forest/5 bg-white">
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-cream/60">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-5 py-4">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
              {table.getRowModel().rows.length === 0 && (
                <tr>
                  <td colSpan={columns.length} className="px-5 py-10 text-center text-slate-400">
                    {rows.length ? "Tidak ada file yang cocok dengan filter." : "Belum ada file laporan yang diunggah."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
          <p>
            {table.getFilteredRowModel().rows.length} file · Halaman {table.getState().pagination.pageIndex + 1} dari {Math.max(table.getPageCount(), 1)}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-forest/15 px-3 font-bold text-forest disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-forest/15 px-3 font-bold text-forest disabled:opacity-40"
            >
              Berikutnya <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
