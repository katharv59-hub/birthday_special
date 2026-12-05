"use client";

import { findBuiltinTrack } from "@/lib/audio/musicCatalog";
import {
  buildMusicIdentityKey,
  clampNumber,
  clampTrimWindow,
  computeEffectiveStopTime,
  computeEnvelopeGain,
  extractPeaksFromChannelData,
  generateFallbackPeaks,
} from "@/lib/audio/playbackMath";
import { renderBuiltinTrackBuffer } from "@/lib/audio/synthRenderer";
import type { MusicConfig } from "@/lib/schema/profile";

export type SoundEffect =
  | "blip"
  | "tap"
  | "stamp"
  | "glitch"
  | "siren"
  | "collect"
  | "bonk"
  | "whoosh"
  | "blow"
  | "celebrate";

export interface PlaybackSnapshot {
  isPlaying: boolean;
  currentKey: string | null;
  activeMode: "experience" | "preview" | null;
  currentTime: number;
  duration: number;
  error: string | null;
}

export interface VolumesSnapshot {
  musicVolume: number;
  sfxVolume: number;
}

interface PlayMusicOptions {
  mode?: "experience" | "preview";
  forceRestart?: boolean;
  overrideTrimStart?: number;
  overrideTrimEnd?: number;
}

const DEFAULT_SNAPSHOT: PlaybackSnapshot = {
  isPlaying: false,
  currentKey: null,
  activeMode: null,
  currentTime: 0,
  duration: 0,
  error: null,
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicVolume = 0.72;
  private sfxVolume = 0.85;

  private listeners = new Set<() => void>();
  private playbackListeners = new Set<() => void>();
  private volumeListeners = new Set<() => void>();

  private playbackSnapshot: PlaybackSnapshot = DEFAULT_SNAPSHOT;
  private volumesSnapshot: VolumesSnapshot = {
    musicVolume: this.musicVolume,
    sfxVolume: this.sfxVolume,
  };

  private playGeneration = 0;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeMusicGain: GainNode | null = null;
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private fadeStopTimer: number | null = null;
  private elementTickTimer: number | null = null;
  private rafId: number | null = null;

  private lastExperienceConfig: MusicConfig | null = null;

  private renderedBuffers = new Map<string, AudioBuffer>();
  private peaksCache = new Map<string, { peaks: number[]; durationSeconds?: number }>();

  constructor() {
    if (typeof window !== "undefined") {
      try {
        this.muted = window.localStorage.getItem("bday_muted") === "1";
      } catch {
        this.muted = false;
      }
    }
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getMutedSnapshot = (): boolean => {
    return this.muted;
  };

  public subscribePlayback = (listener: () => void): (() => void) => {
    this.playbackListeners.add(listener);
    return () => {
      this.playbackListeners.delete(listener);
    };
  };

  public getPlaybackSnapshot = (): PlaybackSnapshot => {
    return this.playbackSnapshot;
  };

  public subscribeVolumes = (listener: () => void): (() => void) => {
    this.volumeListeners.add(listener);
    return () => {
      this.volumeListeners.delete(listener);
    };
  };

  public getVolumesSnapshot = (): VolumesSnapshot => {
    return this.volumesSnapshot;
  };

  private updatePlaybackSnapshot(partial: Partial<PlaybackSnapshot>) {
    const next: PlaybackSnapshot = {
      ...this.playbackSnapshot,
      ...partial,
    };
    if (
      next.isPlaying === this.playbackSnapshot.isPlaying &&
      next.currentKey === this.playbackSnapshot.currentKey &&
      next.activeMode === this.playbackSnapshot.activeMode &&
      Math.abs(next.currentTime - this.playbackSnapshot.currentTime) < 0.04 &&
      next.duration === this.playbackSnapshot.duration &&
      next.error === this.playbackSnapshot.error
    ) {
      return;
    }
    this.playbackSnapshot = next;
    this.playbackListeners.forEach((fn) => fn());
  }

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public unlock() {
    this.getContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("bday_muted", mute ? "1" : "0");
      } catch {
        // ignore storage errors
      }
    }
    if (mute) {
      this.stopMusic({ immediate: true });
    } else if (this.lastExperienceConfig) {
      void this.playMusic(this.lastExperienceConfig, { mode: "experience" });
    }
    this.listeners.forEach((fn) => fn());
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setMusicVolume(volume: number) {
    const clamped = clampNumber(volume, 0, 1);
    this.musicVolume = clamped;
    this.volumesSnapshot = {
      musicVolume: clamped,
      sfxVolume: this.sfxVolume,
    };
    if (this.activeMusicGain && this.ctx) {
      this.activeMusicGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.04);
    }
    if (this.activeHtmlAudio) {
      this.activeHtmlAudio.volume = clamped;
    }
    this.volumeListeners.forEach((fn) => fn());
  }

  public setSfxVolume(volume: number) {
    const clamped = clampNumber(volume, 0, 1);
    this.sfxVolume = clamped;
    this.volumesSnapshot = {
      musicVolume: this.musicVolume,
      sfxVolume: clamped,
    };
    this.volumeListeners.forEach((fn) => fn());
  }

  public play(effect: SoundEffect) {
    if (this.muted || this.sfxVolume <= 0.01) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const volScale = clampNumber(this.sfxVolume / 0.85, 0.05, 1.25);

    switch (effect) {
      case "tap":
      case "blip": {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(effect === "blip" ? 660 : 520, now);
        osc.frequency.exponentialRampToValueAtTime(
          effect === "blip" ? 880 : 380,
          now + 0.06
        );
        gain.gain.setValueAtTime(0.08 * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.07);
        break;
      }
      case "stamp": {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.14);
        gain.gain.setValueAtTime(0.14 * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
        break;
      }
      case "collect": {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880, now + 0.05);
        gain.gain.setValueAtTime(0.1 * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.14);
        break;
      }
      case "bonk": {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.16);
        gain.gain.setValueAtTime(0.1 * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
        break;
      }
      case "glitch": {
        for (let i = 0; i < 4; i++) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = i % 2 === 0 ? "sawtooth" : "square";
          const start = now + i * 0.05;
          osc.frequency.setValueAtTime(140 + ((i * 230) % 700), start);
          gain.gain.setValueAtTime(0.07 * volScale, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.045);
          osc.connect(gain).connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.048);
        }
        break;
      }
      case "siren": {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.linearRampToValueAtTime(760, now + 0.25);
        osc.frequency.linearRampToValueAtTime(380, now + 0.5);
        gain.gain.setValueAtTime(0.09 * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.55);
        break;
      }
      case "whoosh": {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(720, now + 0.32);
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.12 * volScale, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
        break;
      }
      case "blow": {
        const bufferSize = Math.floor(ctx.sampleRate * 0.22);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(900, now);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.16 * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        noise.connect(filter).connect(gain).connect(ctx.destination);
        noise.start(now);
        break;
      }
      case "celebrate": {
        const chord = [523.25, 659.25, 783.99, 1046.5];
        chord.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          const start = now + idx * 0.07;
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.11 * volScale, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
          osc.connect(gain).connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.56);
        });
        break;
      }
    }
  }

  private clearActiveTimersAndNodes(immediate: boolean) {
    if (this.fadeStopTimer !== null && typeof window !== "undefined") {
      window.clearTimeout(this.fadeStopTimer);
      this.fadeStopTimer = null;
    }
    if (this.elementTickTimer !== null && typeof window !== "undefined") {
      window.clearInterval(this.elementTickTimer);
      this.elementTickTimer = null;
    }
    if (this.rafId !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    if (this.activeSource) {
      const src = this.activeSource;
      const gain = this.activeMusicGain;
      this.activeSource = null;
      this.activeMusicGain = null;
      try {
        if (!immediate && gain && this.ctx) {
          const t = this.ctx.currentTime;
          gain.gain.cancelScheduledValues(t);
          gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), t);
          gain.gain.linearRampToValueAtTime(0.0001, t + 0.25);
          src.stop(t + 0.27);
        } else {
          src.stop();
        }
      } catch {
        // ignore stop errors on already-stopped nodes
      }
    }

    if (this.activeHtmlAudio) {
      const audio = this.activeHtmlAudio;
      this.activeHtmlAudio = null;
      try {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      } catch {
        // ignore teardown errors
      }
    }
  }

  private async ensureBuiltinBuffer(trackId: string): Promise<AudioBuffer | null> {
    const track = findBuiltinTrack(trackId);
    if (track.isSilent || track.synthStyle === "none") {
      return null;
    }
    const cacheKey = `${track.synthStyle}:${track.durationSeconds}`;
    const cached = this.renderedBuffers.get(cacheKey);
    if (cached) return cached;

    const rendered = await renderBuiltinTrackBuffer(
      track.synthStyle,
      track.durationSeconds
    );
    if (rendered) {
      this.renderedBuffers.set(cacheKey, rendered);
    }
    return rendered;
  }

  public async getBuiltinPeaks(trackId: string, barCount = 56): Promise<number[]> {
    const track = findBuiltinTrack(trackId);
    if (track.isSilent || track.synthStyle === "none") {
      return new Array(barCount).fill(0.14);
    }

    const cacheKey = `builtin:${track.id}:${barCount}`;
    const cached = this.peaksCache.get(cacheKey);
    if (cached) return cached.peaks;

    const buffer = await this.ensureBuiltinBuffer(track.id);
    if (buffer) {
      const peaks = extractPeaksFromChannelData(buffer.getChannelData(0), barCount);
      this.peaksCache.set(cacheKey, {
        peaks,
        durationSeconds: buffer.duration,
      });
      return peaks;
    }

    return generateFallbackPeaks(track.id, barCount);
  }

  public async extractUploadedPeaks(
    source: File | Blob | ArrayBuffer | string,
    fallbackSeed: string,
    barCount = 56
  ): Promise<{ peaks: number[]; durationSeconds?: number }> {
    if (typeof source === "string") {
      const cacheKey = `url:${source}:${barCount}`;
      const cached = this.peaksCache.get(cacheKey);
      if (cached) return cached;
    }

    const ctx = this.getContext();
    if (!ctx) {
      return { peaks: generateFallbackPeaks(fallbackSeed, barCount) };
    }

    try {
      let arrayBuffer: ArrayBuffer;
      if (source instanceof ArrayBuffer) {
        arrayBuffer = source.slice(0);
      } else if (typeof Blob !== "undefined" && source instanceof Blob) {
        arrayBuffer = await source.arrayBuffer();
      } else if (typeof source === "string") {
        const res = await fetch(source);
        if (!res.ok) throw new Error("Fetch failed");
        arrayBuffer = await res.arrayBuffer();
      } else {
        throw new Error("Unsupported audio source");
      }

      const decoded = await ctx.decodeAudioData(arrayBuffer);
      const peaks = extractPeaksFromChannelData(decoded.getChannelData(0), barCount);
      const result = {
        peaks,
        durationSeconds: Number(decoded.duration.toFixed(1)),
      };
      if (typeof source === "string") {
        this.peaksCache.set(`url:${source}:${barCount}`, result);
      }
      return result;
    } catch {
      return { peaks: generateFallbackPeaks(fallbackSeed, barCount) };
    }
  }

  public async playMusic(
    config: MusicConfig,
    options: PlayMusicOptions = {}
  ): Promise<void> {
    const mode = options.mode ?? "experience";
    const resolvedConfig: MusicConfig = {
      ...config,
      trimStart: options.overrideTrimStart ?? config.trimStart,
      trimEnd: options.overrideTrimEnd ?? config.trimEnd,
    };

    if (mode === "experience") {
      this.lastExperienceConfig = resolvedConfig;
    }

    this.setMusicVolume(resolvedConfig.musicVolume);
    this.setSfxVolume(resolvedConfig.sfxVolume);

    const key = buildMusicIdentityKey(resolvedConfig);

    // Prevent restarting the exact same continuous track across Welcome -> Cake transitions
    if (
      !options.forceRestart &&
      this.playbackSnapshot.isPlaying &&
      this.playbackSnapshot.currentKey === key &&
      this.playbackSnapshot.activeMode === mode
    ) {
      return;
    }

    // Check silent track
    if (resolvedConfig.source === "builtin") {
      const track = findBuiltinTrack(resolvedConfig.builtinTrackId);
      if (track.isSilent || track.synthStyle === "none") {
        this.stopMusic({ immediate: true });
        return;
      }
    }

    if (this.muted) {
      this.updatePlaybackSnapshot({
        isPlaying: false,
        currentKey: key,
        activeMode: mode,
        error: null,
      });
      return;
    }

    // Unlock/resume AudioContext synchronously inside the user gesture for iOS Safari & Android Chrome
    this.getContext();

    const gen = ++this.playGeneration;
    this.clearActiveTimersAndNodes(true);

    if (resolvedConfig.source === "upload") {
      await this.startUploadedPlayback(resolvedConfig, key, mode, gen);
      return;
    }

    await this.startBuiltinPlayback(resolvedConfig, key, mode, gen);
  }

  private async startBuiltinPlayback(
    config: MusicConfig,
    key: string,
    mode: "experience" | "preview",
    gen: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const buffer = await this.ensureBuiltinBuffer(config.builtinTrackId);
    if (gen !== this.playGeneration || this.muted || !buffer) {
      return;
    }

    const win = clampTrimWindow({
      trimStart: config.trimStart,
      trimEnd: (config.trimEnd ?? 0) > 0 ? (config.trimEnd ?? buffer.duration) : buffer.duration,
      trackDuration: buffer.duration,
    });
    const stopAfter = computeEffectiveStopTime({
      trimStart: win.trimStart,
      trimEnd: win.trimEnd,
      trackDuration: buffer.duration,
      loop: config.loop,
      playbackDurationSeconds: config.playbackDurationSeconds,
    });

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = config.loop;
    if (config.loop) {
      source.loopStart = win.trimStart;
      source.loopEnd = win.trimEnd;
    }

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const targetVol = Math.max(0.0001, clampNumber(this.musicVolume, 0, 1));
    const fadeIn = clampNumber(config.fadeInSeconds, 0, 10);
    const fadeOut = clampNumber(config.fadeOutSeconds, 0, 10);

    if (fadeIn > 0.05) {
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetVol, now + fadeIn);
    } else {
      gain.gain.setValueAtTime(targetVol, now);
    }

    if (stopAfter !== null && fadeOut > 0.05) {
      const fadeStart = Math.max(0.05, stopAfter - fadeOut);
      gain.gain.setValueAtTime(targetVol, now + fadeStart);
      gain.gain.linearRampToValueAtTime(0.0001, now + stopAfter);
    }

    source.connect(gain).connect(ctx.destination);
    this.activeSource = source;
    this.activeMusicGain = gain;

    const startWallMs = performance.now();

    if (stopAfter !== null) {
      source.start(now, win.trimStart, config.loop ? undefined : win.segmentDuration);
      if (config.loop) {
        source.stop(now + stopAfter);
      }
      this.fadeStopTimer = window.setTimeout(() => {
        if (gen === this.playGeneration) {
          this.stopMusic({ immediate: true });
        }
      }, Math.ceil(stopAfter * 1000) + 40);
    } else {
      source.start(now, win.trimStart);
    }

    source.onended = () => {
      if (gen === this.playGeneration && this.activeSource === source) {
        this.stopMusic({ immediate: true });
      }
    };

    this.updatePlaybackSnapshot({
      isPlaying: true,
      currentKey: key,
      activeMode: mode,
      currentTime: win.trimStart,
      duration: buffer.duration,
      error: null,
    });

    const tick = () => {
      if (gen !== this.playGeneration || !this.activeSource) return;
      const elapsed = (performance.now() - startWallMs) / 1000;
      const pos = config.loop
        ? win.trimStart + (elapsed % win.segmentDuration)
        : Math.min(win.trimEnd, win.trimStart + elapsed);
      this.updatePlaybackSnapshot({ currentTime: Number(pos.toFixed(2)) });
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private async startUploadedPlayback(
    config: MusicConfig,
    key: string,
    mode: "experience" | "preview",
    gen: number
  ) {
    const playbackUrl = config.customTrack?.playbackUrl;
    if (!playbackUrl || typeof Audio === "undefined") {
      this.updatePlaybackSnapshot({
        isPlaying: false,
        currentKey: key,
        activeMode: mode,
        error: "Audio file URL is missing or unavailable.",
      });
      return;
    }

    const audio = new Audio();
    audio.preload = "auto";
    audio.setAttribute("playsinline", "true");
    (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    audio.src = playbackUrl;
    this.activeHtmlAudio = audio;

    const fallbackDur = Math.max(5, config.customTrack?.durationSeconds || config.trimEnd || 30);
    let win = clampTrimWindow({
      trimStart: config.trimStart,
      trimEnd: (config.trimEnd ?? 0) > 0 ? (config.trimEnd ?? fallbackDur) : fallbackDur,
      trackDuration: fallbackDur,
    });

    let stopAfter = computeEffectiveStopTime({
      trimStart: win.trimStart,
      trimEnd: win.trimEnd,
      trackDuration: fallbackDur,
      loop: config.loop,
      playbackDurationSeconds: config.playbackDurationSeconds,
    });

    const syncMetadata = () => {
      const actualDuration =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : fallbackDur;
      win = clampTrimWindow({
        trimStart: config.trimStart,
        trimEnd: (config.trimEnd ?? 0) > 0 ? (config.trimEnd ?? actualDuration) : actualDuration,
        trackDuration: actualDuration,
      });
      stopAfter = computeEffectiveStopTime({
        trimStart: win.trimStart,
        trimEnd: win.trimEnd,
        trackDuration: actualDuration,
        loop: config.loop,
        playbackDurationSeconds: config.playbackDurationSeconds,
      });
      this.updatePlaybackSnapshot({ duration: actualDuration });
      if (win.trimStart > 0.1 && audio.currentTime < win.trimStart - 0.2) {
        try {
          audio.currentTime = win.trimStart;
        } catch {
          // ignore seek errors prior to buffer ready
        }
      }
    };

    audio.addEventListener("loadedmetadata", syncMetadata);

    audio.addEventListener("error", () => {
      if (gen !== this.playGeneration) return;
      this.clearActiveTimersAndNodes(true);
      this.updatePlaybackSnapshot({
        isPlaying: false,
        currentKey: key,
        activeMode: mode,
        error: "Unable to play this audio file in your browser.",
      });
    });

    try {
      if (win.trimStart > 0.1) {
        audio.currentTime = win.trimStart;
      }
      audio.volume = config.fadeInSeconds > 0.1 ? 0.02 : clampNumber(this.musicVolume, 0, 1);
      await audio.play();
    } catch (err) {
      if (gen !== this.playGeneration) return;
      const msg =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Tap play or interact with the page to start music."
          : "Unable to play this audio track right now.";
      this.clearActiveTimersAndNodes(true);
      this.updatePlaybackSnapshot({
        isPlaying: false,
        currentKey: key,
        activeMode: mode,
        error: msg,
      });
      return;
    }

    if (gen !== this.playGeneration || this.muted) {
      audio.pause();
      return;
    }

    const startWallMs = performance.now();
    this.updatePlaybackSnapshot({
      isPlaying: true,
      currentKey: key,
      activeMode: mode,
      currentTime: audio.currentTime || win.trimStart,
      duration: fallbackDur,
      error: null,
    });

    this.elementTickTimer = window.setInterval(() => {
      if (gen !== this.playGeneration || this.activeHtmlAudio !== audio) return;

      const elapsed = (performance.now() - startWallMs) / 1000;
      if (stopAfter !== null && elapsed >= stopAfter) {
        this.stopMusic({ immediate: true });
        return;
      }

      if (audio.currentTime >= win.trimEnd - 0.04 || audio.ended) {
        if (config.loop && (stopAfter === null || elapsed < stopAfter - 0.08)) {
          audio.currentTime = win.trimStart;
          if (audio.paused) {
            audio.play().catch(() => undefined);
          }
        } else {
          this.stopMusic({ immediate: true });
          return;
        }
      }

      const envVol = computeEnvelopeGain({
        elapsed,
        totalDuration: stopAfter,
        fadeInSeconds: config.fadeInSeconds,
        fadeOutSeconds: config.fadeOutSeconds,
        baseVolume: this.musicVolume,
      });
      try {
        audio.volume = clampNumber(envVol, 0, 1);
      } catch {
        // iOS read-only audio.volume
      }

      this.updatePlaybackSnapshot({
        currentTime: Number(audio.currentTime.toFixed(2)),
      });
    }, 45);
  }

  public stopMusic(options: { immediate?: boolean; clearExperience?: boolean } = {}) {
    this.playGeneration += 1;
    if (options.clearExperience) {
      this.lastExperienceConfig = null;
    }
    this.clearActiveTimersAndNodes(Boolean(options.immediate));
    this.updatePlaybackSnapshot({
      isPlaying: false,
      activeMode: null,
      currentTime: 0,
    });
  }

  public startCelebrationMusic(mode: "warm" | "playful" | "none" = "warm") {
    if (mode === "none") {
      this.stopMusic({ immediate: true });
      return;
    }
    void this.playMusic(
      {
        source: "builtin",
        builtinTrackId: mode,
        trimStart: 0,
        trimEnd: mode === "warm" ? 24 : 22,
        musicVolume: this.musicVolume,
        sfxVolume: this.sfxVolume,
        fadeInSeconds: 1.2,
        fadeOutSeconds: 1.5,
        loop: true,
        playbackDurationSeconds: 0,
        recentTrackIds: [],
      },
      { mode: "experience" }
    );
  }

  public stopCelebrationMusic() {
    this.stopMusic({ immediate: true });
  }
}

export const soundEngine = new SoundEngine();
