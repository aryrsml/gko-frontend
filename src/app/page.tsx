import Link from "next/link";
import { ArrowRight, Camera, MapPin, ShieldCheck, WalletCards } from "lucide-react";
import { PublicHeader } from "@/components/public-header";

export default function HomePage() {
  return (
    <main className="grain min-h-screen overflow-hidden">
      <PublicHeader />

      <section className="relative mx-auto grid min-h-[720px] max-w-7xl items-center gap-12 px-5 pb-16 pt-28 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:pt-24">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orangegko/20 bg-white px-4 py-2 text-sm font-bold text-orangegko shadow-sm">
            <ShieldCheck className="h-4 w-4" />
            Lingkungan aman &amp; terhubung
          </div>
          <h1 className="text-5xl font-black leading-[0.98] tracking-tight text-forest sm:text-6xl lg:text-7xl">
            Hidup nyaman,
            <span className="block text-orangegko">tetangga terjaga.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
            Portal resmi warga GKO untuk mengikuti perkembangan lingkungan,
            laporan keuangan, dan pengawasan area perumahan dalam satu tempat.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-orangegko px-6 py-4 font-bold text-white shadow-xl shadow-orangegko/20 transition hover:-translate-y-1"
            >
              Akses Portal <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="#tentang"
              className="rounded-full border border-forest/15 bg-white px-6 py-4 font-bold text-forest transition hover:border-forest/30"
            >
              Kenali GKO
            </Link>
          </div>
        </div>

        <div className="relative mx-auto aspect-[4/5] w-full max-w-md">
          <div className="absolute inset-8 rotate-3 rounded-[3rem] bg-orangegko/15" />
          <div className="absolute inset-0 rounded-[3rem] border-[12px] border-white bg-forest shadow-soft">
            <div className="absolute inset-0 overflow-hidden rounded-[2.25rem] bg-[linear-gradient(145deg,rgba(31,77,58,.15),rgba(31,77,58,.75)),linear-gradient(160deg,#d7dfcb_0%,#9caf8c_48%,#607752_100%)]">
              <div className="absolute bottom-0 left-1/2 h-[74%] w-[68%] -translate-x-1/2 rounded-t-[8rem] border-[10px] border-white/80 bg-[#f4eee1] shadow-2xl">
                <div className="absolute bottom-0 left-1/2 h-[70%] w-[24%] -translate-x-1/2 rounded-t-full bg-forest/90" />
                <div className="absolute left-[14%] top-[34%] h-16 w-16 rounded-full bg-orangegko/90" />
                <div className="absolute right-[14%] top-[34%] h-16 w-16 rounded-full bg-orangegko/90" />
              </div>
            </div>
          </div>
          <div className="absolute -bottom-3 -left-4 rounded-2xl bg-white p-4 shadow-soft sm:-left-10">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-leaf">Komunitas</p>
            <p className="mt-1 text-2xl font-black text-forest">Rukun &amp; Aktif</p>
          </div>
        </div>
      </section>

      <section id="tentang" className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.2em] text-orangegko">Portal GKO</p>
              <h2 className="mt-3 text-4xl font-black tracking-tight text-forest">Lebih dekat dengan lingkungan sendiri.</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { icon: WalletCards, title: "Keuangan", text: "Laporan bulanan yang jelas dan mudah dipahami." },
                { icon: Camera, title: "CCTV", text: "Pemantauan titik penting di area perumahan." },
                { icon: MapPin, title: "Lingkungan", text: "Informasi yang terhubung dengan kebutuhan warga." },
              ].map(({ icon: Icon, title, text }) => (
                <article key={title} className="rounded-[2rem] border border-forest/10 p-6">
                  <Icon className="h-7 w-7 text-orangegko" />
                  <h3 className="mt-5 font-black text-forest">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
