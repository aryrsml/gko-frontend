import Image from "next/image";
import Link from "next/link";

export function Brand({
  compact = false,
  inverse = false,
}: {
  compact?: boolean;
  inverse?: boolean;
}) {
  return (
    <Link
      href="/"
      className="flex items-center gap-3"
      aria-label="Cluster Grand Kencana One"
    >
      <div className="relative h-12 w-12 overflow-hidden rounded-full bg-white shadow-sm">
        <Image
          src="/logo-gko.png"
          alt="Logo Cluster Grand Kencana One"
          fill
          sizes="48px"
          className="object-contain p-1"
        />
      </div>
      {!compact && (
        <div>
          <p className={`text-lg font-bold leading-none ${inverse ? "text-white" : "text-forest"}`}>
            Cluster Grand Kencana One
          </p>
          <p className={`mt-1 text-xs font-medium ${inverse ? "text-white/70" : "text-leaf"}`}>
            Warga &amp; Pengurus
          </p>
        </div>
      )}
    </Link>
  );
}
