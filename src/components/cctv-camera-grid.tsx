"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Camera, MapPin, Play, Video, X } from "lucide-react";
import { EzvizRecordingPlayer } from "@/components/ezviz-recording-player";

export type CctvRecording = {
  id: number | string;
  camera_name: string;
  recorded_at: string;
  duration_sec: number;
};

export type CctvCamera = {
  name: string;
  location: string;
  image: string;
  cameraName?: string;
  ezvizSerial?: string;
  recordings?: CctvRecording[];
};

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function getRecordingYear(value: string) {
  return getRecordingDate(value).slice(0, 4);
}

function getRecordingMonth(value: string) {
  return getRecordingDate(value).slice(5, 7);
}

function getRecordingDate(value: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

function getJakartaDateOffset(daysFromToday: number) {
  const [year, month, day] = getRecordingDate(new Date().toISOString()).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + daysFromToday, 12)).toISOString().slice(0, 10);
}

function formatMonth(month: string) {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    timeZone: "Asia/Jakarta",
  }).format(new Date(Date.UTC(2026, Number(month) - 1, 15, 12)));
}

function formatDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}

function formatRecordingRange(recording: CctvRecording) {
  const end = new Date(new Date(recording.recorded_at).getTime() + recording.duration_sec * 1000);
  return `${formatDateTime(recording.recorded_at)} – ${formatDateTime(end.toISOString())}`;
}

