import Link from "next/link";
import { Brand } from "@/components/brand";

export function PublicHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-20">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Brand />
        <nav className="flex items-center gap-2" aria-label="Navigasi utama">
          <Link
            href="#tentang"
            className="hidden rounded-full px-4 py-2 text-sm font-semibold text-forest hover:bg-white/70 sm:block"
          >
            Tentang
          </Link>
          <Link
            href="/login"
            className="rounded-full bg-forest px-5 py-3 text-sm font-bold text-white shadow-lg shadow-forest/15 transition hover:-translate-y-0.5"
          >
            Masuk Portal
          </Link>
        </nav>
      </div>
    </header>
  );
}
