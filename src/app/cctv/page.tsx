import { Camera, Circle, Eye, MapPin } from "lucide-react";
import { PortalNav } from "@/components/portal-nav";
import { requirePortalSession } from "@/lib/portal-auth";

export const dynamic = "force-dynamic";

const cameras = [
  { name: "Gerbang Utama", location: "Blok A", angle: "bg-[linear-gradient(135deg,#cbd5c0,#71815f)]" },
  { name: "Pos Keamanan", location: "Area Lobby", angle: "bg-[linear-gradient(135deg,#8ba37b,#3f5d4b)]" },
  { name: "Taman Tengah", location: "Cluster Barat", angle: "bg-[linear-gradient(135deg,#d6ceb5,#7f9169)]" },
  { name: "Jalan Utama", location: "Menuju Blok C", angle: "bg-[linear-gradient(135deg,#aebba2,#596d50)]" },
  { name: "Parkir Bersama", location: "Area Selatan", angle: "bg-[linear-gradient(135deg,#8e9b80,#465a40)]" },
  { name: "Gerbang Layanan", location: "Area Timur", angle: "bg-[linear-gradient(135deg,#c9c9af,#71805d)]" },
];

export default async function CctvPage() {
  await requirePortalSession();

  return (
    <main className="flex min-h-screen bg-cream">
      <PortalNav active="cctv" />
      <div className="min-w-0 flex-1">
        <header className="border-b border-forest/10 bg-white/80 px-5 py-5 backdrop-blur sm:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-orangegko">Pemantauan</p>
              <h1 className="mt-1 text-2xl font-black text-forest">CCTV Perumahan</h1>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-black text-emerald-700">
              <Circle className="h-2.5 w-2.5 fill-emerald-500 text-emerald-500" />
              Sistem aktif
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="text-sm font-bold text-leaf">Kamera terpasang</p>
              <h2 className="mt-1 text-3xl font-black text-forest">{cameras.length} lokasi</h2>
            </div>
          </div>

          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {cameras.map((camera, index) => (
              <article key={camera.name} className="group overflow-hidden rounded-[1.5rem] border border-forest/10 bg-white shadow-sm">
                <div className={`relative aspect-video ${camera.angle}`}>
                  <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_49%,rgba(255,255,255,.12)_50%,transparent_51%),linear-gradient(0deg,transparent_49%,rgba(255,255,255,.12)_50%,transparent_51%)] bg-[size:42px_42px]" />
                  <div className="absolute left-[18%] top-[28%] h-[42%] w-[18%] rounded-t-full border border-white/30 bg-forest/50" />
                  <div className="absolute left-[42%] top-[20%] h-[64%] w-[20%] rounded-t-full border border-white/30 bg-forest/40" />
                  <div className="absolute right-[15%] bottom-[17%] h-3 w-20 rounded-full bg-forest/30" />
                  <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
                    <span className="h-2 w-2 rounded-full bg-red-500" />
                    LIVE
                  </div>
                  <button
                    type="button"
                    className="absolute inset-0 flex items-center justify-center bg-forest/0 opacity-0 transition group-hover:bg-forest/20 group-hover:opacity-100"
                    aria-label={`Lihat pratinjau ${camera.name}`}
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-forest shadow-lg">
                      <Eye className="h-5 w-5" />
                    </span>
                  </button>
                  <span className="absolute bottom-3 right-3 rounded-md bg-black/50 px-2 py-1 font-mono text-[10px] text-white">CAM-{String(index + 1).padStart(2, "0")}</span>
                </div>
                <div className="flex items-center justify-between p-5">
                  <div>
                    <h3 className="font-black text-forest">{camera.name}</h3>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                      <MapPin className="h-3 w-3" /> {camera.location}
                    </p>
                  </div>
                  <Camera className="h-5 w-5 text-leaf" />
                </div>
              </article>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
