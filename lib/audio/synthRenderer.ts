"use client";

import type { SynthStyle } from "@/lib/audio/musicCatalog";

interface StyleArrangement {
  bpm: number;
  leadType: OscillatorType;
  bassType: OscillatorType;
  padType: OscillatorType;
  melodyMidi: number[];
  bassMidi: number[];
  chordsMidi: number[][];
  drumPattern: "none" | "soft" | "pop" | "bhangra" | "phonk" | "hiphop" | "folk" | "quirky";
  filterHz: number;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const ARRANGEMENTS: Record<Exclude<SynthStyle, "none">, StyleArrangement> = {
  "warm-birthday": {
    bpm: 96,
    leadType: "triangle",
    bassType: "sine",
    padType: "sine",
    melodyMidi: [67, 67, 69, 67, 72, 71, 67, 67, 69, 67, 74, 72, 67, 67, 79, 76, 72, 71, 69, 77, 77, 76, 72, 74, 72, 0],
    bassMidi: [48, 48, 43, 43, 45, 45, 41, 43],
    chordsMidi: [
      [60, 64, 67],
      [55, 59, 62],
      [57, 60, 64],
      [53, 57, 60],
    ],
    drumPattern: "soft",
    filterHz: 2800,
  },
  "playful-birthday": {
    bpm: 120,
    leadType: "triangle",
    bassType: "triangle",
    padType: "sine",
    melodyMidi: [72, 76, 79, 76, 74, 72, 74, 76, 79, 81, 79, 76, 74, 72, 67, 72],
    bassMidi: [48, 55, 57, 53],
    chordsMidi: [
      [60, 64, 67, 71],
      [55, 59, 62],
      [57, 60, 64],
      [53, 57, 60],
    ],
    drumPattern: "pop",
    filterHz: 3600,
  },
  musicbox: {
    bpm: 102,
    leadType: "sine",
    bassType: "sine",
    padType: "sine",
    melodyMidi: [84, 79, 81, 79, 84, 88, 86, 84, 81, 79, 76, 79, 81, 84, 83, 79],
    bassMidi: [60, 55, 57, 53],
    chordsMidi: [
      [60, 67, 72],
      [55, 62, 67],
      [57, 64, 69],
      [53, 60, 65],
    ],
    drumPattern: "none",
    filterHz: 4200,
  },
  "bollywood-romantic": {
    bpm: 88,
    leadType: "triangle",
    bassType: "sine",
    padType: "triangle",
    // Warm Raag Yaman / Major 7th romantic Bollywood melody
    melodyMidi: [69, 71, 73, 74, 76, 74, 73, 71, 69, 68, 69, 73, 74, 76, 78, 76],
    bassMidi: [45, 42, 47, 40],
    chordsMidi: [
      [57, 61, 64, 68],
      [54, 57, 61, 64],
      [59, 62, 66, 69],
      [52, 56, 59, 64],
    ],
    drumPattern: "soft",
    filterHz: 2600,
  },
  "bollywood-pop": {
    bpm: 118,
    leadType: "sawtooth",
    bassType: "triangle",
    padType: "triangle",
    melodyMidi: [69, 72, 74, 76, 74, 72, 69, 72, 74, 76, 79, 76, 74, 72, 71, 69],
    bassMidi: [45, 48, 50, 47],
    chordsMidi: [
      [57, 60, 64],
      [60, 64, 67],
      [62, 65, 69],
      [59, 62, 67],
    ],
    drumPattern: "pop",
    filterHz: 3400,
  },
  "marathi-folk": {
    bpm: 124,
    leadType: "triangle",
    bassType: "sine",
    padType: "triangle",
    // Lively pentatonic Lavani / Dholki celebratory bounce
    melodyMidi: [67, 69, 72, 74, 76, 74, 72, 69, 67, 72, 74, 76, 79, 76, 74, 72],
    bassMidi: [48, 48, 55, 50],
    chordsMidi: [
      [60, 67, 72],
      [62, 69, 74],
      [55, 62, 67],
      [60, 64, 67],
    ],
    drumPattern: "folk",
    filterHz: 3200,
  },
  "punjabi-bhangra": {
    bpm: 132,
    leadType: "sawtooth",
    bassType: "square",
    padType: "triangle",
    // Tumbi pluck energy in minor-dorian
    melodyMidi: [69, 69, 72, 74, 72, 69, 67, 69, 69, 74, 76, 74, 72, 70, 69, 67],
    bassMidi: [45, 45, 43, 45],
    chordsMidi: [
      [57, 60, 64],
      [55, 59, 62],
      [57, 60, 64],
      [53, 57, 60],
    ],
    drumPattern: "bhangra",
    filterHz: 3300,
  },
  "hollywood-cinema": {
    bpm: 84,
    leadType: "triangle",
    bassType: "sine",
    padType: "sawtooth",
    melodyMidi: [64, 67, 72, 74, 76, 74, 72, 71, 69, 71, 72, 76, 79, 76, 74, 72],
    bassMidi: [48, 45, 41, 43],
    chordsMidi: [
      [60, 64, 67, 72],
      [57, 60, 64, 69],
      [53, 57, 60, 65],
      [55, 59, 62, 67],
    ],
    drumPattern: "soft",
    filterHz: 2400,
  },
  "neon-pop": {
    bpm: 122,
    leadType: "sawtooth",
    bassType: "sawtooth",
    padType: "triangle",
    melodyMidi: [72, 74, 76, 79, 76, 74, 72, 74, 76, 79, 83, 81, 79, 76, 74, 72],
    bassMidi: [48, 45, 41, 43],
    chordsMidi: [
      [60, 64, 67],
      [57, 60, 64],
      [53, 57, 60],
      [55, 59, 62],
    ],
    drumPattern: "pop",
    filterHz: 3800,
  },
  "lofi-sad": {
    bpm: 76,
    leadType: "sine",
    bassType: "sine",
    padType: "triangle",
    melodyMidi: [69, 72, 76, 74, 71, 72, 69, 67, 64, 67, 69, 72, 71, 69, 67, 64],
    bassMidi: [45, 41, 48, 43],
    chordsMidi: [
      [57, 60, 64, 67],
      [53, 57, 60, 64],
      [60, 64, 67, 71],
      [55, 59, 62, 65],
    ],
    drumPattern: "hiphop",
    filterHz: 1750,
  },
  "funny-meme": {
    bpm: 136,
    leadType: "square",
    bassType: "triangle",
    padType: "sine",
    melodyMidi: [72, 75, 76, 79, 76, 75, 72, 0, 74, 77, 79, 82, 79, 77, 74, 72],
    bassMidi: [48, 55, 50, 55],
    chordsMidi: [
      [60, 64, 67],
      [62, 65, 69],
      [55, 59, 62],
      [60, 64, 67],
    ],
    drumPattern: "quirky",
    filterHz: 3100,
  },
  "phonk-drift": {
    bpm: 140,
    leadType: "square",
    bassType: "sawtooth",
    padType: "triangle",
    // Phonk cowbell + Phrygian dark bounce
    melodyMidi: [64, 65, 64, 69, 68, 64, 65, 64, 71, 69, 68, 65, 64, 65, 68, 64],
    bassMidi: [40, 40, 41, 38],
    chordsMidi: [
      [52, 56, 59],
      [53, 57, 60],
      [50, 53, 57],
      [52, 56, 59],
    ],
    drumPattern: "phonk",
    filterHz: 2900,
  },
  "hiphop-groove": {
    bpm: 94,
    leadType: "triangle",
    bassType: "sine",
    padType: "triangle",
    melodyMidi: [67, 70, 72, 74, 72, 70, 67, 65, 67, 70, 72, 77, 75, 72, 70, 67],
    bassMidi: [43, 46, 48, 41],
    chordsMidi: [
      [55, 58, 62, 65],
      [58, 62, 65, 69],
      [60, 63, 67, 70],
      [53, 57, 60, 64],
    ],
    drumPattern: "hiphop",
    filterHz: 2400,
  },
  "romantic-rhodes": {
    bpm: 82,
    leadType: "sine",
    bassType: "sine",
    padType: "triangle",
    melodyMidi: [71, 74, 76, 78, 76, 74, 71, 69, 67, 69, 71, 74, 76, 74, 71, 67],
    bassMidi: [43, 47, 48, 45],
    chordsMidi: [
      [55, 59, 62, 66],
      [59, 62, 66, 69],
      [60, 64, 67, 71],
      [57, 60, 64, 67],
    ],
    drumPattern: "soft",
    filterHz: 2200,
  },
};

function scheduleKick(ctx: OfflineAudioContext, dest: AudioNode, at: number, punch = 0.24) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(145, at);
  osc.frequency.exponentialRampToValueAtTime(42, at + 0.14);
  gain.gain.setValueAtTime(punch, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
  osc.connect(gain).connect(dest);
  osc.start(at);
  osc.stop(at + 0.19);
}

function scheduleNoiseHit(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  noiseBuffer: AudioBuffer,
  at: number,
  duration: number,
  filterFreq: number,
  level: number
) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.setValueAtTime(filterFreq, at);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
  src.connect(filter).connect(gain).connect(dest);
  src.start(at);
  src.stop(at + duration + 0.01);
}

