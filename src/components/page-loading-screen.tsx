import { LoaderCircle } from "lucide-react";

export function PageLoadingScreen({ message = "Memuat halaman..." }: { message?: string }) {
  return (
    <div className="fixed inset-0 z-[100] grid min-h-screen place-items-center bg-cream/95 p-6 backdrop-blur-sm">
      <div role="status" aria-live="polite" className="flex flex-col items-center gap-4 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-forest text-white shadow-lg shadow-forest/20">
          <LoaderCircle className="h-8 w-8 animate-spin" aria-hidden="true" />
        </span>
        <p className="text-sm font-bold text-forest">{message}</p>
      </div>
    </div>
  );
}