export function CctvCameraGrid({ cameras }: { cameras: CctvCamera[] }) {
  const [selectedCamera, setSelectedCamera] = useState<CctvCamera | null>(null);
  const [playerScrollRequest, setPlayerScrollRequest] = useState(0);
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedRecordingId, setSelectedRecordingId] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const playerRef = useRef<HTMLElement | null>(null);

  const recordings = selectedCamera?.recordings ?? [];
  const isEzvizBattery = selectedCamera?.cameraName?.startsWith("EZVIZ_BATTERY_BD") ?? false;
  const minEzvizDate = getJakartaDateOffset(-7);
  const maxEzvizDate = getJakartaDateOffset(-1);
  const availableYears = Array.from(new Set(recordings.map((recording) => getRecordingYear(recording.recorded_at))))
    .sort((left, right) => Number(right) - Number(left));
  const availableMonths = Array.from(new Set(
    recordings
      .filter((recording) => getRecordingYear(recording.recorded_at) === selectedYear)
      .map((recording) => getRecordingMonth(recording.recorded_at)),
  )).sort();
  const monthRecordings = recordings.filter((recording) =>
    getRecordingYear(recording.recorded_at) === selectedYear &&
    getRecordingMonth(recording.recorded_at) === selectedMonth,
  );
  const availableDates = Array.from(new Set(monthRecordings.map((recording) => getRecordingDate(recording.recorded_at))))
    .sort();
  const dateRecordings = monthRecordings.filter((recording) => getRecordingDate(recording.recorded_at) === selectedDate);
  const selectedRecording = recordings.find((recording) => String(recording.id) === selectedRecordingId);

  useEffect(() => {
    if (playerScrollRequest > 0) {
      playerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [playerScrollRequest]);

  useEffect(() => {
    const recordingId = selectedRecordingId;
    if (!recordingId || isEzvizBattery) {
      setVideoUrl(null);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const endpoint = `/api/cctv-recordings/${encodeURIComponent(recordingId)}`;
    async function loadVideo() {
      setLoading(true);
      setVideoUrl(null);
      setError(null);
      try {
        const response = await fetch(endpoint, { signal: controller.signal });
        const result = await response.json() as { url?: string; error?: string };
        if (!response.ok || !result.url) {
          throw new Error(result.error ?? "Video gagal dimuat.");
        }
        setVideoUrl(result.url);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : "Video gagal dimuat.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadVideo();
    return () => controller.abort();
  }, [isEzvizBattery, selectedRecordingId]);

  function chooseCamera(camera: CctvCamera) {
    setSelectedCamera(camera);
    setPlayerScrollRequest((request) => request + 1);
    if (camera.cameraName?.startsWith("EZVIZ_BATTERY_BD")) {
      setSelectedYear("");
      setSelectedMonth("");
      setSelectedDate(maxEzvizDate);
      setSelectedRecordingId(null);
      return;
    }

    const firstRecording = camera.recordings?.[0];
    if (!firstRecording) {
      setSelectedYear("");
      setSelectedMonth("");
      setSelectedDate("");
      setSelectedRecordingId(null);
      return;
    }

    setSelectedYear(getRecordingYear(firstRecording.recorded_at));
    setSelectedMonth(getRecordingMonth(firstRecording.recorded_at));
    setSelectedDate(getRecordingDate(firstRecording.recorded_at));
    setSelectedRecordingId(String(firstRecording.id));
  }

  function chooseYear(year: string) {
    const months = Array.from(new Set(
      recordings
        .filter((recording) => getRecordingYear(recording.recorded_at) === year)
        .map((recording) => getRecordingMonth(recording.recorded_at)),
    )).sort();
    const month = months[months.length - 1];
    const firstRecording = recordings.find((recording) =>
      getRecordingYear(recording.recorded_at) === year &&
      getRecordingMonth(recording.recorded_at) === month,
    );
    setSelectedYear(year);
    setSelectedMonth(month ?? "");
    if (firstRecording) {
      setSelectedDate(getRecordingDate(firstRecording.recorded_at));
      setSelectedRecordingId(String(firstRecording.id));
    }
  }

  function chooseMonth(month: string) {
    const firstRecording = recordings.find((recording) =>
      getRecordingYear(recording.recorded_at) === selectedYear &&
      getRecordingMonth(recording.recorded_at) === month,
    );
    setSelectedMonth(month);
    if (firstRecording) {
      setSelectedDate(getRecordingDate(firstRecording.recorded_at));
      setSelectedRecordingId(String(firstRecording.id));
    }
  }

  function chooseDate(date: string) {
    if (isEzvizBattery) {
      if (date < minEzvizDate || date > maxEzvizDate) return;
      setSelectedDate(date);
      return;
    }

    const firstRecording = recordings.find((recording) => getRecordingDate(recording.recorded_at) === date);
    setSelectedDate(date);
    setSelectedYear(date.slice(0, 4));
    setSelectedMonth(date.slice(5, 7));
    if (firstRecording) setSelectedRecordingId(String(firstRecording.id));
  }

  function closePlayer() {
    setSelectedCamera(null);
    setSelectedYear("");
    setSelectedMonth("");
    setSelectedDate("");
    setSelectedRecordingId(null);
    setVideoUrl(null);
    setLoading(false);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      <section className="grid gap-5 sm:grid-cols-2" aria-label="Kamera CCTV">
        {cameras.map((camera, index) => {
          const isEzvizBatteryCamera = camera.cameraName?.startsWith("EZVIZ_BATTERY_BD") ?? false;
          const canPlay = Boolean(isEzvizBatteryCamera || (camera.cameraName && camera.recordings?.length));
          const isSelected = selectedCamera?.image === camera.image;
          return (
            <article
              key={camera.image}
              className={`overflow-hidden rounded-[1.5rem] border bg-white shadow-sm transition-shadow hover:shadow-md ${isSelected ? "border-leaf ring-2 ring-leaf/20" : "border-forest/10"}`}
            >
              <button
                type="button"
                onClick={() => canPlay && chooseCamera(camera)}
                disabled={!canPlay}
                aria-label={canPlay ? `Lihat rekaman ${camera.name}, ${camera.location}` : `${camera.name}, ${camera.location}; belum ada rekaman`}
                className={`relative block aspect-video w-full overflow-hidden bg-slate-100 text-left ${canPlay ? "cursor-pointer" : "cursor-default"}`}
              >
                <Image
                  src={camera.image}
                  alt={`Gambar CCTV ${camera.name}`}
                  fill
                  priority={index < 2}
                  sizes="(max-width: 640px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
                <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
                  {canPlay ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Camera className="h-3.5 w-3.5" aria-hidden="true" />}
                  {isEzvizBatteryCamera
                    ? "EZVIZ"
                    : canPlay ? `${camera.recordings?.length} rekaman` : "Pratinjau"}
                </div>
                {canPlay && (
                  <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 p-4 text-sm font-bold text-white">
                    <Video className="h-4 w-4" aria-hidden="true" />
                    {isEzvizBatteryCamera ? "Klik untuk memutar EZVIZ" : "Klik untuk memutar rekaman"}
                  </div>
                )}
              </button>
              <div className="flex items-center justify-between gap-4 p-5">
                <div>
                  <h3 className="font-black text-forest">{camera.name}</h3>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
                    <MapPin className="h-4 w-4 text-leaf" aria-hidden="true" />
                    {camera.location}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-cream px-3 py-2 font-mono text-xs font-bold text-forest">
                  CAM-{String(index + 1).padStart(2, "0")}
                </span>
              </div>
            </article>
          );
        })}
      </section>

      {selectedCamera && (
        <section
          ref={playerRef}
          className="mt-6 scroll-mt-5 overflow-hidden rounded-[1.5rem] border border-forest/10 bg-white shadow-sm"
          aria-label="Pemutar rekaman CCTV"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-forest/10 p-5 sm:px-6">
            <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-leaf">Pemutar rekaman</p>
                <h2 className="mt-1 text-xl font-black text-forest">{selectedCamera.name} · {selectedCamera.location}</h2>
              </div>
              <button
                type="button"
                onClick={closePlayer}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-forest/10 px-3 py-2 text-sm font-bold text-forest transition-colors hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf"
                aria-label="Tutup pemutar rekaman"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Tutup</span>
              </button>
            </div>
            {isEzvizBattery && selectedCamera.ezvizSerial && (
              <label className="grid w-full gap-1.5 rounded-2xl border border-forest/10 bg-cream/60 p-4 text-xs font-bold text-slate-500 sm:grid-cols-[1fr_auto] sm:items-center">
                Pilih tanggal rekaman (H-7 sampai H-1)
                <input
                  type="date"
                  value={selectedDate}
                  min={minEzvizDate}
                  max={maxEzvizDate}
                  onChange={(event) => chooseDate(event.target.value)}
                  className="rounded-xl border border-forest/15 bg-white px-3 py-2.5 text-sm font-semibold text-forest outline-none focus:border-leaf"
                />
              </label>
            )}
            {recordings.length > 0 && !isEzvizBattery && (
              <div className="grid w-full min-w-0 gap-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <label className="grid min-w-0 gap-1.5 text-xs font-bold text-slate-500">
                    Tahun
                    <select
                      value={selectedYear}
                      onChange={(event) => chooseYear(event.target.value)}
                      className="w-full min-w-0 rounded-xl border border-forest/15 bg-white px-3 py-2.5 text-sm font-semibold text-forest outline-none focus:border-leaf"
                    >
                      {availableYears.map((year) => <option key={year} value={year}>{year}</option>)}
                    </select>
                  </label>
                  <label className="grid min-w-0 gap-1.5 text-xs font-bold text-slate-500">
                    Bulan
                    <select
                      value={selectedMonth}
                      onChange={(event) => chooseMonth(event.target.value)}
                      className="w-full min-w-0 rounded-xl border border-forest/15 bg-white px-3 py-2.5 text-sm font-semibold text-forest outline-none focus:border-leaf"
                    >
                      {availableMonths.map((month) => <option key={month} value={month}>{formatMonth(month)}</option>)}
                    </select>
                  </label>
                  <label className="col-span-2 grid min-w-0 gap-1.5 text-xs font-bold text-slate-500 sm:col-span-1">
                    Tanggal
                    <select
                      value={selectedDate}
                      onChange={(event) => chooseDate(event.target.value)}
                      className="w-full min-w-0 rounded-xl border border-forest/15 bg-white px-3 py-2.5 text-sm font-semibold text-forest outline-none focus:border-leaf"
                    >
                      {availableDates.map((date) => <option key={date} value={date}>{formatDate(date)}</option>)}
                    </select>
                  </label>
                </div>
                <label className="grid gap-1.5 text-xs font-bold text-slate-500">
                  Rentang waktu
                  <select
                    value={selectedRecordingId ?? ""}
                    onChange={(event) => setSelectedRecordingId(event.target.value)}
                    className="w-full min-w-0 max-w-full rounded-xl border border-forest/15 bg-white px-3 py-2.5 text-sm font-semibold text-forest outline-none focus:border-leaf"
                  >
                    {dateRecordings.map((recording) => (
                      <option key={String(recording.id)} value={String(recording.id)}>
                        {formatRecordingRange(recording)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>
          <div className="bg-black">
            {isEzvizBattery && selectedCamera.ezvizSerial && (
              <EzvizRecordingPlayer
                key={`${selectedCamera.ezvizSerial}-${selectedDate}`}
                serial={selectedCamera.ezvizSerial}
                date={selectedDate}
              />
            )}
            {!isEzvizBattery && loading && <div className="p-12 text-center text-sm font-semibold text-white/80">Memuat rekaman...</div>}
            {!isEzvizBattery && error && <div role="alert" className="p-12 text-center text-sm font-semibold text-red-300">{error}</div>}
            {!isEzvizBattery && !loading && !error && videoUrl && (
              <video
                key={videoUrl}
                className="aspect-video max-h-[75vh] w-full"
                src={videoUrl}
                controls
                autoPlay
                playsInline
                aria-label={`Rekaman CCTV ${selectedCamera.name}${selectedRecording ? ` ${formatDateTime(selectedRecording.recorded_at)}` : ""}`}
              />
            )}
            {!isEzvizBattery && !loading && !error && recordings.length === 0 && (
              <div className="p-12 text-center text-sm font-semibold text-white/80">Belum ada rekaman untuk kamera ini.</div>
            )}
          </div>
        </section>
      )}
    </>
  );
}
