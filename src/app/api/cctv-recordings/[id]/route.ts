import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { NextResponse } from "next/server";
import { getPortalSession } from "@/lib/portal-auth";
import { getPortalRole } from "@/lib/portal-session";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const mappedCameraNames = [
  "EZVIZ_BATTERY_BD9491118",
  "EZVIZ_BATTERY_BD9491088",
  "EZVIZ_POWERED_C48930493",
  "EZVIZ_BATTERY_BD9491129",
];

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getPortalSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk kembali." }, { status: 401 });
  }
  if (getPortalRole(session) !== "portal") {
    return NextResponse.json({ error: "Akun ini tidak memiliki akses rekaman CCTV." }, { status: 403 });
  }

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "ID rekaman tidak valid." }, { status: 400 });
  }

  const endpoint = process.env.B2_ENDPOINT?.trim();
  const bucket = process.env.B2_BUCKET?.trim();
  const region = process.env.B2_REGION?.trim();
  const keyId = process.env.B2_KEY_ID?.trim();
  const applicationKey = process.env.B2_APPLICATION_KEY?.trim();
  if (!endpoint || !bucket || !region || !keyId || !applicationKey) {
    console.error("Backblaze B2 server credentials are not fully configured");
    return NextResponse.json({ error: "Konfigurasi storage rekaman CCTV belum lengkap." }, { status: 500 });
  }
  try {
    if (new URL(endpoint).protocol !== "https:") {
      return NextResponse.json({ error: "Endpoint storage CCTV harus menggunakan HTTPS." }, { status: 500 });
    }
  } catch {
    return NextResponse.json({ error: "Endpoint storage CCTV tidak valid." }, { status: 500 });
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    console.error("Supabase server credentials are not configured for CCTV");
    return NextResponse.json({ error: "Konfigurasi Supabase server belum lengkap." }, { status: 500 });
  }

  const supabase = createAdminClient();
  const { data: recording, error: recordingError } = await supabase
    .from("cctv_recordings")
    .select("clip_key")
    .eq("id", id)
    .in("camera_name", mappedCameraNames)
    .maybeSingle();

  if (recordingError) {
    console.error("Failed to load CCTV recording path", {
      code: recordingError.code,
      message: recordingError.message,
    });
    return NextResponse.json({ error: "Data rekaman CCTV gagal dimuat." }, { status: 500 });
  }
  if (!recording) {
    return NextResponse.json({ error: "Rekaman CCTV tidak ditemukan." }, { status: 404 });
  }

  const objectKey = recording.clip_key.replace(/^\/+/, "");
  if (!objectKey) {
    console.error("CCTV recording has an empty B2 clip key", { id });
    return NextResponse.json({ error: "Path rekaman CCTV tidak valid." }, { status: 500 });
  }

  const storage = new S3Client({
    endpoint,
    region,
    forcePathStyle: true,
    credentials: {
      accessKeyId: keyId,
      secretAccessKey: applicationKey,
    },
  });
  let url: string;
  try {
    url = await getSignedUrl(
      storage,
      new GetObjectCommand({ Bucket: bucket, Key: objectKey }),
      { expiresIn: 3600 },
    );
  } catch (error) {
    console.error("Failed to create B2 CCTV recording URL", {
      message: error instanceof Error ? error.message : "Unknown signing error",
    });
    return NextResponse.json({ error: "URL rekaman CCTV gagal dibuat." }, { status: 502 });
  }

  return NextResponse.json(
    { url },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
