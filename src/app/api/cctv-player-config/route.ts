import { NextResponse } from "next/server";
import { getPortalSession } from "@/lib/portal-auth";
import { getPortalRole } from "@/lib/portal-session";

export async function GET() {
  const session = await getPortalSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk kembali." }, { status: 401 });
  }
  if (getPortalRole(session) !== "portal") {
    return NextResponse.json({ error: "Akun ini tidak memiliki akses rekaman CCTV." }, { status: 403 });
  }

  const accessToken = process.env.EZVIZ_ACCESS_TOKEN?.trim();
  if (!accessToken) {
    console.error("EZVIZ access token is not configured");
    return NextResponse.json({ error: "Konfigurasi EZVIZ belum lengkap." }, { status: 500 });
  }

  return NextResponse.json(
    { accessToken },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
