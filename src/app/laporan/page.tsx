import { CalendarDays, CircleCheck, CircleX, Download, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { PortalNav } from "@/components/portal-nav";
import { FinanceChart } from "@/components/finance-chart";
import { PeriodSelector } from "@/components/period-selector";
import { requirePortalSession } from "@/lib/portal-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type FinanceRow = {
  periode: string;
  saldo_awal: number;
  ipl_kk_ditagih: number;
  ipl_kk_bayar: number;
  ipl_total: number;
  pendapatan_lain: number;
  total_pendapatan: number;
  pengeluaran_rutin: number;
  pengeluaran_non_rutin: number;
  kasbon_keluar: number;
  kasbon_kembali: number;
  total_pengeluaran: number;
  surplus_versi_sheet: number;
  saldo_akhir_hitung: number;
  saldo_aktual: number | null;
  selisih_aktual: number | null;
};

type DetailRow = {
  kategori: "pendapatan" | "rutin" | "non_rutin" | "kasbon";
  urutan: number;
  keterangan: string;
  debet: number;
  kredit: number;
};

const currency = (value: number | null | undefined) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value ?? 0);

function periodLabel(period: string) {
  const [year, month] = period.split("-");
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" })
    .format(new Date(Number(year), Number(month) - 1, 1));
}

