import Link from "next/link";
import { Camera, FileUp, LayoutDashboard, WalletCards } from "lucide-react";
import { Brand } from "@/components/brand";
import { LogoutButton } from "@/components/logout-button";
import type { PortalRole } from "@/lib/portal-session";

export function PortalNav({
  active,
  role = "portal",
}: {
  active: "laporan" | "cctv" | "upload";
  role?: PortalRole;
}) {
  const uploader = role === "finance_uploader";
  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-forest/10 bg-white p-5 lg:flex lg:flex-col">
        <Brand />
        <nav className="mt-10 space-y-1" aria-label="Navigasi portal">
          {!uploader && (
            <>
              <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-slate-500 hover:bg-cream">
                <LayoutDashboard className="h-4 w-4" /> Beranda
              </Link>
              <Link
                href="/laporan"
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold ${
                  active === "laporan" ? "bg-forest text-white" : "text-slate-500 hover:bg-cream"
                }`}
              >
                <WalletCards className="h-4 w-4" /> Laporan Keuangan
              </Link>
              <Link
                href="/cctv"
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold ${
                  active === "cctv" ? "bg-forest text-white" : "text-slate-500 hover:bg-cream"
                }`}
              >
                <Camera className="h-4 w-4" /> CCTV
              </Link>
            </>
          )}
          {uploader && (
            <Link
              href="/upload-laporan"
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold ${
                active === "upload" ? "bg-forest text-white" : "text-slate-500 hover:bg-cream"
              }`}
            >
              <FileUp className="h-4 w-4" /> Upload Laporan
            </Link>
          )}
        </nav>
        <div className="mt-auto"><LogoutButton /></div>
      </aside>
      <nav className="fixed inset-x-3 bottom-3 z-30 flex h-16 items-center justify-around rounded-2xl border border-forest/10 bg-white/95 px-2 shadow-soft backdrop-blur lg:hidden" aria-label="Navigasi portal mobile">
        {uploader ? (
          <Link href="/upload-laporan" className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 text-[10px] font-bold ${active === "upload" ? "bg-forest text-white" : "text-slate-500"}`}>
            <FileUp className="h-4 w-4" /> Upload Laporan
          </Link>
        ) : (
          <>
            <Link href="/laporan" className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 text-[10px] font-bold ${active === "laporan" ? "bg-forest text-white" : "text-slate-500"}`}>
              <WalletCards className="h-4 w-4" /> Keuangan
            </Link>
            <Link href="/cctv" className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 text-[10px] font-bold ${active === "cctv" ? "bg-forest text-white" : "text-slate-500"}`}>
              <Camera className="h-4 w-4" /> CCTV
            </Link>
          </>
        )}
        <LogoutButton mobile />
      </nav>
    </>
  );
}
