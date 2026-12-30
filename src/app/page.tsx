import Link from "next/link";
import {
  ArrowRight,
  Camera,
  ChartNoAxesCombined,
  CircleAlert,
  LogIn,
  MapPin,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PublicHeader } from "@/components/public-header";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type FinanceSummary = {
  periode: string;
  saldo_awal: number;
  total_pendapatan: number;
  total_pengeluaran: number;
  kasbon_kembali: number;
  saldo_akhir_hitung: number;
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

export default async function HomePage() {
  const { data, error } = await createAdminClient()
    .from("laporan_bulanan")
    .select("periode, saldo_awal, total_pendapatan, total_pengeluaran, kasbon_kembali, saldo_akhir_hitung")
    .order("periode", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Failed to load public finance summary", {
      code: error.code,
      message: error.message,
    });
  }

  const summary = data as FinanceSummary | null;
  const metrics = summary
    ? [
      { label: "Saldo Awal", value: summary.saldo_awal, icon: Wallet },
      { label: "Pendapatan", value: summary.total_pendapatan, icon: TrendingUp },
      { label: "Pengeluaran", value: summary.total_pengeluaran, icon: TrendingDown },
      { label: "Surplus / Penyesuaian", value: summary.kasbon_kembali, icon: TrendingUp },
    ]
    : [];

  return (
    <main className="grain min-h-screen overflow-hidden">
      <PublicHeader />

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-32 sm:px-8 sm:pt-36 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:pb-28 lg:pt-40">
        <div className="relative z-10 max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orangegko/20 bg-white/80 px-4 py-2 text-sm font-bold text-orangegko shadow-sm">
            <ChartNoAxesCombined className="h-4 w-4" />
            Portal Digital Warga
          </div>
          <h1 className="text-5xl font-black leading-[0.98] tracking-tight text-forest sm:text-6xl lg:text-[4.25rem]">
            Transparan &amp; terpantau,
            <span className="mt-2 block text-orangegko">langsung dari satu portal.</span>
          </h1>
          <p className="mt-7 max-w-lg text-lg leading-8 text-slate-600">
            Pantau ringkasan kas bulanan hingga rekaman CCTV Cluster Grand
            Kencana One dengan praktis. Masuk untuk akses rincian transaksi dan
            arsip kamera.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-orangegko px-6 py-4 font-bold text-white shadow-xl shadow-orangegko/20 transition hover:-translate-y-1"
            >
              Masuk ke Portal <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
          <div className="mt-8 flex items-center gap-3 text-sm font-semibold text-slate-500">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-leaf/10 text-leaf">
              <MapPin className="h-4 w-4" />
            </span>
            Informasi khusus warga Cluster Grand Kencana One
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-2xl">
          <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-orangegko/10 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-leaf/15 blur-3xl" />
          <section
            aria-labelledby="finance-summary-title"
            className="relative overflow-hidden rounded-[2rem] bg-forest p-6 text-white shadow-[0_30px_80px_-32px_rgba(31,77,58,0.65)] sm:rounded-[2.5rem] sm:p-9"
          >
            <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full border border-white/10" />
            <div className="absolute -right-10 -top-14 h-44 w-44 rounded-full border border-white/10" />
            <div className="relative">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 id="finance-summary-title" className="text-xl font-black sm:text-2xl">
                    {summary
                      ? `Ringkasan Kas · ${periodLabel(summary.periode)}`
                      : "Ringkasan Kas"}
                  </h2>
                </div>
              </div>

              {error ? (
                <div className="mt-8 flex gap-3 rounded-2xl border border-orange-200/20 bg-orange-200/10 p-4 text-sm leading-6 text-orange-100">
                  <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
                  <p>Ringkasan laporan belum dapat dimuat. Silakan coba kembali nanti.</p>
                </div>
              ) : summary ? (
                <>
                  <div className="mt-8 grid gap-3 sm:grid-cols-2">
                    {metrics.map(({ label, value, icon: Icon }) => (
                      <article
                        key={label}
                        className={`rounded-2xl border border-white/10 bg-white/[0.07] p-4 ${label === "Surplus / Penyesuaian" ? "text-emerald-200" : ""}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className={`text-xs font-bold uppercase tracking-[0.1em] ${label === "Surplus / Penyesuaian" ? "text-emerald-200/75" : "text-white/55"}`}>
                            {label}
                          </p>
                          <Icon className={`h-4 w-4 shrink-0 ${label === "Surplus / Penyesuaian" ? "text-emerald-200" : "text-orange-300"}`} />
                        </div>
                        <p className="mt-3 text-base font-black sm:text-lg">
                          {label === "Surplus / Penyesuaian" && value > 0 ? "+ " : ""}
                          {currency(value)}
                        </p>
                        {label === "Surplus / Penyesuaian" && (
                          <p className="mt-1 text-xs text-white/55">Sisa/penyesuaian periode berjalan</p>
                        )}
                      </article>
                    ))}
                  </div>
                  <div className="mt-4 rounded-3xl border border-white/10 bg-white/[0.07] p-5 sm:p-6">
                    <p className="text-sm font-semibold text-white/60">Saldo Akhir</p>
                    <p className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
                      {currency(summary.saldo_akhir_hitung)}
                    </p>
                    <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-emerald-200">
                      <TrendingUp className="h-4 w-4" />
                      Saldo akhir periode berjalan
                    </div>
                  </div>
                </>
              ) : (
                <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.07] p-5">
                  <p className="font-bold">Belum ada laporan keuangan</p>
                  <p className="mt-2 text-sm leading-6 text-white/60">
                    Ringkasan akan tampil di sini setelah laporan periode pertama tersedia.
                  </p>
                </div>
              )}
            </div>
          </section>
          <aside
            aria-label="Akses laporan lengkap"
            className="relative mt-4 flex items-start gap-3 rounded-2xl border border-orangegko/20 border-l-4 border-l-orangegko bg-white px-4 py-4 shadow-sm sm:items-center sm:px-5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orangegko/10 text-orangegko">
              <LogIn aria-hidden="true" className="h-5 w-5" />
            </span>
            <p className="text-left text-sm leading-6 text-slate-600 sm:text-base">
              Klik <strong className="font-black text-forest">Masuk ke Portal</strong>{" "}
              untuk mengunduh laporan mutasi lengkap dan mengakses rekaman CCTV
            </p>
          </aside>
        </div>
      </section>

      <section
        aria-labelledby="location-title"
        className="relative isolate overflow-hidden bg-forest py-12 text-white sm:py-16"
      >
        <div
          aria-hidden="true"
          className="absolute -right-20 -top-32 h-80 w-80 rounded-full border-[40px] border-white/[0.04]"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 left-[38%] h-72 w-72 rounded-full bg-leaf/20 blur-3xl"
        />
        <div className="relative mx-auto flex max-w-7xl flex-col justify-between gap-8 px-5 sm:px-8 md:flex-row md:items-center">
          <div className="flex items-start gap-5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orangegko shadow-lg shadow-black/15 sm:h-16 sm:w-16">
              <MapPin className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-300">
                Lokasi lingkungan
              </p>
              <h2 id="location-title" className="mt-2 text-2xl font-black sm:text-3xl">
                Cluster Grand Kencana One
              </h2>
              <address className="mt-3 space-y-1 text-sm not-italic leading-6 text-white/75 sm:text-base">
                <p>RT 01 / RW 006 · Kelurahan Ciater</p>
                <p>Kecamatan Serpong</p>
              </address>
            </div>
          </div>
          <div className="flex items-center justify-between gap-6 rounded-2xl border border-white/10 bg-white/[0.08] px-5 py-4 md:min-w-52 md:justify-start md:px-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/55">
                Kode Pos
              </p>
              <p className="mt-1 text-3xl font-black tracking-[0.08em] text-white sm:text-4xl">
                15315
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-orange-300">
              <MapPin className="h-5 w-5" />
            </span>
          </div>
        </div>
      </section>

      <section id="tentang" className="border-t border-forest/5 bg-white py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.2em] text-orangegko">
                Portal Cluster Grand Kencana One
              </p>
              <h2 className="mt-3 text-4xl font-black tracking-tight text-forest">
                Semua urusan cluster, lebih jelas dan dekat.
              </h2>
              <p className="mt-4 max-w-md leading-7 text-slate-600">
                Dirancang supaya warga tetap up-to-date soal kas lingkungan hingga keamanan sekitar tanpa perlu repot.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  icon: Wallet,
                  title: "Keuangan",
                  text: "Ringkasan kas publik dan rincian laporan bulanan yang gampang dicek kapan saja.",
                },
                {
                  icon: Camera,
                  title: "CCTV",
                  text: "Akses rekaman kamera di titik-titik strategis area cluster untuk rasa aman bersama.",
                },
                {
                  icon: MapPin,
                  title: "Lingkungan",
                  text: "Stay update pada group WhatsApp Grand Kencana One terkait agenda kegiatan.",
                },
              ].map(({ icon: Icon, title, text }) => (
                <article
                  key={title}
                  className="rounded-[2rem] border border-forest/10 bg-cream/50 p-6 transition hover:-translate-y-1 hover:shadow-soft"
                >
                  <Icon className="h-7 w-7 text-orangegko" />
                  <h3 className="mt-5 font-black text-forest">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                </article>
              ))}
            </div>
          </div>
          <p className="mt-8 text-center text-sm leading-6 text-slate-500">
            Akses rekaman CCTV khusus warga terdaftar. Dilarang menyebarluaskan
            rekaman tanpa izin pengurus.
          </p>
        </div>
      </section>
    </main>
  );
}
