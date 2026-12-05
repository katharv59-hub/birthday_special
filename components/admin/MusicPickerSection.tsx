"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  BUILTIN_MUSIC_TRACKS,
  findBuiltinTrack,
  getRecommendedTracks,
  MUSIC_CATEGORIES,
  type BuiltinMusicTrack,
  type MusicCategory,
} from "@/lib/audio/musicCatalog";
import {
  buildMusicIdentityKey,
  clampTrimWindow,
  formatAudioTime,
} from "@/lib/audio/playbackMath";
import { soundEngine, type PlaybackSnapshot } from "@/lib/audio/soundEngine";
import { AudioTrimmer } from "@/components/admin/AudioTrimmer";
import type {
  CustomAudioTrack,
  ExperienceLanguage,
  ExperienceMood,
  MusicConfig,
} from "@/lib/schema/profile";

interface MusicPickerSectionProps {
  profileScope: string;
  mood: ExperienceMood;
  language: ExperienceLanguage;
  value: MusicConfig;
  onChange: (next: MusicConfig) => void;
}

const MAX_CLIENT_AUDIO_BYTES = 10 * 1024 * 1024;
const ALLOWED_UPLOAD_EXTS = new Set(["mp3", "wav", "m4a", "aac"]);
const ALLOWED_UPLOAD_MIMES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/aac",
]);

const SERVER_PLAYBACK_SNAPSHOT: PlaybackSnapshot = {
  isPlaying: false,
  currentKey: null,
  activeMode: null,
  currentTime: 0,
  duration: 0,
  error: null,
};

const getServerPlaybackSnapshot = () => SERVER_PLAYBACK_SNAPSHOT;

function loadStoredRecentIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem("bday_recent_music_tracks");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string").slice(0, 8)
      : [];
  } catch {
    return [];
  }
}

function saveStoredRecentIds(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      "bday_recent_music_tracks",
      JSON.stringify(ids.slice(0, 8))
    );
  } catch {
    // ignore storage quota errors
  }
}

function readAudioFileDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    if (typeof Audio === "undefined" || typeof URL === "undefined") {
      resolve(undefined);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    const done = (val?: number) => {
      URL.revokeObjectURL(objectUrl);
      resolve(val);
    };
    audio.addEventListener("loadedmetadata", () => {
      const dur = Number.isFinite(audio.duration) && audio.duration > 0
        ? Number(audio.duration.toFixed(1))
        : undefined;
      done(dur);
    });
    audio.addEventListener("error", () => done(undefined));
    audio.src = objectUrl;
  });
}

