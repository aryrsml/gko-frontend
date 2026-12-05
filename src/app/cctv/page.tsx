import Image from "next/image";
import { Camera, Images, MapPin } from "lucide-react";
import { PortalNav } from "@/components/portal-nav";
import { requirePortalSession } from "@/lib/portal-auth";

export const dynamic = "force-dynamic";

const cameras = [
  { name: "Pos Security", location: "Gerbang Utama", image: "/cctv-pos-security.jpeg" },
  { name: "GKO Boulevard 1", location: "Boulevard 1", image: "/cctv-boulevard-1.png" },
  { name: "GKO Boulevard 2", location: "Boulevard 2", image: "/cctv-boulevard-2.png" },
  { name: "Balai Warga", location: "Hall", image: "/cctv-balai-warga.png" },
  { name: "Balai Warga", location: "Blok D", image: "/cctv-balai-warga-blokD.jpeg" },
  { name: "CCTV Blok F", location: "Blok F", image: "/cctv-blok-f.png" },
];

export default async function CctvPage() {
  const session = await requirePortalSession();

  return (
    <main className="flex min-h-screen bg-cream">
      <PortalNav active="cctv" role={session.role === "finance_uploader" ? "finance_uploader" : "portal"} />
      <div className="min-w-0 flex-1">
        <header className="border-b border-forest/10 bg-white/80 px-5 py-5 backdrop-blur sm:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-orangegko">Pemantauan</p>
              <h1 className="mt-1 flex items-center gap-2 text-2xl font-black text-forest">
                <Camera className="h-6 w-6 text-leaf" aria-hidden="true" />
                CCTV Grand Kencana One
              </h1>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-forest/5 px-4 py-2 text-sm font-bold text-forest">
              <Images className="h-4 w-4 text-leaf" aria-hidden="true" />
              {cameras.length} gambar
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
          <div className="mb-6">
            <p className="text-sm font-bold text-leaf">Area pemantauan</p>
            <h2 className="mt-1 text-3xl font-black text-forest">{cameras.length} kamera</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
              Pratinjau gambar kamera berdasarkan lokasi yang tersedia.
            </p>
          </div>

          <section className="grid gap-5 sm:grid-cols-2" aria-label="Gambar kamera CCTV">
            {cameras.map((camera, index) => (
              <article key={camera.image} className="overflow-hidden rounded-[1.5rem] border border-forest/10 bg-white shadow-sm transition-shadow hover:shadow-md">
                <div className="relative aspect-video overflow-hidden bg-slate-100">
                  <Image
                    src={camera.image}
                    alt={`Gambar CCTV ${camera.name}`}
                    fill
                    priority={index < 2}
                    sizes="(max-width: 640px) 100vw, 50vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10" />
                  <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    Pratinjau
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 p-5">
                  <div>
                    <h3 className="font-black text-forest">{camera.name}</h3>
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
                      <MapPin className="h-4 w-4 text-leaf" aria-hidden="true" />
                      {camera.location}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-cream px-3 py-2 font-mono text-xs font-bold text-forest">
                    CAM-{String(index + 1).padStart(2, "0")}
                  </span>
                </div>
              </article>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
