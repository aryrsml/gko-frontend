import { NextResponse } from "next/server";
import { getEzvizAccessToken } from "@/lib/ezviz-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const { expiresAt } = await getEzvizAccessToken();
    return NextResponse.json(
      { ok: true, expiresAt },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("EZVIZ scheduled token refresh failed", {
      message: error instanceof Error ? error.message : "Unknown EZVIZ token error",
    });
    return NextResponse.json({ error: "EZVIZ token refresh failed." }, { status: 502 });
  }
}
