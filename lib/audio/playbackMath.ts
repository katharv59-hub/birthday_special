import type { MusicConfig } from "@/lib/schema/profile";

export interface TrimWindow {
  trimStart: number;
  trimEnd: number;
  segmentDuration: number;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clampTrimWindow(params: {
  trimStart: number;
  trimEnd: number;
  trackDuration: number;
  minDuration?: number;
}): TrimWindow {
  const minDuration = params.minDuration ?? 1;
  const safeDuration = Math.max(minDuration, params.trackDuration || 24);
  const rawStart = clampNumber(params.trimStart, 0, Math.max(0, safeDuration - minDuration));
  const rawEnd =
    params.trimEnd > 0
      ? clampNumber(params.trimEnd, rawStart + minDuration, safeDuration)
      : safeDuration;

  const trimStart = Number(rawStart.toFixed(1));
  const trimEnd = Number(Math.max(trimStart + minDuration, rawEnd).toFixed(1));

  return {
    trimStart,
    trimEnd: Math.min(safeDuration, trimEnd),
    segmentDuration: Number((Math.min(safeDuration, trimEnd) - trimStart).toFixed(1)),
  };
}

export function computeEffectiveStopTime(params: {
  trimStart: number;
  trimEnd: number;
  trackDuration: number;
  loop: boolean;
  playbackDurationSeconds: number;
}): number | null {
  const window = clampTrimWindow({
    trimStart: params.trimStart,
    trimEnd: params.trimEnd,
    trackDuration: params.trackDuration,
  });

  if (params.playbackDurationSeconds > 0) {
    return params.playbackDurationSeconds;
  }
  if (!params.loop) {
    return window.segmentDuration;
  }
  return null;
}

export function computeEnvelopeGain(params: {
  elapsed: number;
  totalDuration: number | null;
  fadeInSeconds: number;
  fadeOutSeconds: number;
  baseVolume: number;
}): number {
  const base = clampNumber(params.baseVolume, 0, 1);
  if (base <= 0) return 0;

  let factor = 1;
  if (params.fadeInSeconds > 0 && params.elapsed < params.fadeInSeconds) {
    factor = Math.min(factor, clampNumber(params.elapsed / params.fadeInSeconds, 0.01, 1));
  }
  if (
    params.totalDuration !== null &&
    params.fadeOutSeconds > 0 &&
    params.totalDuration - params.elapsed < params.fadeOutSeconds
  ) {
    const remaining = Math.max(0, params.totalDuration - params.elapsed);
    factor = Math.min(factor, clampNumber(remaining / params.fadeOutSeconds, 0, 1));
  }

  return Number((base * factor).toFixed(4));
}

export function extractPeaksFromChannelData(
  channelData: Float32Array,
  barCount = 56
): number[] {
  const count = Math.max(12, Math.min(120, Math.floor(barCount)));
  if (channelData.length === 0) {
    return new Array(count).fill(0.25);
  }

  const blockSize = Math.max(1, Math.floor(channelData.length / count));
  const raw: number[] = [];
  let maxPeak = 0.0001;

  for (let i = 0; i < count; i++) {
    const start = i * blockSize;
    const end = Math.min(channelData.length, start + blockSize);
    let sumSq = 0;
    let peak = 0;
    const stride = Math.max(1, Math.floor((end - start) / 64));
    let samples = 0;

    for (let j = start; j < end; j += stride) {
      const val = Math.abs(channelData[j] ?? 0);
      sumSq += val * val;
      if (val > peak) peak = val;
      samples += 1;
    }

    const rms = samples > 0 ? Math.sqrt(sumSq / samples) : 0;
    const combined = rms * 0.65 + peak * 0.35;
    if (combined > maxPeak) maxPeak = combined;
    raw.push(combined);
  }

  return raw.map((v) => Number(clampNumber(0.14 + (v / maxPeak) * 0.86, 0.12, 1).toFixed(3)));
}

export function generateFallbackPeaks(seed: string, barCount = 56): number[] {
  const count = Math.max(12, Math.min(120, Math.floor(barCount)));
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const peaks: number[] = [];
  for (let i = 0; i < count; i++) {
    hash ^= (hash << 13) | (hash >>> 19);
    hash = Math.imul(hash, 1597334677);
    const norm = ((hash >>> 0) % 1000) / 1000;
    const wave = 0.45 + 0.35 * Math.sin(i * 0.42 + (hash % 7));
    peaks.push(Number(clampNumber(wave * 0.55 + norm * 0.45, 0.16, 0.96).toFixed(3)));
  }
  return peaks;
}

export function buildMusicIdentityKey(config: MusicConfig): string {
  const trackPart =
    config.source === "upload"
      ? `upload:${config.customTrack?.storagePath || config.customTrack?.playbackUrl || config.customTrack?.title || "none"}`
      : `builtin:${config.builtinTrackId}`;
  return [
    trackPart,
    config.trimStart.toFixed(1),
    (config.trimEnd ?? 0).toFixed(1),
    config.loop ? "1" : "0",
    config.playbackDurationSeconds,
    config.fadeInSeconds.toFixed(1),
    config.fadeOutSeconds.toFixed(1),
  ].join("|");
}

export function formatAudioTime(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  if (mins > 0) {
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }
  return `0:${secs.toString().padStart(2, "0")}${tenths > 0 ? `.${tenths}` : ""}`;
}
