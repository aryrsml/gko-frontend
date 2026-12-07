"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton({ mobile = false }: { mobile?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function logout() {
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        setError("Tidak dapat keluar. Silakan coba lagi.");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Server tidak dapat dihubungi.");
    }
  }

  return (
    <div className={mobile ? "relative flex min-w-0 flex-1 justify-center" : ""}>
      <button
        onClick={logout}
        className={
          mobile
            ? "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 text-[10px] font-bold text-slate-600 hover:bg-red-50 hover:text-red-700"
            : "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-600 hover:bg-red-50 hover:text-red-700"
        }
      >
        <LogOut className="h-4 w-4" />
        Keluar
      </button>
      {error && (
        <p
          role="alert"
          className={
            mobile
              ? "absolute bottom-full right-0 mb-2 w-52 rounded-lg bg-white p-2 text-xs text-red-700 shadow-soft"
              : "px-3 text-xs text-red-700"
          }
        >
          {error}
        </p>
      )}
    </div>
  );
}
