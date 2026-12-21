import { NextResponse } from "next/server";
import { getPortalSession } from "@/lib/portal-auth";
import { getPortalRole } from "@/lib/portal-session";
import { getEzvizAccessToken } from "@/lib/ezviz-token";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const session = await getPortalSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk kembali." }, { status: 401 });
  }
  if (getPortalRole(session) !== "portal") {
    return NextResponse.json({ error: "Akun ini tidak memiliki akses rekaman CCTV." }, { status: 403 });
  }

  try {
    const { accessToken } = await getEzvizAccessToken();
    return NextResponse.json(
      { token: accessToken },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Failed to load EZVIZ token", {
      message: error instanceof Error ? error.message : "Unknown EZVIZ token error",
    });
    return NextResponse.json({ error: "Token EZVIZ tidak tersedia." }, { status: 502 });
  }
}