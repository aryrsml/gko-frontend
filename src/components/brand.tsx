import Image from "next/image";
import Link from "next/link";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="GKO Residence">
      <div className="relative h-12 w-12 overflow-hidden rounded-full bg-white shadow-sm">
        <Image
          src="/logo-gko.png"
          alt="Logo GKO"
          fill
          sizes="48px"
          className="object-contain p-1"
        />
      </div>
      {!compact && (
        <div>
          <p className="text-lg font-bold leading-none text-forest">GKO Residence</p>
          <p className="mt-1 text-xs font-medium text-leaf">Warga &amp; Pengurus</p>
        </div>
      )}
    </Link>
  );
}
