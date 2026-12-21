import { NextResponse } from "next/server";
import { getPortalSession } from "@/lib/portal-auth";
import { getPortalRole } from "@/lib/portal-session";
import { getEzvizAccessToken } from "@/lib/ezviz-token";

export const runtime = "nodejs";

const cameraSerials = new Set(
  (process.env.EZVIZ_CAMERA_SERIALS ?? "")
    .split(",")
    .map((serial) => serial.trim())
    .filter(Boolean),
);

type CloudRecording = {
  seqId: string;
  startTime: string;
  stopTime: string | null;
};

type CloudRecordFile = Record<string, unknown> & {
  startTime: string | number;
  endTime?: string | number;
};

const MAX_RECORDING_PAGES = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getJakartaDate(value: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function offsetJakartaDate(days: number) {
  const [year, month, day] = getJakartaDate(new Date()).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days, 12)).toISOString().slice(0, 10);
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const parsedValue = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  const date = new Date(parsedValue);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getRecordingFiles(payload: Record<string, unknown>): {
  files: CloudRecordFile[];
  isAll: boolean;
  nextFileTime: number | null;
} {
  const data = payload.data;
  if (Array.isArray(data)) {
    return { files: data as CloudRecordFile[], isAll: true, nextFileTime: null };
  }
  if (!isRecord(data)) {
    return { files: [], isAll: true, nextFileTime: null };
  }
  if (data.files !== undefined && !Array.isArray(data.files)) {
    throw new Error("Respons daftar rekaman EZVIZ tidak memiliki daftar file yang valid.");
  }

  const nextFileTime = Number(data.nextFileTime);
  return {
    files: (data.files ?? []) as CloudRecordFile[],
    isAll: data.isAll === true,
    nextFileTime: Number.isFinite(nextFileTime) && nextFileTime > 0 ? nextFileTime : null,
  };
}

function getCloudRecordings(files: CloudRecordFile[], date: string): CloudRecording[] {
  const dayStart = new Date(`${date}T00:00:00+07:00`).getTime();
  const dayEnd = new Date(`${date}T23:59:59.999+07:00`).getTime();
  const recordings: CloudRecording[] = [];
  for (const [index, item] of files.entries()) {
    if (!isRecord(item)) {
      throw new Error("Format daftar rekaman EZVIZ tidak valid.");
    }

    const startTime = parseDate(item.startTime);
    if (!startTime) {
      throw new Error("Data rekaman EZVIZ tidak memiliki waktu mulai yang valid.");
    }

    const stopTime = parseDate(item.stopTime);
    const endTime = parseDate(item.endTime);
    const recordingEnd = stopTime ?? endTime;
    if (startTime.getTime() > dayEnd || (recordingEnd && recordingEnd.getTime() < dayStart)) continue;

    const clippedStartTime = Math.max(startTime.getTime(), dayStart);
    const clippedEndTime = recordingEnd
      ? Math.min(recordingEnd.getTime(), dayEnd)
      : null;
    const identifier = item.fileId ?? item.seqId ?? item.downloadPath;
    recordings.push({
      seqId: String(identifier ?? `${startTime.getTime()}-${index}`),
      startTime: new Date(clippedStartTime).toISOString(),
      stopTime: clippedEndTime === null ? null : new Date(clippedEndTime).toISOString(),
    });
  }

  return recordings.sort((left, right) => right.startTime.localeCompare(left.startTime));
}

