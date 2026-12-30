import { Camera, Images, ShieldCheck } from "lucide-react";
import { PortalNav } from "@/components/portal-nav";
import { CctvCameraGrid, type CctvCamera } from "@/components/cctv-camera-grid";
import { requirePortalSession } from "@/lib/portal-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const cameras: CctvCamera[] = [
  { name: "Pos Security", location: "Gerbang Utama", image: "/cctv-pos-security.jpeg" },
  { name: "GKO Boulevard 1", location: "Boulevard 1", image: "/cctv-boulevard-1.png", cameraName: "EZVIZ_BATTERY_BD9491118", ezvizSerial: "BD9491118" },
  { name: "GKO Boulevard 2", location: "Boulevard 2", image: "/cctv-boulevard-2.png", cameraName: "EZVIZ_BATTERY_BD9491088", ezvizSerial: "BD9491088" },
  { name: "Balai Warga", location: "Hall", image: "/cctv-balai-warga.png", cameraName: "EZVIZ_POWERED_C48930493", ezvizSerial: "C48930493" },
  //{ name: "Balai Warga", location: "Blok D", image: "/cctv-balai-warga-blokD.jpeg" },
  { name: "CCTV Blok F", location: "Blok F", image: "/cctv-blok-f.png", cameraName: "EZVIZ_BATTERY_BD9491129", ezvizSerial: "BD9491129" },
];

type RecordingRow = {
  id: number | string;
  camera_name: string;
  recorded_at: string;
  duration_sec: number;
};

export default async function CctvPage() {
  const session = await requirePortalSession();
  const supabase = createAdminClient();
  const cameraNames = cameras.flatMap((camera) => camera.cameraName ? [camera.cameraName] : []);
  const { data: recordings, error } = await supabase
    .from("cctv_recordings")
    .select("id, camera_name, recorded_at, duration_sec")
    .in("camera_name", cameraNames)
    .order("recorded_at", { ascending: true });

  if (error) {
    console.error("Failed to load CCTV recordings", { code: error.code, message: error.message });
  }

  const recordingsByCamera = new Map<string, RecordingRow[]>();
  for (const recording of (recordings ?? []) as RecordingRow[]) {
    const cameraRecords = recordingsByCamera.get(recording.camera_name) ?? [];
    cameraRecords.push(recording);
    recordingsByCamera.set(recording.camera_name, cameraRecords);
  }

  const camerasWithRecordings = cameras.map((camera) => ({
    ...camera,
    recordings: camera.cameraName ? recordingsByCamera.get(camera.cameraName) ?? [] : [],
  }));

  return (
    <main className="flex min-h-screen bg-cream">
      <PortalNav active="cctv" role={session.role === "finance_uploader" ? "finance_uploader" : "portal"} />
      <div className="min-w-0 flex-1">
        <header className="border-b border-forest/10 bg-white/80 px-5 py-5 backdrop-blur sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-orangegko">Pemantauan</p>
              <h1 className="mt-1 flex items-center gap-2 text-xl font-black text-forest sm:text-2xl">
                <Camera className="h-6 w-6 shrink-0 text-leaf" aria-hidden="true" />
                CCTV Grand Kencana One
              </h1>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-forest/5 px-4 py-2 text-sm font-bold text-forest">
              <Images className="h-4 w-4 text-leaf" aria-hidden="true" />
              {cameras.length} kamera
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-8 sm:py-8">
          <aside className="mb-6 flex items-start gap-3 rounded-2xl border border-leaf/20 bg-leaf/5 p-4 text-sm leading-6 text-forest">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-leaf" aria-hidden="true" />
            <p>
              <span className="font-bold">Privasi &amp; Keamanan CCTV:</span>{" "}
              Akses rekaman kamera hanya diperuntukkan bagi warga terdaftar
              Cluster Grand Kencana One (RT 01 / RW 006) guna kepentingan
              keamanan lingkungan. Dilarang merekam ulang, menyebarkan, atau
              menggunakan cuplikan video di luar kepentingan cluster tanpa izin
              pengurus.
            </p>
          </aside>
          <div className="mb-6">
            <p className="text-sm font-bold text-leaf">Area pemantauan</p>
            <h2 className="mt-1 text-3xl font-black text-forest">{cameras.length} kamera</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
              Pilih kamera untuk melihat rekaman yang tersedia.
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
              Daftar rekaman CCTV gagal dimuat. Silakan coba lagi nanti.
            </div>
          )}

          <CctvCameraGrid cameras={camerasWithRecordings} />
        </div>
      </div>
    </main>
  );
}
