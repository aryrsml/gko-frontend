import { CircleAlert, FileUp } from "lucide-react";
import { FinanceUploadManager, type FinanceUploadRow } from "@/components/finance-upload-manager";
import { PortalNav } from "@/components/portal-nav";
import { requirePortalRole } from "@/lib/portal-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function UploadLaporanPage() {
  await requirePortalRole("finance_uploader");
  const { data, error } = await createAdminClient()
    .from("laporan_upload")
    .select("id, nama_file, periode, created_at")
    .order("created_at", { ascending: false })
    .limit(1000);
  const rows = (data ?? []) as FinanceUploadRow[];

  if (error) {
    console.error("Failed to load finance upload history", {
      code: error.code,
      message: error.message,
    });
  }

  return (
    <main className="flex min-h-screen bg-cream">
      <PortalNav active="upload" role="finance_uploader" />
      <div className="min-w-0 flex-1">
        <header className="border-b border-forest/10 bg-white/80 px-5 py-5 backdrop-blur sm:px-8">
          <div className="mx-auto max-w-6xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-orangegko">Administrasi</p>
            <h1 className="mt-1 text-2xl font-black text-forest">Upload Laporan Keuangan</h1>
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-5 py-8 pb-28 sm:px-8 lg:pb-8">
          <section className="mb-6 rounded-[2rem] border border-forest/10 bg-white p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orangegko/10 text-orangegko">
                <FileUp className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-xl font-black text-forest">Pilih file laporan bulanan</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Hanya workbook Excel .xlsx dengan nama YYYYMM_lapkeugko.xlsx, maksimal 15 MB.
                  Isi sheet akan divalidasi sebelum disinkronkan ke laporan Supabase.
                </p>
              </div>
            </div>
            <FinanceUploadManager
              rows={rows}
              availablePeriods={[...new Set(rows.map((row) => row.periode))].sort((a, b) => b.localeCompare(a))}
            />
          </section>

          {error && (
            <div role="alert" className="mb-5 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
              <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">Riwayat upload tidak dapat dimuat.</p>
                <p className="mt-1">Jalankan pembaruan schema Supabase untuk menyiapkan tabel riwayat upload.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