export async function GET(request: Request) {
  const session = await getPortalSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk kembali." }, { status: 401 });
  }
  if (getPortalRole(session) !== "portal") {
    return NextResponse.json({ error: "Akun ini tidak memiliki akses rekaman CCTV." }, { status: 403 });
  }
  if (cameraSerials.size === 0) {
    console.error("EZVIZ camera serials are not configured");
    return NextResponse.json({ error: "Konfigurasi kamera EZVIZ belum lengkap." }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const serial = searchParams.get("serial") ?? "";
  const date = searchParams.get("date") ?? "";
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : null;
  if (!cameraSerials.has(serial)) {
    return NextResponse.json({ error: "Kamera EZVIZ tidak valid." }, { status: 400 });
  }
  if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    return NextResponse.json({ error: "Tanggal rekaman tidak valid." }, { status: 400 });
  }
  if (date < offsetJakartaDate(-7) || date > offsetJakartaDate(-1)) {
    return NextResponse.json({ error: "Tanggal rekaman hanya tersedia dari H-7 sampai H-1." }, { status: 400 });
  }

  const recordingsEndpoint = process.env.EZVIZ_RECORDINGS_ENDPOINT?.trim();
  if (!recordingsEndpoint) {
    console.error("EZVIZ recordings endpoint is not configured");
    return NextResponse.json({ error: "Konfigurasi EZVIZ belum lengkap." }, { status: 500 });
  }

  let accessToken: string;
  try {
    ({ accessToken } = await getEzvizAccessToken());
  } catch (error) {
    console.error("Failed to load EZVIZ token for cloud recordings", {
      message: error instanceof Error ? error.message : "Unknown EZVIZ token error",
    });
    return NextResponse.json({ error: "Konfigurasi EZVIZ belum lengkap." }, { status: 502 });
  }

  const startTime = new Date(`${date}T00:00:00+07:00`).getTime();
  const endTime = new Date(`${date}T23:59:59.999+07:00`).getTime();
  const formData = new URLSearchParams({
    accessToken,
    deviceSerial: serial,
    channelNo: "1",
    recType: "1",
    version: "2.0",
    startTime: String(startTime),
    endTime: String(endTime),
  });
  const files: CloudRecordFile[] = [];
  try {
    for (let page = 0; page < MAX_RECORDING_PAGES; page += 1) {
      const response = await fetch(recordingsEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString(),
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      });
      if (!response.ok) {
        console.error("EZVIZ cloud recordings request failed", { status: response.status });
        return NextResponse.json({ error: "Daftar rekaman cloud EZVIZ gagal dimuat." }, { status: 502 });
      }

      const payload: unknown = await response.json();
      if (!isRecord(payload)) {
        console.error("EZVIZ cloud recordings response is invalid");
        return NextResponse.json({ error: "Respons rekaman cloud EZVIZ tidak valid." }, { status: 502 });
      }
      if (String(payload.code ?? "") !== "200") {
        console.error("EZVIZ cloud recordings API returned an error", { code: String(payload.code ?? "missing") });
        return NextResponse.json({ error: "EZVIZ gagal mengambil daftar rekaman cloud." }, { status: 502 });
      }

      const result = getRecordingFiles(payload);
      files.push(...result.files);
      if (result.isAll || result.nextFileTime === null) break;
      const currentStartTime = Number(formData.get("startTime"));
      if (result.nextFileTime <= currentStartTime) {
        throw new Error("EZVIZ returned a non-advancing recording cursor.");
      }
      if (result.nextFileTime >= endTime) break;
      formData.set("startTime", String(result.nextFileTime));

      if (page === MAX_RECORDING_PAGES - 1) {
        console.error("EZVIZ cloud recordings pagination limit reached");
        return NextResponse.json({ error: "Daftar rekaman cloud EZVIZ terlalu besar untuk dimuat." }, { status: 502 });
      }
    }
  } catch (error) {
    console.error("EZVIZ cloud recordings request failed", {
      name: error instanceof Error ? error.name : "Unknown request error",
    });
    return NextResponse.json({ error: "Layanan rekaman cloud EZVIZ tidak dapat dihubungi." }, { status: 502 });
  }

  try {
    const recordings = getCloudRecordings(files, date);
    return NextResponse.json(
      { recordings },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Failed to parse EZVIZ cloud recordings", {
      message: error instanceof Error ? error.message : "Unknown response error",
    });
    return NextResponse.json({ error: "Data rekaman cloud EZVIZ tidak valid." }, { status: 502 });
  }
}
