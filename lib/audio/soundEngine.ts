"use client";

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

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private musicPlaying = false;
  private listeners = new Set<() => void>();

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
      this.stopCelebrationMusic();
    }
    this.listeners.forEach((fn) => fn());
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public play(effect: SoundEffect) {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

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
        gain.gain.setValueAtTime(0.08, now);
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
        gain.gain.setValueAtTime(0.14, now);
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
        gain.gain.setValueAtTime(0.1, now);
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
        gain.gain.setValueAtTime(0.1, now);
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
          gain.gain.setValueAtTime(0.07, start);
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
        gain.gain.setValueAtTime(0.09, now);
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
        gain.gain.linearRampToValueAtTime(0.12, now + 0.12);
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
        gain.gain.setValueAtTime(0.16, now);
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
          gain.gain.setValueAtTime(0.11, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
          osc.connect(gain).connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.56);
        });
        break;
      }
    }
  }

  public startCelebrationMusic(mode: "warm" | "playful" | "none" = "warm") {
    if (this.muted || mode === "none" || this.musicPlaying) return;
    const ctx = this.getContext();
    if (!ctx) return;
    this.musicPlaying = true;

    // Gentle Happy Birthday melody motif in soft Rhodes-like triangle tones
    const notes =
      mode === "warm"
        ? [
            { f: 392, d: 0.28 }, // G4
            { f: 392, d: 0.22 }, // G4
            { f: 440, d: 0.48 }, // A4
            { f: 392, d: 0.48 }, // G4
            { f: 523.25, d: 0.48 }, // C5
            { f: 493.88, d: 0.85 }, // B4
            { f: 392, d: 0.28 },
            { f: 392, d: 0.22 },
            { f: 440, d: 0.48 },
            { f: 392, d: 0.48 },
            { f: 587.33, d: 0.48 }, // D5
            { f: 523.25, d: 0.85 }, // C5
          ]
        : [
            { f: 523.25, d: 0.24 },
            { f: 659.25, d: 0.24 },
            { f: 783.99, d: 0.36 },
            { f: 659.25, d: 0.24 },
            { f: 587.33, d: 0.36 },
            { f: 523.25, d: 0.5 },
          ];

    let step = 0;

    const scheduleNext = () => {
      if (!this.musicPlaying || this.muted) return;
      const note = notes[step % notes.length];
      step += 1;
      const c = this.getContext();
      if (c) {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(note.f, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.045, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + note.d * 0.92);
        osc.connect(gain).connect(c.destination);
        osc.start(now);
        osc.stop(now + note.d);
      }
      this.musicTimer = window.setTimeout(scheduleNext, note.d * 1000);
    };

    scheduleNext();
  }

  public stopCelebrationMusic() {
    this.musicPlaying = false;
    if (this.musicTimer !== null && typeof window !== "undefined") {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
