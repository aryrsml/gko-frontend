import { NextRequest, NextResponse } from "next/server";
import { getPortalSession } from "@/lib/portal-auth";
import { getPortalRole } from "@/lib/portal-session";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const validPeriod = /^\d{4}-(0[1-9]|1[0-2])$/;

export async function GET(request: NextRequest) {
  const session = await getPortalSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk kembali." }, { status: 401 });
  }
  if (getPortalRole(session) !== "portal") {
    return NextResponse.json({ error: "Akun ini tidak memiliki akses laporan." }, { status: 403 });
  }

  const period = request.nextUrl.searchParams.get("periode") ?? "";
  if (!validPeriod.test(period)) {
    return NextResponse.json({ error: "Periode laporan tidak valid." }, { status: 400 });
  }

  const bucket = process.env.LAPORAN_STORAGE_BUCKET?.trim();
  if (!bucket) {
    console.error("Finance workbook storage bucket is not configured");
    return NextResponse.json({ error: "Storage file laporan belum dikonfigurasi." }, { status: 500 });
  }

  let supabase: ReturnType<typeof createAdminClient>;
  try {
    supabase = createAdminClient();
  } catch (error) {
    console.error("Invalid Supabase server configuration for finance download", {
      message: error instanceof Error ? error.message : "Unknown configuration error",
    });
    return NextResponse.json({ error: "Konfigurasi Supabase server tidak valid." }, { status: 500 });
  }

  const { data: upload, error: uploadError } = await supabase
    .from("laporan_upload")
    .select("nama_file, storage_path")
    .eq("periode", period)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (uploadError) {
    console.error("Failed to load finance workbook for download", {
      code: uploadError.code,
      message: uploadError.message,
    });
    return NextResponse.json({ error: "Data file laporan gagal dimuat." }, { status: 500 });
  }
  if (!upload) {
    return NextResponse.json({ error: "File Excel untuk periode ini tidak ditemukan." }, { status: 404 });
  }

  const { data, error: signedUrlError } = await supabase.storage
    .from(bucket)
    .createSignedUrl(upload.storage_path, 60, { download: upload.nama_file });
  if (signedUrlError) {
    console.error("Failed to create finance workbook download URL", {
      message: signedUrlError.message,
    });
    return NextResponse.json({ error: "Tautan unduh file Excel gagal dibuat." }, { status: 502 });
  }

  return NextResponse.redirect(data.signedUrl, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