export default async function FinancePage({
  searchParams,
}: {
  searchParams: Promise<{ tahun?: string; periode?: string }>;
}) {
  const session = await requirePortalSession();
  const supabase = createAdminClient();

  const params = await searchParams;
  const { data: periods, error: periodError } = await supabase
    .from("laporan_bulanan")
    .select("*")
    .order("periode", { ascending: false });

  const rows = (periods ?? []) as FinanceRow[];
  const years = Array.from(new Set(rows.map((row) => row.periode.slice(0, 4))))
    .sort((a, b) => b.localeCompare(a));
  const requestedYear = params.tahun && years.includes(params.tahun)
    ? params.tahun
    : params.periode?.slice(0, 4);
  const selectedYear = requestedYear && years.includes(requestedYear)
    ? requestedYear
    : years[0];
  const yearRows = rows.filter((row) => row.periode.startsWith(selectedYear ?? ""));
  const current = yearRows.find((row) => row.periode === params.periode) ?? yearRows[0];

  let details: DetailRow[] = [];
  let detailError: string | null = null;
  let hasWorkbook = false;
  let workbookError: string | null = null;
  if (current) {
    const { data, error } = await supabase
      .from("laporan_item")
      .select("kategori, urutan, keterangan, debet, kredit")
      .eq("periode", current.periode)
      .is("deleted_at", null)
      .order("kategori")
      .order("urutan");
    details = (data ?? []) as DetailRow[];
    if (error) {
      detailError = `${error.code ?? "SUPABASE_ERROR"}: ${error.message}`;
      console.error("Failed to load finance details", {
        code: error.code,
        message: error.message,
      });
    }

    const { data: upload, error: uploadError } = await supabase
      .from("laporan_upload")
      .select("id")
      .eq("periode", current.periode)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    hasWorkbook = Boolean(upload);
    if (uploadError) {
      workbookError = `${uploadError.code ?? "SUPABASE_ERROR"}: ${uploadError.message}`;
      console.error("Failed to load finance workbook availability", {
        code: uploadError.code,
        message: uploadError.message,
      });
    }
  }

  if (periodError) {
    console.error("Failed to load finance periods", {
      code: periodError.code,
      message: periodError.message,
    });
  }

  const reconciled = current?.selisih_aktual === 0;

  return (
    <main className="flex min-h-screen bg-cream">
      <PortalNav active="laporan" role={session.role === "finance_uploader" ? "finance_uploader" : "portal"} />
      <div className="min-w-0 flex-1">
        <header className="border-b border-forest/10 bg-white/80 px-5 py-5 backdrop-blur sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-orangegko">Portal Warga</p>
              <h1 className="mt-1 text-2xl font-black text-forest">Laporan Keuangan</h1>
            </div>
            {current && (
              <PeriodSelector
                selectedYear={selectedYear}
                selected={current.periode}
                periods={rows.map((row) => ({
                  value: row.periode,
                  label: periodLabel(row.periode),
                }))}
              />
            )}
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-8 sm:py-8">
          {periodError && (
            <div className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm font-semibold text-red-700">
              <p>Supabase gagal mengambil daftar periode laporan.</p>
              <p className="mt-2 break-words font-mono text-xs">
                {periodError.code ?? "SUPABASE_ERROR"}: {periodError.message}
              </p>
              <p className="mt-2 text-xs font-normal">
                Pastikan view <code>public.laporan_bulanan</code> tersedia dan
                service key berasal dari project yang sama.
              </p>
            </div>
          )}

          {!current && !periodError && (
            <div className="rounded-[2rem] border border-forest/10 bg-white p-10 text-center">
              <CalendarDays className="mx-auto h-10 w-10 text-leaf" />
              <h2 className="mt-4 font-black text-forest">Belum ada laporan periode</h2>
              <p className="mt-2 text-sm text-slate-500">Sinkronisasi laporan periode berikutnya akan tampil di sini.</p>
            </div>
          )}

          {current && (
            <>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-leaf">Ringkasan periode</p>
                  <h2 className="mt-1 text-3xl font-black text-forest">{periodLabel(current.periode)}</h2>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-black ${reconciled ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-700"}`}>
                    {reconciled ? <CircleCheck className="h-4 w-4" /> : <CircleX className="h-4 w-4" />}
                    {reconciled ? "Sudah rekonsiliasi" : "Perlu rekonsiliasi"}
                  </div>
                  {hasWorkbook && (
                    <a
                      href={`/api/laporan-download?periode=${encodeURIComponent(current.periode)}`}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2 text-sm font-bold text-white transition hover:bg-[#173e2e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf focus-visible:ring-offset-2"
                    >
                      <Download aria-hidden="true" className="h-4 w-4" />
                      Unduh Excel
                    </a>
                  )}
                </div>
              </div>
              {workbookError ? (
                <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                  File Excel untuk periode ini tidak dapat diperiksa.
                </p>
              ) : !hasWorkbook ? (
                <p className="mb-4 text-sm text-slate-500">File Excel untuk periode ini belum tersedia.</p>
              ) : null}

              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: "Saldo Awal", value: current.saldo_awal, icon: Wallet, tone: "bg-forest" },
                  { label: "Pendapatan", value: current.total_pendapatan, icon: TrendingUp, tone: "bg-leaf" },
                  { label: "Pengeluaran", value: current.total_pengeluaran, icon: TrendingDown, tone: "bg-orangegko" },
                  { label: "Saldo Akhir", value: current.saldo_akhir_hitung, icon: Wallet, tone: "bg-[#3f7c68]" },
                ].map(({ label, value, icon: Icon, tone }) => (
                  <article key={label} className="rounded-[1.5rem] border border-forest/10 bg-white p-5 shadow-sm">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone} text-white`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <p className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-slate-400">{label}</p>
                    <p className="mt-2 text-xl font-black text-forest">{currency(value)}</p>
                  </article>
                ))}
              </section>

              <section className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                <article className="rounded-[2rem] border border-forest/10 bg-white p-6">
                  <h3 className="font-black text-forest">Aliran dana</h3>
                  <FinanceChart income={current.total_pendapatan} expense={current.total_pengeluaran} />
                </article>
                <article className="rounded-[2rem] border border-forest/10 bg-forest p-6 text-white">
                  <p className="text-sm font-bold text-white/60">Saldo aktual</p>
                  <p className="mt-2 text-3xl font-black">{currency(current.saldo_aktual)}</p>
                  <div className="mt-6 border-t border-white/10 pt-5">
                    <p className="text-sm font-bold text-white/60">Selisih pembukuan</p>
                    <p className={`mt-2 text-xl font-black ${reconciled ? "text-emerald-300" : "text-orange-300"}`}>
                      {currency(current.selisih_aktual)}
                    </p>
                  </div>
                </article>
              </section>

              <section className="mt-4 grid gap-4 lg:grid-cols-3">
                {[
                  ["IPL", `${current.ipl_kk_bayar}/${current.ipl_kk_ditagih} KK`, current.ipl_total],
                  ["Pendapatan lain", "Diluar IPL", current.pendapatan_lain],
                  ["Kasbon", "Keluar / kembali", current.kasbon_keluar - current.kasbon_kembali],
                  ["Rutin", "Pengeluaran rutin", current.pengeluaran_rutin],
                  ["Non-rutin", "Pengeluaran non-rutin", current.pengeluaran_non_rutin],
                  ["Surplus", "Versi pembukuan", current.surplus_versi_sheet],
                ].map(([title, subtitle, value]) => (
                  <article key={String(title)} className="rounded-2xl border border-forest/10 bg-white p-5">
                    <p className="font-black text-forest">{title}</p>
                    <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
                    <p className="mt-4 text-lg font-black text-forest">{currency(Number(value))}</p>
                  </article>
                ))}
              </section>

              <section className="mt-4 overflow-hidden rounded-[1.5rem] border border-forest/10 bg-white sm:rounded-[2rem]">
                <div className="border-b border-forest/10 px-4 py-4 sm:px-6 sm:py-5">
                  <h3 className="font-black text-forest">Rincian transaksi</h3>
                </div>
                {detailError && (
                  <div className="border-b border-red-100 bg-red-50 px-4 py-4 text-sm text-red-700 sm:px-6">
                    <p>Gagal mengambil rincian transaksi:</p>
                    <p className="mt-1 break-words font-mono text-xs">{detailError}</p>
                  </div>
                )}
                <div className="divide-y divide-forest/10 md:hidden">
                  {details.map((item) => (
                    <article key={`${item.kategori}-${item.urutan}`} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="min-w-0 break-words font-bold text-forest">{item.keterangan}</p>
                        <span className="shrink-0 rounded-full bg-cream px-2.5 py-1 text-[10px] font-bold capitalize text-slate-500">
                          {item.kategori.replace("_", " ")}
                        </span>
                      </div>
                      <dl className="mt-3 grid grid-cols-2 gap-3">
                        <div className="min-w-0 rounded-xl bg-cream/70 p-3">
                          <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Debet</dt>
                          <dd className="mt-1 break-words text-sm font-semibold text-slate-600">{item.debet ? currency(item.debet) : "-"}</dd>
                        </div>
                        <div className="min-w-0 rounded-xl bg-cream/70 p-3">
                          <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Kredit</dt>
                          <dd className="mt-1 break-words text-sm font-bold text-forest">{item.kredit ? currency(item.kredit) : "-"}</dd>
                        </div>
                      </dl>
                    </article>
                  ))}
                  {details.length === 0 && (
                    <p className="px-4 py-10 text-center text-sm text-slate-400">Tidak ada rincian transaksi.</p>
                  )}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="bg-cream text-xs uppercase tracking-[0.12em] text-slate-400">
                      <tr>
                        <th className="px-6 py-4">Keterangan</th>
                        <th className="px-6 py-4">Kategori</th>
                        <th className="px-6 py-4 text-right">Debet</th>
                        <th className="px-6 py-4 text-right">Kredit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.map((item) => (
                        <tr key={`${item.kategori}-${item.urutan}`} className="border-t border-forest/5">
                          <td className="px-6 py-4 font-semibold text-forest">{item.keterangan}</td>
                          <td className="px-6 py-4 capitalize text-slate-500">{item.kategori.replace("_", " ")}</td>
                          <td className="px-6 py-4 text-right text-slate-600">{item.debet ? currency(item.debet) : "-"}</td>
                          <td className="px-6 py-4 text-right font-bold text-forest">{item.kredit ? currency(item.kredit) : "-"}</td>
                        </tr>
                      ))}
                      {details.length === 0 && (
                        <tr><td colSpan={4} className="px-6 py-10 text-center text-slate-400">Tidak ada rincian transaksi.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
