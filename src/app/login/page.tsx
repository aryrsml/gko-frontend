"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { PageLoadingScreen } from "@/components/page-loading-screen";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = (await response.json()) as { error?: string; role?: string };

      if (!response.ok) {
        setError(result.error ?? "Login gagal. Silakan coba lagi.");
        setLoading(false);
        return;
      }

      const next = searchParams.get("next");
      const destination = result.role === "finance_uploader"
        ? "/upload-laporan"
        : next?.startsWith("/") && !next.startsWith("//") ? next : "/laporan";
      router.replace(destination);
      router.refresh();
    } catch {
      setError("Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.");
      setLoading(false);
    }
  }

  return (
    <>
      {loading && <PageLoadingScreen message="Sedang masuk ke portal..." />}
      <main className="grain grid min-h-screen lg:grid-cols-[1fr_0.78fr]">
        <section className="relative hidden overflow-hidden bg-forest lg:block">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full border-[48px] border-white/5" />
          <div className="absolute bottom-0 right-0 h-[70%] w-[90%] rounded-tl-[12rem] bg-[linear-gradient(145deg,#668a5b,#1f4d3a)]" />
          <div className="relative z-10 flex h-full flex-col justify-between p-12">
            <Brand inverse />
            <div className="max-w-lg">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-orangegko">Portal Warga Cluster Grand Kencana One</p>
              <h1 className="mt-4 text-5xl font-black leading-tight text-white">Satu pintu untuk warga terhubung.</h1>
              <p className="mt-5 text-lg leading-8 text-white/70">Kelola informasi lingkungan, keuangan, dan pengawasan dengan aman.</p>
            </div>
            <p className="text-sm text-white/50">Cluster Grand Kencana One</p>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10">
          <div className="w-full max-w-md">
            <div className="mb-10 lg:hidden"><Brand /></div>
            <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-leaf">
              <ArrowLeft className="h-4 w-4" /> Kembali
            </Link>
            <div className="rounded-[2rem] border border-forest/10 bg-white p-7 shadow-soft sm:p-9">
              <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-2xl bg-orangegko/10 text-orangegko">
                <LockKeyhole className="h-6 w-6" />
              </div>
              <h2 className="text-3xl font-black text-forest">Masuk portal</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Gunakan email dan kata sandi portal yang disiapkan pengelola.</p>

              <form className="mt-7 space-y-5" onSubmit={onSubmit}>
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-forest">Email</span>
                  <input
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    className="h-12 w-full rounded-xl border border-forest/15 px-4 outline-none transition focus:border-orangegko focus:ring-4 focus:ring-orangegko/10"
                    placeholder="nama@email.com"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-forest">Kata sandi</span>
                  <div className="relative">
                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      className="h-12 w-full rounded-xl border border-forest/15 px-4 pr-12 outline-none transition focus:border-orangegko focus:ring-4 focus:ring-orangegko/10"
                      placeholder="Masukkan kata sandi"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400"
                      aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>
                {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  aria-busy={loading}
                  className="h-12 w-full rounded-xl bg-forest font-bold text-white shadow-lg shadow-forest/15 transition hover:bg-[#173e2e] disabled:cursor-wait disabled:opacity-70"
                >
                  {loading ? (
                    <span className="inline-flex items-center justify-center gap-2">
                      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Sedang masuk...
                    </span>
                  ) : "Masuk"}
                </button>
              </form>
            </div>
            <p className="mt-5 text-sm leading-6 text-slate-500">
              <span className="font-bold text-forest">Privasi &amp; Keamanan CCTV:</span>{" "}
              Akses rekaman kamera hanya diperuntukkan bagi warga terdaftar
              Cluster Grand Kencana One (RT 01 / RW 006) guna kepentingan
              keamanan lingkungan. Dilarang merekam ulang, menyebarkan, atau
              menggunakan cuplikan video di luar kepentingan cluster tanpa izin
              pengurus.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-cream" />}>
      <LoginForm />
    </Suspense>
  );
}
