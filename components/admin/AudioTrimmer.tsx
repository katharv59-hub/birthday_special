"use client";

import { useMemo } from "react";
import {
  clampTrimWindow,
  formatAudioTime,
  generateFallbackPeaks,
} from "@/lib/audio/playbackMath";

interface AudioTrimmerProps {
  trackTitle: string;
  trackDuration: number;
  trimStart: number;
  trimEnd: number;
  peaks: number[];
  isPlaying: boolean;
  currentTime: number;
  onChangeTrim: (nextStart: number, nextEnd: number) => void;
  onTogglePreview: () => void;
  onResetSelection: () => void;
}

export function AudioTrimmer({
  trackTitle,
  trackDuration,
  trimStart,
  trimEnd,
  peaks,
  isPlaying,
  currentTime,
  onChangeTrim,
  onTogglePreview,
  onResetSelection,
}: AudioTrimmerProps) {
  const safeDuration = Math.max(1, trackDuration || 24);
  const win = clampTrimWindow({
    trimStart,
    trimEnd: trimEnd > 0 ? trimEnd : safeDuration,
    trackDuration: safeDuration,
    minDuration: 1,
  });

  const displayPeaks = useMemo(() => {
    if (peaks && peaks.length >= 12) return peaks;
    return generateFallbackPeaks(trackTitle || "waveform", 56);
  }, [peaks, trackTitle]);

  const startPct = (win.trimStart / safeDuration) * 100;
  const endPct = (win.trimEnd / safeDuration) * 100;
  const playheadPct = isPlaying
    ? Math.min(100, Math.max(0, (currentTime / safeDuration) * 100))
    : startPct;

  const handleStartChange = (nextStartVal: number) => {
    const clampedStart = Math.max(
      0,
      Math.min(Number(nextStartVal.toFixed(1)), safeDuration - 1)
    );
    const nextEnd = Math.max(clampedStart + 1, win.trimEnd);
    onChangeTrim(clampedStart, Math.min(safeDuration, nextEnd));
  };

  const handleEndChange = (nextEndVal: number) => {
    const clampedEnd = Math.min(
      safeDuration,
      Math.max(win.trimStart + 1, Number(nextEndVal.toFixed(1)))
    );
    onChangeTrim(win.trimStart, clampedEnd);
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-black/35 p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300/90">
            SONG TRIMMER &amp; CLIP SELECTION
          </p>
          <p className="text-xs text-zinc-400">
            Selected snippet:{" "}
            <span className="font-mono text-zinc-100">
              {formatAudioTime(win.trimStart)} – {formatAudioTime(win.trimEnd)}
            </span>{" "}
            <span className="text-amber-300">
              ({win.segmentDuration.toFixed(1)}s clip of {formatAudioTime(safeDuration)})
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetSelection}
            disabled={win.trimStart <= 0.1 && Math.abs(win.trimEnd - safeDuration) <= 0.2}
            className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 font-mono text-[11px] text-zinc-300 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onTogglePreview}
            className={`rounded-xl px-3 py-1.5 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
              isPlaying
                ? "bg-rose-500 text-white hover:bg-rose-400"
                : "bg-amber-400 text-zinc-950 hover:bg-amber-300"
            }`}
          >
            {isPlaying ? "⏹ Stop Preview" : "▶ Preview Segment"}
          </button>
        </div>
      </div>

      {/* Waveform timeline */}
      <div
        className="relative h-20 w-full select-none overflow-hidden rounded-xl border border-white/10 bg-[#0d1017] px-2 py-2.5"
        role="group"
        aria-label={`Waveform timeline for ${trackTitle}`}
      >
        {/* Active selection highlight */}
        <div
          className="pointer-events-none absolute inset-y-0 border-x-2 border-amber-400/90 bg-gradient-to-b from-amber-400/18 via-rose-500/12 to-amber-400/18 transition-all duration-75"
          style={{
            left: `${startPct}%`,
            width: `${Math.max(2, endPct - startPct)}%`,
          }}
        />

        {/* Animated playhead */}
        {isPlaying ? (
          <div
            className="pointer-events-none absolute inset-y-1 z-20 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]"
            style={{ left: `${playheadPct}%` }}
          />
        ) : null}

        {/* Bars */}
        <div className="relative z-10 flex h-full items-center justify-between gap-[2px]">
          {displayPeaks.map((peak, idx) => {
            const pct = ((idx + 0.5) / displayPeaks.length) * 100;
            const inWindow = pct >= startPct && pct <= endPct;
            const barTime = (pct / 100) * safeDuration;
            return (
              <button
                key={idx}
                type="button"
                title={`Set trim start near ${formatAudioTime(barTime)}`}
                onClick={() => {
                  const target = Math.min(safeDuration - 1, Number(barTime.toFixed(1)));
                  if (target < win.trimEnd - 0.8) {
                    handleStartChange(target);
                  } else {
                    handleEndChange(Math.max(win.trimStart + 1, Number(barTime.toFixed(1))));
                  }
                }}
                className="group flex h-full flex-1 items-center justify-center cursor-pointer"
              >
                <span
                  className={`block w-full rounded-full transition-colors ${
                    inWindow
                      ? "bg-gradient-to-t from-rose-400 via-amber-300 to-amber-200 group-hover:brightness-110"
                      : "bg-zinc-700/75 group-hover:bg-zinc-500"
                  }`}
                  style={{ height: `${Math.round(Math.max(14, peak * 100))}%` }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Start & End time sliders */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
            <span>START TIME</span>
            <span className="text-amber-300">{formatAudioTime(win.trimStart)}</span>
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(0.5, safeDuration - 1)}
            step={0.5}
            value={win.trimStart}
            onChange={(e) => handleStartChange(Number(e.target.value))}
            className="h-7 w-full touch-pan-y accent-amber-400 cursor-pointer"
          />
        </label>

        <label className="block space-y-1">
          <span className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
            <span>END TIME</span>
            <span className="text-rose-300">{formatAudioTime(win.trimEnd)}</span>
          </span>
          <input
            type="range"
            min={Math.min(safeDuration, win.trimStart + 1)}
            max={safeDuration}
            step={0.5}
            value={win.trimEnd}
            onChange={(e) => handleEndChange(Number(e.target.value))}
            className="h-7 w-full touch-pan-y accent-rose-400 cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}