function uploadViaXhr(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress: (pct: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl, true);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Audio upload failed (${xhr.status}).`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading audio."));
    xhr.send(file);
  });
}

export function MusicPickerSection({
  profileScope,
  mood,
  language,
  value,
  onChange,
}: MusicPickerSectionProps) {
  const playback = useSyncExternalStore(
    soundEngine.subscribePlayback,
    soundEngine.getPlaybackSnapshot,
    getServerPlaybackSnapshot
  );

  const [activeTab, setActiveTab] = useState<"library" | "upload">(
    value.source === "upload" ? "upload" : "library"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"All" | MusicCategory>("All");
  const [moodFilter, setMoodFilter] = useState<"all" | "funny" | "cute" | "emotional" | "romantic">("all");
  const [languageFilter, setLanguageFilter] = useState<"all" | "en" | "hi" | "mr" | "hinglish">("all");

  // Upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadTitle, setUploadTitle] = useState(value.customTrack?.title ?? "");
  const [uploadArtist, setUploadArtist] = useState(value.customTrack?.artist ?? "");
  const [authorizedRights, setAuthorizedRights] = useState(
    Boolean(value.customTrack?.storagePath)
  );
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Waveform peaks keyed cleanly to active track
  const [peaksState, setPeaksState] = useState<{
    sourceKey: string;
    peaks: number[];
    detectedDuration?: number;
  }>({ sourceKey: "", peaks: [] });

  const activeBuiltinTrack = useMemo(
    () => findBuiltinTrack(value.builtinTrackId),
    [value.builtinTrackId]
  );

  const activeDuration =
    value.source === "upload" && value.customTrack
      ? value.customTrack.durationSeconds || peaksState.detectedDuration || 30
      : activeBuiltinTrack.durationSeconds || 24;

  const isSilentSelection =
    value.source === "builtin" && Boolean(activeBuiltinTrack.isSilent);

  const activeSourceKey =
    value.source === "upload"
      ? `upload:${value.customTrack?.storagePath || value.customTrack?.playbackUrl || ""}`
      : `builtin:${activeBuiltinTrack.id}`;

  useEffect(() => {
    let cancelled = false;
    if (isSilentSelection) return;

    if (value.source === "upload" && value.customTrack?.playbackUrl) {
      void soundEngine
        .extractUploadedPeaks(
          value.customTrack.playbackUrl,
          value.customTrack.title || value.customTrack.storagePath || "custom-audio",
          56
        )
        .then((res) => {
          if (cancelled) return;
          setPeaksState({
            sourceKey: activeSourceKey,
            peaks: res.peaks,
            detectedDuration: res.durationSeconds,
          });
        });
    } else if (value.source === "builtin") {
      void soundEngine.getBuiltinPeaks(activeBuiltinTrack.id, 56).then((peaks) => {
        if (cancelled) return;
        setPeaksState({
          sourceKey: activeSourceKey,
          peaks,
        });
      });
    }

    return () => {
      cancelled = true;
    };
  }, [activeBuiltinTrack.id, activeSourceKey, isSilentSelection, value.customTrack, value.source]);

  // Cleanup playback if admin leaves editor
  useEffect(() => {
    return () => {
      if (soundEngine.getPlaybackSnapshot().activeMode === "preview") {
        soundEngine.stopMusic({ immediate: true });
      }
    };
  }, []);

  const recommendedTracks = useMemo(
    () => getRecommendedTracks({ mood, language }),
    [mood, language]
  );

  const recentTracks = useMemo(() => {
    const mergedIds = Array.from(
      new Set([...(value.recentTrackIds ?? []), ...loadStoredRecentIds()])
    );
    return mergedIds
      .map((id) => BUILTIN_MUSIC_TRACKS.find((t) => t.id === id))
      .filter((t): t is BuiltinMusicTrack => Boolean(t && !t.isSilent))
      .slice(0, 6);
  }, [value.recentTrackIds]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BUILTIN_MUSIC_TRACKS.filter((track) => {
      if (
        selectedCategory !== "All" &&
        !track.categories.includes(selectedCategory)
      ) {
        return false;
      }
      if (moodFilter !== "all" && !track.moodTags.includes(moodFilter)) {
        return false;
      }
      if (
        languageFilter !== "all" &&
        !track.languages.includes(languageFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        track.title.toLowerCase().includes(q) ||
        track.artist.toLowerCase().includes(q) ||
        track.categories.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedCategory, moodFilter, languageFilter]);

  const activeConfigKey = buildMusicIdentityKey(value);
  const isCurrentTrackPlaying =
    playback.isPlaying && playback.currentKey === activeConfigKey;

  const pushRecentId = (trackId: string): string[] => {
    if (trackId === "none") return value.recentTrackIds ?? [];
    const next = [
      trackId,
      ...(value.recentTrackIds ?? []).filter((id) => id !== trackId),
    ].slice(0, 8);
    saveStoredRecentIds(next);
    return next;
  };

  const selectBuiltinTrack = (track: BuiltinMusicTrack, autoPreview = false) => {
    const recentTrackIds = pushRecentId(track.id);
    const nextConfig: MusicConfig = {
      ...value,
      source: "builtin",
      builtinTrackId: track.id,
      trimStart: 0,
      trimEnd: track.durationSeconds,
      recentTrackIds,
    };
    onChange(nextConfig);

    if (autoPreview) {
      soundEngine.setMuted(false);
      if (track.isSilent) {
        soundEngine.stopMusic({ immediate: true });
      } else {
        void soundEngine.playMusic(nextConfig, {
          mode: "preview",
          forceRestart: true,
        });
      }
    }
  };

  const toggleBuiltinCardPreview = (track: BuiltinMusicTrack) => {
    const previewConfig: MusicConfig = {
      ...value,
      source: "builtin",
      builtinTrackId: track.id,
      trimStart:
        value.source === "builtin" && value.builtinTrackId === track.id
          ? value.trimStart
          : 0,
      trimEnd:
        value.source === "builtin" &&
        value.builtinTrackId === track.id &&
        (value.trimEnd ?? 0) > 0
          ? Math.min(track.durationSeconds, value.trimEnd ?? track.durationSeconds)
          : track.durationSeconds,
    };
    const previewKey = buildMusicIdentityKey(previewConfig);
    if (playback.isPlaying && playback.currentKey === previewKey) {
      soundEngine.stopMusic({ immediate: true });
      return;
    }
    soundEngine.setMuted(false);
    void soundEngine.playMusic(previewConfig, {
      mode: "preview",
      forceRestart: true,
    });
  };

  const handleToggleActivePreview = () => {
    if (isCurrentTrackPlaying) {
      soundEngine.stopMusic({ immediate: true });
      return;
    }
    soundEngine.setMuted(false);
    void soundEngine.playMusic(value, { mode: "preview", forceRestart: true });
  };

  const handleDeleteUploadedTrack = async (track?: CustomAudioTrack) => {
    if (!track?.storagePath || !track?.storageBackend) return;
    await fetch("/api/admin/audio", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storageBackend: track.storageBackend,
        storagePath: track.storagePath,
      }),
    }).catch(() => undefined);
  };

  const handleAudioFileSelected = async (file: File) => {
    setUploadError(null);
    if (!authorizedRights) {
      setUploadError(
        "Please confirm audio rights authorization before uploading a file."
      );
      return;
    }

    const ext = (file.name.split(".").pop() || "").toLowerCase();
    const mime = (file.type || "").toLowerCase();
    if (!ALLOWED_UPLOAD_EXTS.has(ext) && !ALLOWED_UPLOAD_MIMES.has(mime)) {
      setUploadError("Only MP3, WAV, M4A, or AAC files are supported.");
      return;
    }
    if (file.size <= 0 || file.size > MAX_CLIENT_AUDIO_BYTES) {
      setUploadError("Audio file must be smaller than 10 MB.");
      return;
    }

    setUploading(true);
    setUploadProgress(5);

    try {
      const detectedDuration = (await readAudioFileDuration(file)) ?? 30;
      const defaultTitle =
        uploadTitle.trim() ||
        file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").slice(0, 70) ||
        "Custom Birthday Track";
      const defaultArtist = uploadArtist.trim() || "Personal Upload";

      const prepRes = await fetch("/api/admin/audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "prepareUpload",
          profileScope: profileScope || "draft",
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          authorizedRights: true,
        }),
      });
      const prepData = (await prepRes.json()) as {
        error?: string;
        storageBackend?: "supabase" | "local";
        uploadUrl?: string;
        storagePath?: string;
        normalizedMime?: string;
      };
      if (
        !prepRes.ok ||
        !prepData.uploadUrl ||
        !prepData.storagePath ||
        !prepData.storageBackend
      ) {
        throw new Error(prepData.error || "Could not prepare audio upload.");
      }

      await uploadViaXhr(
        prepData.uploadUrl,
        file,
        prepData.normalizedMime || file.type || "audio/mpeg",
        setUploadProgress
      );

      const signRes = await fetch("/api/admin/audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "signRead",
          storageBackend: prepData.storageBackend,
          storagePath: prepData.storagePath,
        }),
      });
      const signData = (await signRes.json()) as {
        playbackUrl?: string;
        error?: string;
      };
      if (!signRes.ok || !signData.playbackUrl) {
        throw new Error(signData.error || "Audio uploaded, but playback link failed.");
      }

      // Clean up previously replaced custom track if one existed
      if (
        value.customTrack?.storagePath &&
        value.customTrack.storagePath !== prepData.storagePath
      ) {
        void handleDeleteUploadedTrack(value.customTrack);
      }

      const customTrack: CustomAudioTrack = {
        id:
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `track-${Date.now()}`,
        title: defaultTitle,
        artist: defaultArtist,
        fileName: file.name,
        mimeType: prepData.normalizedMime || file.type || "audio/mpeg",
        sizeBytes: file.size,
        durationSeconds: detectedDuration,
        storageBackend: prepData.storageBackend,
        storagePath: prepData.storagePath,
        playbackUrl: signData.playbackUrl,
        authorizedRights: true,
      };

      const peakInfo = await soundEngine.extractUploadedPeaks(
        file,
        defaultTitle,
        56
      );
      const finalDur = peakInfo.durationSeconds ?? detectedDuration;
      customTrack.durationSeconds = finalDur;

      setPeaksState({
        sourceKey: `upload:${prepData.storagePath}`,
        peaks: peakInfo.peaks,
        detectedDuration: finalDur,
      });
      setUploadTitle(defaultTitle);
      setUploadArtist(defaultArtist);

      const nextConfig: MusicConfig = {
        ...value,
        source: "upload",
        customTrack,
        trimStart: 0,
        trimEnd: finalDur,
      };
      onChange(nextConfig);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Failed to upload audio file."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveCustomTrack = async () => {
    soundEngine.stopMusic({ immediate: true });
    if (value.customTrack) {
      await handleDeleteUploadedTrack(value.customTrack);
    }
    const fallback = findBuiltinTrack(value.builtinTrackId);
    onChange({
      ...value,
      source: "builtin",
      customTrack: undefined,
      trimStart: 0,
      trimEnd: fallback.durationSeconds || 24,
    });
    setUploadTitle("");
    setUploadArtist("");
  };

  const currentTrackTitle =
    value.source === "upload" && value.customTrack
      ? value.customTrack.title
      : activeBuiltinTrack.title;
  const currentTrackArtist =
    value.source === "upload" && value.customTrack
      ? value.customTrack.artist
      : activeBuiltinTrack.artist;

  const activePeaks =
    peaksState.sourceKey === activeSourceKey ? peaksState.peaks : [];

  return (
    <div className="rounded-2xl border border-white/15 bg-gradient-to-b from-[#131726]/95 to-[#0c0f19]/95 p-4 sm:p-5 space-y-5">
      {/* Header & Currently Selected Track Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-rose-300">
            BIRTHDAY SOUNDTRACK STUDIO
          </p>
          <h3 className="font-display text-base sm:text-lg font-bold text-white">
            Direct Audio Music Picker &amp; Trimmer
          </h3>
          <p className="text-xs text-zinc-400">
            Plays directly inside the birthday experience — no Spotify or YouTube redirects.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="inline-flex w-full sm:w-auto rounded-xl border border-white/15 bg-black/40 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("library")}
            className={`flex-1 sm:flex-initial min-h-[38px] rounded-lg px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
              activeTab === "library"
                ? "bg-amber-400 text-zinc-950 font-semibold"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            🎵 Music Library
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            className={`flex-1 sm:flex-initial min-h-[38px] rounded-lg px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
              activeTab === "upload"
                ? "bg-rose-500 text-white font-semibold"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            ⬆ Upload Audio
          </button>
        </div>
      </div>

      {/* Selected Track Summary Card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/[0.06] p-3.5">
        <div className="flex flex-1 items-center gap-3 min-w-0">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl shadow-md"
            style={{
              background:
                value.source === "upload"
                  ? "linear-gradient(135deg, #f43f5e, #8b5cf6)"
                  : `linear-gradient(135deg, ${activeBuiltinTrack.coverGradient[0]}, ${activeBuiltinTrack.coverGradient[1]})`,
            }}
          >
            {value.source === "upload" ? "🎧" : activeBuiltinTrack.coverEmoji}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-white">
                {currentTrackTitle}
              </span>
              <span className="rounded-full bg-emerald-400/15 border border-emerald-400/35 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                {value.source === "upload" ? "Uploaded" : "Selected"}
              </span>
            </div>
            <p className="truncate text-xs text-zinc-400">
              {currentTrackArtist} •{" "}
              {isSilentSelection
                ? "Sound effects only"
                : `${formatAudioTime(value.trimStart)}–${formatAudioTime(
                    (value.trimEnd ?? 0) > 0 ? (value.trimEnd ?? activeDuration) : activeDuration
                  )} (${value.loop ? "Loop" : "Once"})`}
            </p>
          </div>
        </div>

        {!isSilentSelection ? (
          <button
            type="button"
            onClick={handleToggleActivePreview}
            className={`rounded-xl px-3.5 py-2 font-mono text-xs font-medium transition-colors cursor-pointer ${
              isCurrentTrackPlaying
                ? "bg-rose-500 text-white hover:bg-rose-400"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            {isCurrentTrackPlaying ? "⏹ Stop" : "▶ Play Selected"}
          </button>
        ) : null}
      </div>

      {playback.error ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
          {playback.error}
        </div>
      ) : null}

      {/* TAB 1: Built-in Instagram Stories-Style Library */}
      {activeTab === "library" ? (
        <div className="space-y-4">
          {/* Search + Mood / Language Filters */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search song title, artist, genre (e.g. Bollywood, Phonk, Marathi)..."
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                aria-label="Filter by mood"
                value={moodFilter}
                onChange={(e) =>
                  setMoodFilter(
                    e.target.value as "all" | "funny" | "cute" | "emotional" | "romantic"
                  )
                }
                className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3 py-2.5 text-base sm:text-xs text-zinc-100"
              >
                <option value="all">All Moods</option>
                <option value="cute">Cute</option>
                <option value="romantic">Romantic</option>
                <option value="funny">Funny</option>
                <option value="emotional">Emotional</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <select
                aria-label="Filter by language"
                value={languageFilter}
                onChange={(e) =>
                  setLanguageFilter(
                    e.target.value as "all" | "en" | "hi" | "mr" | "hinglish"
                  )
                }
                className="w-full rounded-xl border border-white/15 bg-[#171c2b] px-3 py-2.5 text-base sm:text-xs text-zinc-100"
              >
                <option value="all">All Languages</option>
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="mr">Marathi</option>
                <option value="hinglish">Hinglish</option>
              </select>
            </div>
          </div>

          {/* 15 Category Filter Pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {(["All", ...MUSIC_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-full border px-3 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                    active
                      ? "border-amber-400 bg-amber-400/20 text-amber-200 font-semibold"
                      : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/25 hover:text-zinc-200"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Recently Selected Strip */}
          {recentTracks.length > 0 && !searchQuery && selectedCategory === "All" ? (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
                RECENTLY SELECTED
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {recentTracks.map((track) => {
                  const selected =
                    value.source === "builtin" && value.builtinTrackId === track.id;
                  return (
                    <button
                      key={`recent-${track.id}`}
                      type="button"
                      onClick={() => selectBuiltinTrack(track, true)}
                      className={`flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? "border-amber-400 bg-amber-400/15 text-white"
                          : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25"
                      }`}
                    >
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-sm"
                        style={{
                          background: `linear-gradient(135deg, ${track.coverGradient[0]}, ${track.coverGradient[1]})`,
                        }}
                      >
                        {track.coverEmoji}
                      </span>
                      <span className="max-w-[130px] truncate text-xs font-medium">
                        {track.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Recommended Row */}
          {!searchQuery && selectedCategory === "All" ? (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-300/90">
                RECOMMENDED FOR THIS MOOD &amp; LANGUAGE
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {recommendedTracks.slice(0, 4).map((track) => {
                  const selected =
                    value.source === "builtin" && value.builtinTrackId === track.id;
                  return (
                    <button
                      key={`rec-${track.id}`}
                      type="button"
                      onClick={() => selectBuiltinTrack(track, true)}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        selected
                          ? "border-amber-400 bg-amber-400/15"
                          : "border-white/10 bg-white/[0.03] hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-base shadow"
                          style={{
                            background: `linear-gradient(135deg, ${track.coverGradient[0]}, ${track.coverGradient[1]})`,
                          }}
                        >
                          {track.coverEmoji}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-white">
                            {track.title}
                          </p>
                          <p className="truncate text-[11px] text-zinc-400">
                            {track.artist}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-amber-300">
                        {selected ? "✓ Active" : "Use"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Full Searchable Track List */}
          <div className="space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
              ALL MATCHING TRACKS ({filteredTracks.length})
            </p>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {filteredTracks.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-black/25 p-4 text-center text-xs text-zinc-400">
                  No matching tracks found. Try clearing filters or upload your own audio!
                </div>
              ) : (
                filteredTracks.map((track) => {
                  const isSelected =
                    value.source === "builtin" && value.builtinTrackId === track.id;
                  const trackPreviewCfg: MusicConfig = {
                    ...value,
                    source: "builtin",
                    builtinTrackId: track.id,
                    trimStart: isSelected ? value.trimStart : 0,
                    trimEnd:
                      isSelected && (value.trimEnd ?? 0) > 0
                        ? Math.min(track.durationSeconds, value.trimEnd ?? track.durationSeconds)
                        : track.durationSeconds,
                  };
                  const isTrackPlaying =
                    playback.isPlaying &&
                    playback.currentKey === buildMusicIdentityKey(trackPreviewCfg);

                  return (
                    <div
                      key={track.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 transition-colors ${
                        isSelected
                          ? "border-amber-400/70 bg-amber-400/12"
                          : "border-white/10 bg-white/[0.02] hover:border-white/20"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectBuiltinTrack(track, false)}
                        className="flex flex-1 items-center gap-3 min-w-0 text-left cursor-pointer"
                      >
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg shadow"
                          style={{
                            background: `linear-gradient(135deg, ${track.coverGradient[0]}, ${track.coverGradient[1]})`,
                          }}
                        >
                          {track.coverEmoji}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium text-white">
                              {track.title}
                            </span>
                            {isSelected ? (
                              <span className="rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-[10px] text-amber-200">
                                Selected
                              </span>
                            ) : null}
                          </div>
                          <p className="truncate text-xs text-zinc-400">
                            {track.artist} • {track.categories.slice(0, 3).join(" · ")}
                            {!track.isSilent ? ` • ${formatAudioTime(track.durationSeconds)}` : ""}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!track.isSilent ? (
                          <button
                            type="button"
                            onClick={() => toggleBuiltinCardPreview(track)}
                            aria-label={
                              isTrackPlaying
                                ? `Stop preview for ${track.title}`
                                : `Preview ${track.title}`
                            }
                            className={`flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                              isTrackPlaying
                                ? "border-rose-400 bg-rose-500 text-white"
                                : "border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15"
                            }`}
                          >
                            {isTrackPlaying ? "■" : "▶"}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => selectBuiltinTrack(track, true)}
                          className={`min-h-[40px] sm:min-h-[36px] rounded-lg px-2.5 py-1.5 font-mono text-[11px] cursor-pointer ${
                            isSelected
                              ? "bg-amber-400 text-zinc-950 font-semibold"
                              : "border border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10"
                          }`}
                        >
                          {isSelected ? "Active" : "Select"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : (
        /* TAB 2: Custom Audio Upload */
        <div className="rounded-2xl border border-white/10 bg-black/30 p-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Track Title
              </label>
              <input
                type="text"
                value={
                  value.source === "upload" && value.customTrack
                    ? value.customTrack.title
                    : uploadTitle
                }
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setUploadTitle(nextTitle);
                  if (value.source === "upload" && value.customTrack) {
                    onChange({
                      ...value,
                      customTrack: {
                        ...value.customTrack,
                        title: nextTitle || "Custom Birthday Track",
                      },
                    });
                  }
                }}
                placeholder="e.g. Our Roadtrip Song"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-base sm:text-sm text-white placeholder:text-zinc-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Artist / Note
              </label>
              <input
                type="text"
                value={
                  value.source === "upload" && value.customTrack
                    ? value.customTrack.artist
                    : uploadArtist
                }
                onChange={(e) => {
                  const nextArtist = e.target.value;
                  setUploadArtist(nextArtist);
                  if (value.source === "upload" && value.customTrack) {
                    onChange({
                      ...value,
                      customTrack: {
                        ...value.customTrack,
                        artist: nextArtist || "Personal Upload",
                      },
                    });
                  }
                }}
                placeholder="e.g. Voice Note / Acoustic Cover"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-base sm:text-sm text-white placeholder:text-zinc-500"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={authorizedRights}
              onChange={(e) => setAuthorizedRights(e.target.checked)}
              className="mt-0.5 accent-rose-400 h-4 w-4 shrink-0"
            />
            <span>
              I confirm this audio file is original, royalty-free, or appropriately licensed/authorized for personal birthday playback.
            </span>
          </label>

          <input
            ref={fileInputRef}
            type="file"
            accept=".mp3,.wav,.m4a,.aac,audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,audio/aac"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) {
                void handleAudioFileSelected(file);
              }
            }}
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl bg-rose-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50 cursor-pointer"
            >
              {uploading
                ? `Uploading (${uploadProgress}%)...`
                : value.customTrack
                ? "↻ Replace Audio File"
                : "⬆ Choose MP3 / WAV / M4A / AAC (max 10 MB)"}
            </button>

            {value.customTrack ? (
              <button
                type="button"
                disabled={uploading}
                onClick={() => void handleRemoveCustomTrack()}
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200 hover:bg-rose-500/20 cursor-pointer"
              >
                🗑 Remove Uploaded Track
              </button>
            ) : null}
          </div>

          {uploading ? (
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          ) : null}

          {uploadError ? (
            <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {uploadError}
            </p>
          ) : null}

          {value.customTrack ? (
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/5 px-3.5 py-2.5 text-xs text-emerald-200">
              Uploaded cleanly: <strong>{value.customTrack.title}</strong> (
              {(value.customTrack.sizeBytes / (1024 * 1024)).toFixed(2)} MB •{" "}
              {formatAudioTime(value.customTrack.durationSeconds ?? activeDuration)})
            </div>
          ) : (
            <p className="text-[11px] text-zinc-500">
              Supported formats: MP3, WAV, M4A, AAC up to 10 MB. Stored privately per birthday profile.
            </p>
          )}
        </div>
      )}

      {/* Song Trimming Section (hidden when Silent track active) */}
      {!isSilentSelection ? (
        <AudioTrimmer
          trackTitle={currentTrackTitle}
          trackDuration={activeDuration}
          trimStart={value.trimStart}
          trimEnd={(value.trimEnd ?? 0) > 0 ? (value.trimEnd ?? activeDuration) : activeDuration}
          peaks={activePeaks}
          isPlaying={isCurrentTrackPlaying}
          currentTime={playback.currentTime}
          onChangeTrim={(trimStart, trimEnd) => {
            onChange({
              ...value,
              trimStart,
              trimEnd,
            });
          }}
          onTogglePreview={handleToggleActivePreview}
          onResetSelection={() => {
            onChange({
              ...value,
              trimStart: 0,
              trimEnd: activeDuration,
            });
          }}
        />
      ) : null}

      {/* Playback Settings Grid */}
      <div className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
            PLAYBACK &amp; AUDIO MIXING SETTINGS
          </p>
          <button
            type="button"
            onClick={() => {
              soundEngine.setMuted(false);
              soundEngine.setSfxVolume(value.sfxVolume);
              soundEngine.play("celebrate");
            }}
            className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-zinc-200 hover:bg-white/10 cursor-pointer"
          >
            🔔 Test SFX Level
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="flex items-center justify-between text-xs text-zinc-300">
              <span>Music Volume</span>
              <span className="font-mono text-amber-300">
                {Math.round(value.musicVolume * 100)}%
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={value.musicVolume}
              onChange={(e) => {
                const nextVol = Number(e.target.value);
                soundEngine.setMusicVolume(nextVol);
                onChange({ ...value, musicVolume: nextVol });
              }}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <span className="flex items-center justify-between text-xs text-zinc-300">
              <span>SFX Volume (Buttons &amp; Confetti)</span>
              <span className="font-mono text-rose-300">
                {Math.round(value.sfxVolume * 100)}%
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={value.sfxVolume}
              onChange={(e) => {
                const nextSfx = Number(e.target.value);
                soundEngine.setSfxVolume(nextSfx);
                onChange({ ...value, sfxVolume: nextSfx });
              }}
              className="w-full accent-rose-400 cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <span className="flex items-center justify-between text-xs text-zinc-300">
              <span>Fade-In Duration</span>
              <span className="font-mono text-zinc-300">{value.fadeInSeconds}s</span>
            </span>
            <input
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={value.fadeInSeconds}
              onChange={(e) =>
                onChange({ ...value, fadeInSeconds: Number(e.target.value) })
              }
              className="w-full accent-amber-400 cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <span className="flex items-center justify-between text-xs text-zinc-300">
              <span>Fade-Out Duration</span>
              <span className="font-mono text-zinc-300">{value.fadeOutSeconds}s</span>
            </span>
            <input
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={value.fadeOutSeconds}
              onChange={(e) =>
                onChange({ ...value, fadeOutSeconds: Number(e.target.value) })
              }
              className="w-full accent-amber-400 cursor-pointer"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-3">
          <label className="flex items-center gap-2.5 text-xs font-medium text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={value.loop}
              onChange={(e) => onChange({ ...value, loop: e.target.checked })}
              className="accent-amber-400 h-4 w-4"
            />
            Loop selected segment continuously
          </label>

          <div className="flex items-center gap-2">
            <label
              htmlFor="playback-duration-select"
              className="text-xs text-zinc-300"
            >
              Playback Duration:
            </label>
            <select
              id="playback-duration-select"
              value={value.playbackDurationSeconds}
              onChange={(e) => {
                const dur = Number(e.target.value);
                onChange({
                  ...value,
                  playbackDurationSeconds: clampTrimWindow({
                    trimStart: 0,
                    trimEnd: dur > 0 ? dur : 300,
                    trackDuration: 300,
                    minDuration: 0,
                  }).trimEnd === 300 && dur === 0
                    ? 0
                    : dur,
                });
              }}
              className="rounded-lg border border-white/15 bg-[#171c2b] px-2.5 py-1.5 font-mono text-xs text-zinc-100"
            >
              <option value={0}>Continuous / Segment length</option>
              <option value={15}>Stop after 15s</option>
              <option value={30}>Stop after 30s</option>
              <option value={45}>Stop after 45s</option>
              <option value={60}>Stop after 60s</option>
              <option value={90}>Stop after 90s</option>
              <option value={120}>Stop after 2m</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
