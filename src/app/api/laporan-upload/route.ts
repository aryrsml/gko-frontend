import { randomUUID } from "node:crypto";
import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { getPortalSession } from "@/lib/portal-auth";
import { getPortalRole } from "@/lib/portal-session";
import { parseFinanceReport } from "@/lib/finance-report-parser";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const maxFileSize = 15 * 1024 * 1024;
const allowedFilename = /^(\d{4})(0[1-9]|1[0-2])_lapkeugko\.xlsx$/;

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}

function cellValue(value: ExcelJS.CellValue): unknown {
  if (value && typeof value === "object" && "result" in value) return value.result;
  if (value && typeof value === "object" && "richText" in value) {
    return value.richText.map((part) => part.text).join("");
  }
  return value;
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 403 });
  }

  const session = await getPortalSession();
  if (!session) return NextResponse.json({ error: "Silakan masuk kembali." }, { status: 401 });
  if (getPortalRole(session) !== "finance_uploader") {
    return NextResponse.json({ error: "Akun ini tidak memiliki akses upload." }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Form upload tidak valid." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Pilih file laporan .xlsx." }, { status: 400 });
  }
  const match = allowedFilename.exec(file.name);
  if (!match) {
    return NextResponse.json(
      { error: "Nama file harus berformat YYYYMM_lapkeugko.xlsx dengan bulan 01–12." },
      { status: 400 },
    );
  }
  if (file.size === 0 || file.size > maxFileSize) {
    return NextResponse.json({ error: "Ukuran file harus lebih dari 0 dan maksimal 15 MB." }, { status: 413 });
  }

  const fileBytes = await file.arrayBuffer();
  const bytes = Buffer.from(fileBytes);
  if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    return NextResponse.json({ error: "File bukan workbook .xlsx yang valid." }, { status: 400 });
  }

  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(fileBytes);
  } catch {
    return NextResponse.json({ error: "Workbook .xlsx tidak dapat dibaca." }, { status: 422 });
  }

  const laporanName = process.env.SHEET_LAPORAN ?? "laporan";
  const iplName = process.env.SHEET_IPL ?? "listPembayaran";
  const laporanSheet = workbook.getWorksheet(laporanName);
  const iplSheet = workbook.getWorksheet(iplName);
  if (!laporanSheet || !iplSheet) {
    return NextResponse.json({
      error: `Workbook wajib memiliki sheet "${laporanName}" dan "${iplName}".`,
    }, { status: 422 });
  }
  if (
    laporanSheet.rowCount > 5000 ||
    iplSheet.rowCount > 5000 ||
    laporanSheet.columnCount > 20 ||
    iplSheet.columnCount > 20
  ) {
    return NextResponse.json({ error: "Ukuran sheet melebihi batas yang didukung." }, { status: 422 });
  }

  const toGrid = (sheet: ExcelJS.Worksheet): unknown[][] =>
    Array.from({ length: sheet.rowCount }, (_, rowIndex) => {
      const row = sheet.getRow(rowIndex + 1);
      return Array.from({ length: sheet.columnCount }, (_, columnIndex) =>
        cellValue(row.getCell(columnIndex + 1).value),
      );
    });
  const parsed = parseFinanceReport({
    laporan: toGrid(laporanSheet),
    ipl: toGrid(iplSheet),
    fileName: file.name,
  });
  if (!parsed.data) {
    return NextResponse.json({
      error: "Isi laporan tidak sesuai dengan format yang diharapkan.",
      details: parsed.errors,
    }, { status: 422 });
  }

  const bucket = process.env.LAPORAN_STORAGE_BUCKET?.trim();
  if (!bucket) {
    return NextResponse.json({ error: "LAPORAN_STORAGE_BUCKET belum dikonfigurasi di server." }, { status: 500 });
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    return NextResponse.json({ error: "Konfigurasi Supabase server belum lengkap." }, { status: 500 });
  }

  let supabase: ReturnType<typeof createAdminClient>;
  try {
    supabase = createAdminClient();
  } catch (error) {
    console.error("Invalid Supabase server configuration", {
      message: error instanceof Error ? error.message : "Unknown configuration error",
    });
    return NextResponse.json({ error: "Konfigurasi Supabase server tidak valid." }, { status: 500 });
  }
  const { error: bucketError } = await supabase.storage.getBucket(bucket);
  if (bucketError) {
    console.error("Finance upload bucket is unavailable", {
      bucket,
      message: bucketError.message,
    });
    return NextResponse.json({ error: "Storage laporan belum tersedia. Pastikan bucket privat sudah dibuat." }, { status: 500 });
  }

  const storagePath = `${parsed.data.periode}/${randomUUID()}_${file.name}`;
  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(storagePath, bytes, {
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      upsert: false,
    });
  if (uploadError) {
    console.error("Failed to upload finance workbook", {
      code: uploadError.name,
      message: uploadError.message,
    });
    return NextResponse.json({ error: "File gagal disimpan ke Supabase Storage." }, { status: 502 });
  }

  const { data: result, error: syncError } = await supabase.rpc("sync_laporan_upload", {
    p: { ...parsed.data, source_file: file.name },
    p_storage_path: storagePath,
  });
  if (syncError) {
    const { error: removeError } = await supabase.storage.from(bucket).remove([storagePath]);
    console.error("Failed to sync uploaded finance workbook", {
      code: syncError.code,
      message: syncError.message,
      cleanupError: removeError?.message,
    });
    return NextResponse.json({ error: "File tersimpan, tetapi proses sinkronisasi ke database gagal." }, { status: 502 });
  }

  return NextResponse.json({
    ok: true,
    periode: parsed.data.periode,
    warnings: parsed.warnings,
    result,
  });
}
