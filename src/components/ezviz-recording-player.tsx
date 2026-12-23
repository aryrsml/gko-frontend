"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Camera, Play } from "lucide-react";

type CloudRecording = {
  seqId: string;
  startTime: string;
  stopTime: string | null;
};

type PlayerInstance = {
  reSize(width: number, height: number): void;
  stop(): Promise<void>;
};

function formatRecordingTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function formatPlaybackBegin(value: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}${part("month")}${part("day")}${part("hour")}${part("minute")}${part("second")}`;
}

function EzvizClipPlayer({ serial, recording }: { serial: string; recording: CloudRecording }) {
  const playerId = `ezviz-recording-player-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let active = true;
    let player: PlayerInstance | null = null;
    const controller = new AbortController();
    const resizeObserver = new ResizeObserver(() => {
      if (player && container.clientWidth && container.clientHeight) {
        player.reSize(container.clientWidth, container.clientHeight);
      }
    });
    resizeObserver.observe(container);

    async function initializePlayer() {
      try {
        const response = await fetch("/api/cctv-player-config", {
          signal: controller.signal,
          cache: "no-store",
        });
        const result = await response.json() as { accessToken?: string; error?: string };
        if (!response.ok || !result.accessToken) {
          throw new Error(result.error ?? "Konfigurasi pemutar EZVIZ gagal dimuat.");
        }

        const EZUIKit = (await import("ezuikit-js")).default;
        const playerContainer = containerRef.current;
        if (!active || !playerContainer) return;
        const playerDomain = process.env.NEXT_PUBLIC_EZVIZ_PLAYER_DOMAIN?.trim();
        if (!playerDomain) {
          throw new Error("Konfigurasi domain pemutar EZVIZ belum lengkap.");
        }
        const playbackHost = process.env.NEXT_PUBLIC_EZVIZ_PLAYBACK_HOST?.trim();
        if (!playbackHost) {
          throw new Error("Konfigurasi host playback EZVIZ belum lengkap.");
        }

        const playbackEnd = recording.stopTime
          ? `&end=${formatPlaybackBegin(recording.stopTime)}`
          : "";
        const playbackUrl = `ezopen://${playbackHost}/${serial}/1.cloud.rec?begin=${formatPlaybackBegin(recording.startTime)}${playbackEnd}`;
        type PlayerOptions = ConstructorParameters<typeof EZUIKit.EZUIKitPlayer>[0] & {
          env: { domain: string };
        };
        const playerOptions: PlayerOptions = {
          id: playerId,
          accessToken: result.accessToken,
          url: playbackUrl,
          width: playerContainer.clientWidth || 640,
          height: playerContainer.clientHeight || 360,
          env: { domain: playerDomain },
          template: window.matchMedia("(max-width: 640px)").matches ? "mobileRec" : "pcRec",
          staticPath: '/ezuikit_static',
          handleSuccess: () => {
            if (active) setLoading(false);
          },
          handleError: () => {
            if (active) {
              setLoading(false);
              setError("EZVIZ gagal memutar rekaman cloud ini.");
            }
          },
        };
        const playerInstance = new EZUIKit.EZUIKitPlayer(playerOptions);
        player = playerInstance;
        if (active) setLoading(false);
      } catch (playerError) {
        if (active && !controller.signal.aborted) {
          setLoading(false);
          setError(playerError instanceof Error ? playerError.message : "EZVIZ gagal memutar rekaman.");
        }
      }
    }

    void initializePlayer();
    return () => {
      active = false;
      controller.abort();
      resizeObserver.disconnect();
      if (player) {
        void player.stop().catch((stopError: unknown) => {
          console.error("Failed to stop EZVIZ recording player", stopError);
        });
      }
    };
  }, [playerId, recording, serial]);

  return (
    <div className="relative aspect-video w-full bg-black">
      <div id={playerId} ref={containerRef} className="h-full w-full" />
      {loading && (
        <div className="absolute inset-0 grid place-items-center text-sm font-semibold text-white/80">
          Memuat pemutar EZVIZ...
        </div>
      )}
      {error && (
        <div role="alert" className="absolute inset-x-0 bottom-0 bg-black/80 p-4 text-center text-sm font-semibold text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}

export function EzvizRecordingPlayer({ serial, date }: { serial: string; date: string }) {
  const [recordings, setRecordings] = useState<CloudRecording[]>([]);
  const [selectedRecording, setSelectedRecording] = useState<CloudRecording | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const playbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRecordings() {
      setLoading(true);
      setError(null);
      setRecordings([]);
      setSelectedRecording(null);
      try {
        const query = new URLSearchParams({ serial, date });
        const response = await fetch(`/api/cctv-cloud-recordings?${query}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const result = await response.json() as { recordings?: CloudRecording[]; error?: string };
        if (!response.ok || !result.recordings) {
          throw new Error(result.error ?? "Daftar rekaman cloud EZVIZ gagal dimuat.");
        }
        setRecordings(result.recordings);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : "Daftar rekaman cloud EZVIZ gagal dimuat.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadRecordings();
    return () => controller.abort();
  }, [date, serial]);

  useEffect(() => {
    if (selectedRecording) {
      playbackRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [selectedRecording]);

  return (
    <div className="grid gap-5">
      {selectedRecording && (
        <div ref={playbackRef} className="scroll-mt-24">
          <EzvizClipPlayer
            key={`${serial}-${selectedRecording.seqId}-${selectedRecording.startTime}-${selectedRecording.stopTime ?? "ongoing"}`}
            serial={serial}
            recording={selectedRecording}
          />
        </div>
      )}
      <div className="rounded-2xl border border-forest/10 bg-cream/60 p-4 sm:p-5">
        <h3 className="text-sm font-bold text-forest">Rekaman cloud yang tersedia</h3>
        {loading && <p className="mt-3 text-sm text-slate-500">Memuat daftar rekaman...</p>}
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
        {!loading && !error && recordings.length === 0 && (
          <p className="mt-3 text-sm text-slate-500">Tidak ada rekaman cloud pada tanggal ini.</p>
        )}
        {recordings.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {recordings.map((recording, index) => {
              const isSelected = selectedRecording === recording;
              return (
                <button
                  key={`${recording.seqId}-${recording.startTime}-${recording.stopTime ?? "ongoing"}-${index}`}
                  type="button"
                  onClick={() => setSelectedRecording(recording)}
                  aria-pressed={isSelected}
                  aria-label={`Putar rekaman cloud ${formatRecordingTime(recording.startTime)}`}
                  className={`overflow-hidden rounded-xl border bg-white text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf ${
                    isSelected ? "border-leaf ring-2 ring-leaf/30" : "border-forest/10 hover:border-leaf/60"
                  }`}
                >
                  <span className="relative block aspect-video bg-forest/10">
                    <Camera className="absolute inset-0 m-auto h-8 w-8 text-forest/40" aria-hidden="true" />
                    <span className="absolute bottom-2 right-2 rounded-full bg-black/70 p-1.5 text-white">
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </span>
                  <span className="block p-3">
                    <span className="block text-xs font-bold text-forest">
                      {formatRecordingTime(recording.startTime)}
                    </span>
                    {recording.stopTime && (
                      <span className="mt-1 block text-[11px] text-slate-500">
                        Sampai {formatRecordingTime(recording.stopTime)}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