function scheduleCowbell(ctx: OfflineAudioContext, dest: AudioNode, at: number, midi = 79) {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc1.type = "square";
  osc2.type = "square";
  const base = midiToFreq(midi);
  osc1.frequency.setValueAtTime(base, at);
  osc2.frequency.setValueAtTime(base * 1.48, at);
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1100, at);
  gain.gain.setValueAtTime(0.11, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(gain).connect(dest);
  osc1.start(at);
  osc2.start(at);
  osc1.stop(at + 0.19);
  osc2.stop(at + 0.19);
}

export async function renderBuiltinTrackBuffer(
  synthStyle: SynthStyle,
  durationSeconds: number,
  sampleRate = 22050
): Promise<AudioBuffer | null> {
  if (typeof window === "undefined" || synthStyle === "none") return null;

  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;
  if (!OfflineCtx) return null;

  const style = ARRANGEMENTS[synthStyle] ?? ARRANGEMENTS["warm-birthday"];
  const length = Math.max(sampleRate, Math.floor(sampleRate * durationSeconds));
  const ctx = new OfflineCtx(1, length, sampleRate);

  const masterFilter = ctx.createBiquadFilter();
  masterFilter.type = "lowpass";
  masterFilter.frequency.setValueAtTime(style.filterHz, 0);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.82, 0);
  masterFilter.connect(masterGain).connect(ctx.destination);

  // Short white-noise buffer for hats/claps
  const noiseLength = Math.floor(sampleRate * 0.15);
  const noiseBuffer = ctx.createBuffer(1, noiseLength, sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noiseLength; i++) {
    noiseData[i] = Math.random() * 2 - 1;
  }

  const stepSec = 60 / style.bpm / 2; // 8th-note grid
  const totalSteps = Math.floor(durationSeconds / stepSec);

  for (let step = 0; step < totalSteps; step++) {
    const at = step * stepSec;
    if (at >= durationSeconds - 0.05) break;

    // 1. Lead melody every 2 steps (quarter beat) or upbeat rhythm
    if (step % 2 === 0) {
      const mIdx = Math.floor(step / 2) % style.melodyMidi.length;
      const midi = style.melodyMidi[mIdx] ?? 0;
      if (midi > 0) {
        if (style.drumPattern === "phonk" && step % 4 === 0) {
          scheduleCowbell(ctx, masterFilter, at, midi);
        } else {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = style.leadType;
          osc.frequency.setValueAtTime(midiToFreq(midi), at);
          const noteDur = Math.min(stepSec * 1.85, durationSeconds - at);
          gain.gain.setValueAtTime(0.001, at);
          gain.gain.linearRampToValueAtTime(0.16, at + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, at + noteDur);
          osc.connect(gain).connect(masterFilter);
          osc.start(at);
          osc.stop(at + noteDur + 0.01);
        }
      }
    }

    // 2. Warm pad chord every 8 steps (1 bar)
    if (step % 8 === 0) {
      const chord = style.chordsMidi[Math.floor(step / 8) % style.chordsMidi.length];
      const chordDur = Math.min(stepSec * 7.8, durationSeconds - at);
      for (const note of chord) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = style.padType;
        osc.frequency.setValueAtTime(midiToFreq(note), at);
        gain.gain.setValueAtTime(0.001, at);
        gain.gain.linearRampToValueAtTime(0.048, at + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, at + chordDur);
        osc.connect(gain).connect(masterFilter);
        osc.start(at);
        osc.stop(at + chordDur + 0.02);
      }

      // 3. Bass pulse
      const bassNote = style.bassMidi[Math.floor(step / 8) % style.bassMidi.length];
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = style.bassType;
      bassOsc.frequency.setValueAtTime(midiToFreq(bassNote), at);
      const bassDur = Math.min(stepSec * 3.8, durationSeconds - at);
      bassGain.gain.setValueAtTime(0.001, at);
      bassGain.gain.linearRampToValueAtTime(0.18, at + 0.02);
      bassGain.gain.exponentialRampToValueAtTime(0.001, at + bassDur);
      bassOsc.connect(bassGain).connect(masterFilter);
      bassOsc.start(at);
      bassOsc.stop(at + bassDur + 0.01);
    }

    // 4. Drums per pattern
    switch (style.drumPattern) {
      case "soft":
        if (step % 8 === 0) scheduleKick(ctx, masterFilter, at, 0.14);
        if (step % 4 === 2) scheduleNoiseHit(ctx, masterFilter, noiseBuffer, at, 0.04, 4800, 0.03);
        break;
      case "pop":
        if (step % 4 === 0) scheduleKick(ctx, masterFilter, at, 0.22);
        if (step % 8 === 4) scheduleNoiseHit(ctx, masterFilter, noiseBuffer, at, 0.09, 1800, 0.09);
        if (step % 2 === 1) scheduleNoiseHit(ctx, masterFilter, noiseBuffer, at, 0.03, 6200, 0.04);
        break;
      case "bhangra":
        if (step % 8 === 0 || step % 8 === 3 || step % 8 === 6) {
          scheduleKick(ctx, masterFilter, at, 0.26);
        }
        if (step % 4 === 2) {
          scheduleNoiseHit(ctx, masterFilter, noiseBuffer, at, 0.08, 2200, 0.1);
        }
        break;
      case "folk":
        if (step % 8 === 0 || step % 8 === 5) scheduleKick(ctx, masterFilter, at, 0.22);
        if (step % 2 === 1) scheduleNoiseHit(ctx, masterFilter, noiseBuffer, at, 0.04, 4200, 0.055);
        break;
      case "phonk":
        if (step % 8 === 0 || step % 8 === 3) scheduleKick(ctx, masterFilter, at, 0.3);
        if (step % 8 === 4) scheduleNoiseHit(ctx, masterFilter, noiseBuffer, at, 0.11, 2000, 0.11);
        if (step % 2 === 1) scheduleNoiseHit(ctx, masterFilter, noiseBuffer, at, 0.035, 7000, 0.055);
        break;
      case "hiphop":
        if (step % 8 === 0 || step % 8 === 5) scheduleKick(ctx, masterFilter, at, 0.24);
        if (step % 8 === 4) scheduleNoiseHit(ctx, masterFilter, noiseBuffer, at, 0.08, 1600, 0.075);
        if (step % 2 === 0) scheduleNoiseHit(ctx, masterFilter, noiseBuffer, at, 0.03, 5500, 0.03);
        break;
      case "quirky":
        if (step % 4 === 0) scheduleKick(ctx, masterFilter, at, 0.2);
        if (step % 4 === 2) scheduleCowbell(ctx, masterFilter, at, 84);
        break;
      case "none":
        break;
    }
  }

  return ctx.startRendering();
}
