"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { soundEngine } from "@/lib/audio/soundEngine";
import type { ResolvedRecipientExperience } from "@/lib/content/experienceContent";
import type { ExperienceMood, MixedMoodWeights } from "@/lib/schema/profile";

interface StageWelcomeProps {
  recipientName: string;
  experience: ResolvedRecipientExperience;
  allowSkip?: boolean;
  isPreview?: boolean;
  onContinue: () => void;
  onSkipToCake?: () => void;
}

const MAX_NO_STEP = 5;

interface MoodMotionConfig {
  effectiveStyle: "funny" | "cute" | "emotional" | "romantic";
  buttonGradient: string;
  buttonGlow: string;
  popDurationMs: number;
  yesPopAnimate: {
    scale?: number[];
    scaleX?: number[];
    scaleY?: number[];
    rotate?: number[];
  };
  noGrowScales: number[];
  showPopBurst: boolean;
  showSoftGlowAura: boolean;
  popBurstLabel?: string;
}

function resolveMoodMotion(
  mood: ExperienceMood,
  mixedWeights: MixedMoodWeights
): MoodMotionConfig {
  let effective: "funny" | "cute" | "emotional" | "romantic" =
    mood === "mixed" ? "cute" : mood;

  if (mood === "mixed") {
    const entries: Array<["funny" | "cute" | "emotional" | "romantic", number]> = [
      ["funny", mixedWeights.funny],
      ["cute", mixedWeights.cute],
      ["emotional", mixedWeights.emotional],
      ["romantic", mixedWeights.romantic],
    ];
    entries.sort((a, b) => b[1] - a[1]);
    effective = entries[0][0];
  }

  switch (effective) {
    case "funny":
      return {
        effectiveStyle: "funny",
        buttonGradient: "from-amber-400 via-rose-500 to-pink-500",
        buttonGlow: "shadow-lg shadow-amber-400/40",
        popDurationMs: 620,
        yesPopAnimate: {
          scaleX: [1, 1.32, 0.86, 1.4, 0.25],
          scaleY: [1, 0.82, 1.24, 1.34, 0.25],
          rotate: [0, -4, 4, -2, 0],
        },
        noGrowScales: [1, 1.08, 1.16, 1.24, 1.32, 1.38],
        showPopBurst: true,
        showSoftGlowAura: false,
        popBurstLabel: "POP! 🎉",
      };

    case "emotional":
      return {
        effectiveStyle: "emotional",
        buttonGradient: "from-rose-400 via-amber-300 to-rose-400",
        buttonGlow: "shadow-lg shadow-amber-300/45",
        popDurationMs: 680,
        yesPopAnimate: {
          scale: [1, 1.12, 1.08, 1],
        },
        noGrowScales: [1, 1.03, 1.06, 1.09, 1.12, 1.15],
        showPopBurst: false,
        showSoftGlowAura: true,
      };

    case "romantic":
      return {
        effectiveStyle: "romantic",
        buttonGradient: "from-rose-500 via-pink-500 to-purple-400",
        buttonGlow: "shadow-xl shadow-rose-400/50",
        popDurationMs: 660,
        yesPopAnimate: {
          scale: [1, 1.18, 1.12, 0.96],
        },
        noGrowScales: [1, 1.05, 1.1, 1.14, 1.18, 1.22],
        showPopBurst: true,
        showSoftGlowAura: true,
        popBurstLabel: "💗",
      };

    case "cute":
    default:
      return {
        effectiveStyle: "cute",
        buttonGradient: "from-pink-400 via-rose-400 to-pink-500",
        buttonGlow: "shadow-lg shadow-pink-300/50",
        popDurationMs: 560,
        yesPopAnimate: {
          scale: [1, 1.24, 1.32, 0.35],
        },
        noGrowScales: [1, 1.06, 1.12, 1.18, 1.24, 1.3],
        showPopBurst: true,
        showSoftGlowAura: false,
        popBurstLabel: "✨🌸✨",
      };
  }
}

interface FlowerSpec {
  id: string;
  posClass: string;
  size: number;
  petalColor: string;
  petalAlt: string;
  centerColor: string;
  delay: number;
  rotate: number;
}

const OPENING_CORNER_FLOWERS: FlowerSpec[] = [
  {
    id: "open-tl",
    posClass: "top-14 left-3 sm:top-16 sm:left-10 opacity-75",
    size: 46,
    petalColor: "#fbcfe8",
    petalAlt: "#fce7f3",
    centerColor: "#fde68a",
    delay: 0.05,
    rotate: -14,
  },
  {
    id: "open-br",
    posClass: "bottom-6 right-4 sm:bottom-10 sm:right-12 opacity-75",
    size: 50,
    petalColor: "#ddd6fe",
    petalAlt: "#ede9fe",
    centerColor: "#fde68a",
    delay: 0.12,
    rotate: 18,
  },
];

const BLOOM_FLOWERS: FlowerSpec[] = [
  {
    id: "fl-tl",
    posClass: "top-14 left-2 sm:top-10 sm:left-10",
    size: 80,
    petalColor: "#fda4af",
    petalAlt: "#fecdd3",
    centerColor: "#fde047",
    delay: 0.08,
    rotate: -12,
  },
  {
    id: "fl-tr",
    posClass: "top-14 right-2 sm:top-10 sm:right-12",
    size: 86,
    petalColor: "#f9a8d4",
    petalAlt: "#fbcfe8",
    centerColor: "#fbbf24",
    delay: 0.18,
    rotate: 16,
  },
  {
    id: "fl-ml",
    posClass: "top-[42%] left-2 sm:left-8 hidden sm:block",
    size: 68,
    petalColor: "#c4b5fd",
    petalAlt: "#ddd6fe",
    centerColor: "#fde047",
    delay: 0.3,
    rotate: 8,
  },
  {
    id: "fl-mr",
    posClass: "top-[44%] right-2 sm:right-8 hidden sm:block",
    size: 70,
    petalColor: "#fdba74",
    petalAlt: "#fed7aa",
    centerColor: "#fef08a",
    delay: 0.36,
    rotate: -18,
  },
  {
    id: "fl-bl",
    posClass: "bottom-4 left-3 sm:bottom-10 sm:left-14",
    size: 82,
    petalColor: "#f472b6",
    petalAlt: "#fbcfe8",
    centerColor: "#facc15",
    delay: 0.24,
    rotate: 10,
  },
  {
    id: "fl-br",
    posClass: "bottom-4 right-3 sm:bottom-10 sm:right-14",
    size: 76,
    petalColor: "#fca5a5",
    petalAlt: "#fecaca",
    centerColor: "#fde047",
    delay: 0.28,
    rotate: -14,
  },
  {
    id: "fl-tc",
    posClass: "top-3 left-1/2 -translate-x-1/2 sm:top-6",
    size: 58,
    petalColor: "#f9a8d4",
    petalAlt: "#fce7f3",
    centerColor: "#fde047",
    delay: 0.42,
    rotate: 5,
  },
];

interface FloatingElementSpec {
  id: string;
  leftPct: number;
  delay: number;
  duration: number;
  driftX: number;
  color: string;
  kind: "petal" | "heart" | "sparkle";
  size: number;
}

function getAmbientFloats(mood: ExperienceMood): FloatingElementSpec[] {
  if (mood === "romantic") {
    return [
      { id: "r1", leftPct: 10, delay: 0.1, duration: 5.5, driftX: 16, color: "#fb7185", kind: "heart", size: 15 },
      { id: "r2", leftPct: 26, delay: 1.0, duration: 6.1, driftX: -14, color: "#f472b6", kind: "heart", size: 13 },
      { id: "r3", leftPct: 45, delay: 0.5, duration: 5.7, driftX: 12, color: "#fda4af", kind: "petal", size: 15 },
      { id: "r4", leftPct: 70, delay: 1.5, duration: 6.0, driftX: -18, color: "#fbcfe8", kind: "heart", size: 14 },
      { id: "r5", leftPct: 86, delay: 0.4, duration: 5.3, driftX: 14, color: "#fb7185", kind: "heart", size: 13 },
    ];
  }
  if (mood === "funny") {
    return [
      { id: "fn1", leftPct: 12, delay: 0.1, duration: 5.0, driftX: 20, color: "#fbbf24", kind: "sparkle", size: 15 },
      { id: "fn2", leftPct: 30, delay: 0.9, duration: 5.4, driftX: -16, color: "#f472b6", kind: "petal", size: 14 },
      { id: "fn3", leftPct: 60, delay: 0.4, duration: 5.2, driftX: 15, color: "#a78bfa", kind: "sparkle", size: 14 },
      { id: "fn4", leftPct: 82, delay: 1.2, duration: 5.6, driftX: -18, color: "#fb7185", kind: "petal", size: 14 },
    ];
  }
  if (mood === "emotional") {
    return [
      { id: "em1", leftPct: 14, delay: 0.2, duration: 6.4, driftX: 12, color: "#fde68a", kind: "sparkle", size: 14 },
      { id: "em2", leftPct: 38, delay: 1.1, duration: 6.8, driftX: -10, color: "#fecdd3", kind: "petal", size: 15 },
      { id: "em3", leftPct: 68, delay: 0.6, duration: 6.5, driftX: 12, color: "#ddd6fe", kind: "petal", size: 14 },
      { id: "em4", leftPct: 88, delay: 1.5, duration: 6.2, driftX: -12, color: "#fda4af", kind: "heart", size: 12 },
    ];
  }
  return [
    { id: "f1", leftPct: 10, delay: 0.1, duration: 5.5, driftX: 18, color: "#fda4af", kind: "petal", size: 14 },
    { id: "f2", leftPct: 24, delay: 1.2, duration: 6.2, driftX: -14, color: "#f9a8d4", kind: "heart", size: 13 },
    { id: "f3", leftPct: 42, delay: 0.6, duration: 5.8, driftX: 12, color: "#ddd6fe", kind: "petal", size: 15 },
    { id: "f4", leftPct: 68, delay: 1.7, duration: 6.0, driftX: -18, color: "#fbcfe8", kind: "petal", size: 14 },
    { id: "f5", leftPct: 84, delay: 0.4, duration: 5.4, driftX: 14, color: "#fb7185", kind: "heart", size: 12 },
    { id: "f6", leftPct: 92, delay: 1.4, duration: 6.4, driftX: -12, color: "#fecdd3", kind: "petal", size: 13 },
  ];
}

function getCelebrationPetals(mood: ExperienceMood): FloatingElementSpec[] {
  if (mood === "romantic") {
    return [
      { id: "cp1", leftPct: 10, delay: 0, duration: 4.5, driftX: 18, color: "#fb7185", kind: "heart", size: 16 },
      { id: "cp2", leftPct: 22, delay: 0.3, duration: 4.9, driftX: -16, color: "#fda4af", kind: "petal", size: 16 },
      { id: "cp3", leftPct: 38, delay: 0.15, duration: 4.6, driftX: 14, color: "#f472b6", kind: "heart", size: 15 },
      { id: "cp4", leftPct: 54, delay: 0.45, duration: 4.8, driftX: -18, color: "#fecdd3", kind: "petal", size: 17 },
      { id: "cp5", leftPct: 72, delay: 0.25, duration: 4.7, driftX: 18, color: "#fb7185", kind: "heart", size: 15 },
      { id: "cp6", leftPct: 88, delay: 0.5, duration: 5.0, driftX: -14, color: "#fbcfe8", kind: "petal", size: 15 },
    ];
  }
  if (mood === "emotional") {
    return [
      { id: "ep1", leftPct: 12, delay: 0.1, duration: 5.4, driftX: 10, color: "#fde68a", kind: "sparkle", size: 14 },
      { id: "ep2", leftPct: 28, delay: 0.4, duration: 5.8, driftX: -10, color: "#fecdd3", kind: "petal", size: 15 },
      { id: "ep3", leftPct: 52, delay: 0.2, duration: 5.5, driftX: 12, color: "#fde68a", kind: "sparkle", size: 15 },
      { id: "ep4", leftPct: 74, delay: 0.6, duration: 5.9, driftX: -12, color: "#fbcfe8", kind: "petal", size: 15 },
      { id: "ep5", leftPct: 90, delay: 0.35, duration: 5.6, driftX: 10, color: "#fda4af", kind: "heart", size: 13 },
    ];
  }
  return [
    { id: "p1", leftPct: 8, delay: 0.0, duration: 4.2, driftX: 24, color: "#fda4af", kind: "petal", size: 16 },
    { id: "p2", leftPct: 18, delay: 0.35, duration: 4.6, driftX: -20, color: "#f9a8d4", kind: "petal", size: 15 },
    { id: "p3", leftPct: 30, delay: 0.2, duration: 4.4, driftX: 18, color: "#c4b5fd", kind: "petal", size: 14 },
    { id: "p4", leftPct: 45, delay: 0.55, duration: 4.8, driftX: -16, color: "#fecdd3", kind: "petal", size: 17 },
    { id: "p5", leftPct: 58, delay: 0.15, duration: 4.3, driftX: 22, color: "#fda4af", kind: "heart", size: 14 },
    { id: "p6", leftPct: 72, delay: 0.45, duration: 4.7, driftX: -24, color: "#f9a8d4", kind: "petal", size: 16 },
    { id: "p7", leftPct: 82, delay: 0.1, duration: 4.5, driftX: 16, color: "#ddd6fe", kind: "sparkle", size: 15 },
    { id: "p8", leftPct: 93, delay: 0.6, duration: 4.9, driftX: -18, color: "#fbcfe8", kind: "petal", size: 14 },
  ];
}

interface ConfettiDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  life: number;
}

const MOOD_CONFETTI_COLORS: Record<ExperienceMood, string[]> = {
  cute: ["#fb7185", "#f472b6", "#fbcfe8", "#c084fc", "#fde047"],
  funny: ["#fbbf24", "#fb7185", "#34d399", "#a78bfa", "#38bdf8"],
  emotional: ["#fbbf24", "#fde68a", "#fda4af", "#fdba74", "#fef3c7"],
  romantic: ["#e11d48", "#fb7185", "#f472b6", "#fda4af", "#fbcfe8"],
  mixed: ["#fb7185", "#f472b6", "#fbbf24", "#c084fc", "#86efac"],
};

function SubtleConfetti({ active, mood }: { active: boolean; mood: ExperienceMood }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!active || reduceMotion) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const isCalm = mood === "emotional";
    const count = isCalm ? 34 : mood === "funny" ? 78 : 60;
    const palette = MOOD_CONFETTI_COLORS[mood] ?? MOOD_CONFETTI_COLORS.cute;
    const dots: ConfettiDot[] = Array.from({ length: count }, (_, i) => {
      const side = i % 2 === 0 ? 0.22 : 0.78;
      return {
        x: canvas.width * side + ((i % 7) - 3) * 16,
        y: canvas.height * 0.45,
        vx: (Math.random() - (side === 0.22 ? 0.35 : 0.65)) * (isCalm ? 4.5 : 8.5),
        vy: -Math.random() * (isCalm ? 6 : 10.5) - 3,
        size: isCalm ? 4 + (i % 3) : 5 + (i % 4) * 1.6,
        color: palette[i % palette.length],
        rotation: (i * 0.7) % (Math.PI * 2),
        vr: ((i % 5) - 2) * (isCalm ? 0.025 : 0.065),
        life: 1,
      };
    });

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      for (const d of dots) {
        if (d.life <= 0 || d.y > canvas.height + 24) continue;
        alive += 1;
        d.x += d.vx;
        d.y += d.vy;
        d.vy += isCalm ? 0.11 : 0.19;
        d.vx *= 0.992;
        d.rotation += d.vr;
        d.life -= isCalm ? 0.004 : 0.0052;

        ctx.save();
        ctx.globalAlpha = Math.max(0, d.life * (isCalm ? 0.65 : 0.85));
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rotation);
        ctx.fillStyle = d.color;
        if (isCalm) {
          ctx.beginPath();
          ctx.arc(0, 0, d.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-d.size / 2, -d.size / 3, d.size, d.size * 0.66);
        }
        ctx.restore();
      }
      if (alive > 0) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [active, mood, reduceMotion]);

  if (!active || reduceMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-30"
      aria-hidden="true"
    />
  );
}

function FloatingPetalsAndHearts({
  items,
  reduceMotion,
}: {
  items: FloatingElementSpec[];
  reduceMotion: boolean;
}) {
  if (reduceMotion) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      {items.map((item) => (
        <motion.div
          key={item.id}
          initial={{ y: -30, x: 0, opacity: 0, rotate: 0 }}
          animate={{
            y: ["0vh", "102vh"],
            x: [0, item.driftX, -item.driftX * 0.5],
            opacity: [0, 0.78, 0.72, 0],
            rotate: [0, 140, 260],
          }}
          transition={{
            delay: item.delay,
            duration: item.duration,
            ease: "easeInOut",
          }}
          style={{ left: `${item.leftPct}%`, width: item.size, height: item.size }}
          className="absolute top-0"
        >
          {item.kind === "heart" ? (
            <svg viewBox="0 0 24 24" fill={item.color} className="h-full w-full">
              <path d="M12 21s-7.5-4.7-9.6-9C.6 8.4 3 4.5 6.8 4.5c2 0 3.7 1 5.2 2.7 1.5-1.7 3.2-2.7 5.2-2.7 3.8 0 6.2 3.9 4.4 7.5-2.1 4.3-9.6 9-9.6 9z" />
            </svg>
          ) : item.kind === "sparkle" ? (
            <svg viewBox="0 0 24 24" fill={item.color} className="h-full w-full">
              <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill={item.color} className="h-full w-full">
              <path d="M12 2C16.5 5 19 10.2 17 16c-1.1 3.1-3.1 5-5 6-1.9-1-3.9-2.9-5-6C5 10.2 7.5 5 12 2z" />
            </svg>
          )}
        </motion.div>
      ))}
    </div>
  );
}

function BloomingFlower({
  flower,
  reduceMotion,
}: {
  flower: FlowerSpec;
  reduceMotion: boolean;
}) {
  return (
    <motion.div
      aria-hidden="true"
      initial={
        reduceMotion
          ? { opacity: 0.9 }
          : { opacity: 0, scale: 0.12, rotate: flower.rotate - 40 }
      }
      animate={
        reduceMotion
          ? { opacity: 0.95 }
          : { opacity: 1, scale: 1, rotate: flower.rotate }
      }
      transition={
        reduceMotion
          ? { duration: 0.25 }
          : {
              delay: flower.delay,
              type: "spring",
              stiffness: 180,
              damping: 15,
            }
      }
      className={`pointer-events-none fixed z-10 ${flower.posClass}`}
      style={{ width: flower.size, height: flower.size }}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-sm">
        <ellipse
          cx="26"
          cy="76"
          rx="14"
          ry="7"
          transform="rotate(-32 26 76)"
          fill="#86efac"
        />
        <ellipse
          cx="74"
          cy="76"
          rx="14"
          ry="7"
          transform="rotate(32 74 76)"
          fill="#4ade80"
        />
        {[0, 72, 144, 216, 288].map((deg, idx) => (
          <g key={deg} transform={`rotate(${deg} 50 50)`}>
            <ellipse
              cx="50"
              cy="25"
              rx="15"
              ry="22"
              fill={idx % 2 === 0 ? flower.petalColor : flower.petalAlt}
            />
          </g>
        ))}
        <circle cx="50" cy="50" r="13" fill={flower.centerColor} />
        <circle cx="46" cy="47" r="2.2" fill="#f59e0b" opacity="0.65" />
        <circle cx="54" cy="48" r="2" fill="#f59e0b" opacity="0.65" />
        <circle cx="50" cy="54" r="2.2" fill="#f59e0b" opacity="0.65" />
      </svg>
    </motion.div>
  );
}

function MemeCat({ mood }: { mood: "curious" | "pleading" | "mean" | "happy" }) {
  return (
    <svg
      viewBox="0 0 240 205"
      className="h-40 w-44 sm:h-48 sm:w-52 drop-shadow-md select-none"
      role="img"
      aria-label={
        mood === "happy"
          ? "Cute happy meme cat cheering with pink blush cheeks and a tiny heart"
          : mood === "curious"
            ? "Cute peeking cartoon cat holding a pastel birthday envelope"
            : "Cute expressive cartoon cat reacting playfully"
      }
    >
      <path
        d={
          mood === "happy"
            ? "M176 150 C212 142, 222 104, 202 88"
            : "M174 156 C206 156, 214 134, 200 120"
        }
        fill="none"
        stroke="#fff3e6"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d={
          mood === "happy"
            ? "M176 150 C212 142, 222 104, 202 88"
            : "M174 156 C206 156, 214 134, 200 120"
        }
        fill="none"
        stroke="#4a3728"
        strokeWidth="3.8"
        strokeLinecap="round"
      />

      <path
        d="M64 72 L52 24 L98 50 Z"
        fill="#fffbf7"
        stroke="#4a3728"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M68 62 L61 36 L88 50 Z" fill="#fda4af" opacity="0.85" />
      <path
        d="M176 72 L188 24 L142 50 Z"
        fill="#fffbf7"
        stroke="#4a3728"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M172 62 L179 36 L152 50 Z" fill="#fda4af" opacity="0.85" />

      <ellipse
        cx="120"
        cy="148"
        rx="62"
        ry="42"
        fill="#fffbf7"
        stroke="#4a3728"
        strokeWidth="4"
      />
      <ellipse
        cx="120"
        cy="92"
        rx="68"
        ry="54"
        fill="#fffbf7"
        stroke="#4a3728"
        strokeWidth="4"
      />

      <path
        d="M138 42 C164 48, 178 64, 182 80 C164 82, 146 68, 138 42 Z"
        fill="#fed7aa"
        opacity="0.85"
      />
      <path
        d="M114 42 V54 M126 42 V52"
        stroke="#e7c6a5"
        strokeWidth="4"
        strokeLinecap="round"
      />

      <ellipse cx="76" cy="104" rx="12" ry="7" fill="#fda4af" opacity="0.72" />
      <ellipse cx="164" cy="104" rx="12" ry="7" fill="#fda4af" opacity="0.72" />

      <g stroke="#4a3728" strokeWidth="2.5" strokeLinecap="round" opacity="0.78">
        <line x1="36" y1="92" x2="58" y2="96" />
        <line x1="34" y1="104" x2="58" y2="103" />
        <line x1="204" y1="92" x2="182" y2="96" />
        <line x1="206" y1="104" x2="182" y2="103" />
      </g>

      {mood === "curious" && (
        <g>
          <circle cx="92" cy="86" r="12" fill="#23160f" />
          <circle cx="87.5" cy="81" r="4.5" fill="#ffffff" />
          <circle cx="96" cy="90" r="2" fill="#ffffff" />
          <circle cx="148" cy="86" r="12" fill="#23160f" />
          <circle cx="143.5" cy="81" r="4.5" fill="#ffffff" />
          <circle cx="152" cy="90" r="2" fill="#ffffff" />
        </g>
      )}

      {mood === "pleading" && (
        <g>
          <circle cx="92" cy="87" r="15" fill="#1e130c" />
          <circle cx="86" cy="80" r="6" fill="#ffffff" />
          <circle cx="98" cy="92" r="2.8" fill="#ffffff" />
          <ellipse cx="92" cy="99" rx="8" ry="3" fill="#93c5fd" opacity="0.85" />
          <circle cx="148" cy="87" r="15" fill="#1e130c" />
          <circle cx="142" cy="80" r="6" fill="#ffffff" />
          <circle cx="154" cy="92" r="2.8" fill="#ffffff" />
          <ellipse cx="148" cy="99" rx="8" ry="3" fill="#93c5fd" opacity="0.85" />
          <path d="M76 68 Q87 63 98 69" fill="none" stroke="#4a3728" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M164 68 Q153 63 142 69" fill="none" stroke="#4a3728" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}

      {mood === "mean" && (
        <g>
          <ellipse cx="92" cy="88" rx="12" ry="10" fill="#1e130c" />
          <circle cx="88" cy="84" r="3.8" fill="#ffffff" />
          <ellipse cx="148" cy="88" rx="12" ry="10" fill="#1e130c" />
          <circle cx="144" cy="84" r="3.8" fill="#ffffff" />
          <path d="M74 71 L104 79" stroke="#4a3728" strokeWidth="4" strokeLinecap="round" />
          <path d="M166 71 L136 79" stroke="#4a3728" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {mood === "happy" && (
        <g>
          <path d="M78 88 Q92 70 106 88" fill="none" stroke="#2b1d14" strokeWidth="5" strokeLinecap="round" />
          <path d="M134 88 Q148 70 162 88" fill="none" stroke="#2b1d14" strokeWidth="5" strokeLinecap="round" />
          <path d="M58 64 L61 70 L67 73 L61 76 L58 82 L55 76 L49 73 L55 70 Z" fill="#fbbf24" />
          <path d="M184 56 L186 61 L191 63 L186 65 L184 70 L182 65 L177 63 L182 61 Z" fill="#fb7185" />
        </g>
      )}

      <polygon points="116,99 124,99 120,104" fill="#fb7185" />
      {mood === "pleading" || mood === "mean" ? (
        <path d="M108 112 Q120 104 132 112" fill="none" stroke="#4a3728" strokeWidth="3.2" strokeLinecap="round" />
      ) : mood === "happy" ? (
        <g>
          <path d="M107 107 Q113 115 120 107 Q127 115 133 107" fill="none" stroke="#4a3728" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M114 112 Q120 123 126 112 Z" fill="#fb7185" />
        </g>
      ) : (
        <path d="M108 108 Q114 115 120 108 Q126 115 132 108" fill="none" stroke="#4a3728" strokeWidth="3.2" strokeLinecap="round" />
      )}

      {mood === "happy" ? (
        <g>
          <ellipse cx="66" cy="134" rx="15" ry="11" transform="rotate(-26 66 134)" fill="#fffbf7" stroke="#4a3728" strokeWidth="3.6" />
          <ellipse cx="174" cy="134" rx="15" ry="11" transform="rotate(26 174 134)" fill="#fffbf7" stroke="#4a3728" strokeWidth="3.6" />
          <circle cx="64" cy="134" r="3.5" fill="#fda4af" />
          <circle cx="176" cy="134" r="3.5" fill="#fda4af" />
          <path d="M120 156 C120 149, 108 145, 105 153 C102 162, 120 172, 120 172 C120 172, 138 162, 135 153 C132 145, 120 149, 120 156 Z" fill="#f43f5e" />
        </g>
      ) : (
        <g>
          <rect x="84" y="148" width="72" height="36" rx="7" fill="#ffe4e6" stroke="#4a3728" strokeWidth="3.2" />
          <path d="M86 150 L120 170 L154 150" fill="none" stroke="#fb7185" strokeWidth="2.8" />
          <circle cx="120" cy="168" r="5" fill="#f43f5e" />
          <ellipse cx="80" cy="148" rx="13" ry="10" fill="#fffbf7" stroke="#4a3728" strokeWidth="3.5" />
          <ellipse cx="160" cy="148" rx="13" ry="10" fill="#fffbf7" stroke="#4a3728" strokeWidth="3.5" />
        </g>
      )}
    </svg>
  );
}

const MOOD_BACKDROPS: Record<ExperienceMood, { bg: string; img: string }> = {
  cute: {
    bg: "#fff5f7",
    img: "radial-gradient(circle at 15% 15%, rgba(251, 207, 232, 0.62), transparent 46%), radial-gradient(circle at 86% 18%, rgba(254, 243, 199, 0.7), transparent 44%), radial-gradient(circle at 50% 92%, rgba(221, 214, 254, 0.52), transparent 52%)",
  },
  funny: {
    bg: "#fff8f2",
    img: "radial-gradient(circle at 15% 15%, rgba(253, 230, 138, 0.55), transparent 45%), radial-gradient(circle at 86% 18%, rgba(251, 207, 232, 0.55), transparent 44%), radial-gradient(circle at 50% 92%, rgba(196, 181, 253, 0.45), transparent 52%)",
  },
  emotional: {
    bg: "#fff7f3",
    img: "radial-gradient(circle at 18% 14%, rgba(254, 215, 170, 0.52), transparent 46%), radial-gradient(circle at 84% 20%, rgba(251, 207, 232, 0.48), transparent 45%), radial-gradient(circle at 50% 92%, rgba(254, 243, 199, 0.6), transparent 52%)",
  },
  romantic: {
    bg: "#fff3f6",
    img: "radial-gradient(circle at 16% 14%, rgba(253, 164, 175, 0.48), transparent 46%), radial-gradient(circle at 85% 20%, rgba(249, 168, 212, 0.48), transparent 45%), radial-gradient(circle at 50% 92%, rgba(221, 214, 254, 0.52), transparent 52%)",
  },
  mixed: {
    bg: "#fff6f8",
    img: "radial-gradient(circle at 15% 15%, rgba(251, 207, 232, 0.58), transparent 46%), radial-gradient(circle at 86% 18%, rgba(254, 243, 199, 0.65), transparent 44%), radial-gradient(circle at 50% 92%, rgba(221, 214, 254, 0.52), transparent 52%)",
  },
};

export function StageWelcome({
  recipientName,
  experience,
  allowSkip = false,
  isPreview = false,
  onContinue,
  onSkipToCake,
}: StageWelcomeProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const muted = useSyncExternalStore(
    soundEngine.subscribe,
    soundEngine.getMutedSnapshot,
    () => false
  );

  const [noClicks, setNoClicks] = useState(0);
  const [phase, setPhase] = useState<"prompt" | "yesPop" | "catShow">("prompt");
  const [bubbleIndex, setBubbleIndex] = useState(0);

  const { ui, mood, mixedMoodWeights, noClickMessages, catDialogues } = experience;

  const moodMotion = useMemo(
    () => resolveMoodMotion(mood, mixedMoodWeights),
    [mood, mixedMoodWeights]
  );

  useEffect(() => {
    if (phase !== "yesPop") return;
    const t = window.setTimeout(() => {
      setPhase("catShow");
    }, reduceMotion ? 180 : moodMotion.popDurationMs);
    return () => window.clearTimeout(t);
  }, [phase, reduceMotion, moodMotion.popDurationMs]);

  useEffect(() => {
    if (phase !== "catShow") return;

    const msgCount = catDialogues.length;
    const stepMs = reduceMotion ? 1350 : 1700;
    const timers: number[] = [];

    for (let i = 1; i < msgCount; i++) {
      timers.push(
        window.setTimeout(() => {
          setBubbleIndex(i);
          soundEngine.play("blip");
        }, i * stepMs)
      );
    }

    const totalWaitMs = Math.max(3600, msgCount * stepMs + 1100);
    timers.push(
      window.setTimeout(() => {
        onContinue();
      }, totalWaitMs)
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [phase, catDialogues.length, onContinue, reduceMotion]);

  const handleToggleMute = () => {
    soundEngine.unlock();
    soundEngine.toggleMute();
  };

  const handleNoClick = () => {
    if (phase !== "prompt") return;
    soundEngine.unlock();
    soundEngine.play("bonk");
    setNoClicks((c) => c + 1);
  };

  const handleYesClick = () => {
    if (phase !== "prompt") return;
    soundEngine.unlock();
    soundEngine.play("celebrate");
    setBubbleIndex(0);
    setPhase("yesPop");
  };

  const clampedNo = Math.min(MAX_NO_STEP, noClicks);
  const activeNoMessage =
    noClicks === 0
      ? experience.openingQuestion
      : noClickMessages[Math.min(noClickMessages.length - 1, noClicks - 1)] ??
        experience.openingQuestion;

  const catMood =
    phase !== "prompt"
      ? "happy"
      : clampedNo === 0
        ? "curious"
        : clampedNo >= 4
          ? "mean"
          : "pleading";

  const yesButtonClasses = [
    "px-7 py-3.5 text-base sm:text-lg min-h-[48px]",
    "px-8 py-4 text-lg sm:text-xl min-h-[54px]",
    "px-9 py-4 text-xl sm:text-2xl min-h-[60px]",
    "px-10 py-5 text-2xl sm:text-[26px] min-h-[66px]",
    "px-11 py-5 text-2xl sm:text-3xl min-h-[74px] w-full sm:w-auto sm:min-w-[260px]",
    "w-full sm:w-[82%] py-6 text-2xl sm:text-3xl min-h-[82px]",
  ][clampedNo];

  const noScaleValues = [1, 0.9, 0.82, 0.74, 0.66, 0.58];
  const noOpacityValues = [1, 0.95, 0.9, 0.85, 0.8, 0.75];

  const showCelebrationScene = phase === "catShow";
  const backdrop = MOOD_BACKDROPS[mood] ?? MOOD_BACKDROPS.cute;

  return (
    <div
      data-mood={mood}
      data-mood-motion={moodMotion.effectiveStyle}
      className="relative min-h-[100dvh] w-full overflow-x-hidden overflow-y-auto flex flex-col text-stone-800"
      style={{
        backgroundColor: backdrop.bg,
        backgroundImage: backdrop.img,
      }}
    >
      <SubtleConfetti active={showCelebrationScene} mood={mood} />

      <FloatingPetalsAndHearts
        items={
          showCelebrationScene
            ? getCelebrationPetals(mood)
            : getAmbientFloats(mood)
        }
        reduceMotion={reduceMotion}
      />

      {!showCelebrationScene
        ? OPENING_CORNER_FLOWERS.map((fl) => (
            <BloomingFlower key={fl.id} flower={fl} reduceMotion={reduceMotion} />
          ))
        : BLOOM_FLOWERS.map((fl) => (
            <BloomingFlower key={fl.id} flower={fl} reduceMotion={reduceMotion} />
          ))}

      <header className="relative z-20 mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-4 py-4">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/80 bg-white/80 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-rose-500 shadow-xs backdrop-blur-sm">
          <span>{mood === "romantic" ? "💗" : mood === "funny" ? "😹" : "🌸"}</span>
          <span className="truncate max-w-[180px] sm:max-w-none">
            {isPreview
              ? `PREVIEW · ${ui.badgeFor} ${recipientName.toUpperCase()}`
              : `${ui.badgeFor} ${recipientName.toUpperCase()}`}
          </span>
        </span>

        <div className="flex items-center gap-2 shrink-0">
          {allowSkip && onSkipToCake && (
            <button
              type="button"
              onClick={onSkipToCake}
              className="rounded-full border border-rose-200 bg-white/85 px-3 py-1.5 font-mono text-[11px] text-stone-600 hover:bg-white transition-colors cursor-pointer"
            >
              {ui.skipToCake}
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? ui.soundOff : ui.soundOn}
            className="flex h-9 items-center gap-1.5 rounded-full border border-rose-200 bg-white/85 px-3.5 text-xs font-medium text-stone-700 shadow-xs hover:bg-white transition-colors cursor-pointer"
          >
            <span>{muted ? ui.soundOff : ui.soundOn}</span>
          </button>
        </div>
      </header>

      <main className="relative z-20 mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4 pb-10 pt-2">
        <AnimatePresence mode="wait">
          {phase !== "catShow" ? (
            <motion.section
              key="invitation-card"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -12 }}
              transition={{ duration: reduceMotion ? 0.2 : 0.35 }}
              className="relative w-full rounded-[2rem] border-2 border-rose-200/80 bg-white/92 p-6 sm:p-10 text-center shadow-xl shadow-rose-200/45 backdrop-blur-md"
            >
              <motion.div
                key={catMood}
                initial={reduceMotion ? { opacity: 0.9 } : { scale: 0.94, y: 4 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="flex justify-center"
              >
                <MemeCat mood={catMood} />
              </motion.div>

              <h1 className="mt-2 font-serif text-2xl sm:text-4xl font-bold tracking-tight text-stone-900 leading-snug break-words">
                {experience.openingHeadline}
              </h1>

              {experience.ageLine && experience.agePlacement.openingInvitation && (
                <p
                  data-testid="age-opening"
                  className="mt-2.5 inline-block rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1 text-xs sm:text-sm font-semibold text-rose-600"
                >
                  {experience.ageLine}
                </p>
              )}

              <motion.p
                key={noClicks}
                aria-live="polite"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className={`mt-4 min-h-[3rem] flex items-center justify-center text-base sm:text-lg font-medium px-2 break-words ${
                  noClicks > 0 ? "text-rose-600 font-semibold" : "text-stone-600"
                }`}
              >
                {activeNoMessage}
              </motion.p>

              {phase === "yesPop" && (
                <motion.p
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-2 text-sm font-semibold text-rose-500"
                >
                  {experience.yesReactionMessage}
                </motion.p>
              )}

              <div className="relative mt-6 flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
                <div className="relative inline-flex items-center justify-center">
                  {/* Soft luminous aura for Emotional / Romantic */}
                  {phase === "yesPop" && moodMotion.showSoftGlowAura && !reduceMotion && (
                    <motion.span
                      aria-hidden="true"
                      initial={{ opacity: 0, scale: 0.7 }}
                      animate={{ opacity: [0.65, 0.9, 0], scale: [0.9, 1.8, 2.3] }}
                      transition={{ duration: 0.6 }}
                      className="pointer-events-none absolute inset-0 rounded-full bg-rose-300/60 blur-xl"
                    />
                  )}

                  {/* Balloon pop burst badge for Funny / Cute / Romantic */}
                  {phase === "yesPop" &&
                    moodMotion.showPopBurst &&
                    moodMotion.popBurstLabel &&
                    !reduceMotion && (
                      <motion.span
                        aria-hidden="true"
                        initial={{ opacity: 0, scale: 0.4, y: 0 }}
                        animate={{ opacity: [0, 1, 0], scale: [0.6, 1.35, 1.6], y: -22 }}
                        transition={{ duration: 0.55 }}
                        className="pointer-events-none absolute -top-5 z-20 font-display text-sm sm:text-base font-extrabold text-rose-500"
                      >
                        {moodMotion.popBurstLabel}
                      </motion.span>
                    )}

                  <motion.button
                    type="button"
                    layout={!reduceMotion}
                    onClick={handleYesClick}
                    animate={
                      phase === "yesPop" && !reduceMotion
                        ? moodMotion.yesPopAnimate
                        : noClicks > 0 && !reduceMotion
                          ? { scale: moodMotion.noGrowScales[clampedNo] }
                          : { scale: 1 }
                    }
                    whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                    transition={
                      phase === "yesPop"
                        ? { duration: moodMotion.popDurationMs / 1000, ease: "easeOut" }
                        : { type: "spring", stiffness: 260, damping: 18 }
                    }
                    className={`relative z-10 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r ${moodMotion.buttonGradient} ${moodMotion.buttonGlow} font-display font-bold text-white hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 transition-all duration-200 cursor-pointer ${yesButtonClasses}`}
                  >
                    <span>{experience.yesButtonLabel}</span>
                  </motion.button>
                </div>

                <motion.button
                  type="button"
                  onClick={handleNoClick}
                  animate={{
                    scale: noScaleValues[clampedNo],
                    opacity: noOpacityValues[clampedNo],
                  }}
                  transition={{ duration: reduceMotion ? 0.1 : 0.25 }}
                  className="inline-flex min-h-[44px] min-w-[78px] items-center justify-center rounded-full border-2 border-purple-200/90 bg-purple-50/70 px-5 py-2.5 font-display text-sm sm:text-base font-semibold text-stone-600 hover:bg-purple-100/70 active:scale-95 transition-colors cursor-pointer"
                >
                  {experience.noButtonLabel}
                </motion.button>
              </div>
            </motion.section>
          ) : (
            <motion.section
              key="cat-surprise-card"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.2 : 0.45 }}
              className="relative w-full rounded-[2rem] border-2 border-rose-200/90 bg-white/94 p-6 sm:p-10 text-center shadow-2xl shadow-rose-200/50 backdrop-blur-md"
            >
              <div className="min-h-[96px] flex items-center justify-center mb-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={bubbleIndex}
                    role="status"
                    aria-live="polite"
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.85, y: 10, rotate: -1 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.95 }}
                    transition={
                      reduceMotion
                        ? { duration: 0.2 }
                        : { type: "spring", stiffness: 240, damping: 16 }
                    }
                    className="relative mx-auto max-w-md rounded-3xl border-2 border-rose-300/90 bg-gradient-to-br from-rose-50 via-white to-purple-50 px-6 py-4 shadow-md"
                  >
                    <p className="font-serif text-lg sm:text-xl font-bold text-stone-900 leading-snug break-words">
                      {catDialogues[bubbleIndex] ?? catDialogues[0]}
                    </p>
                    <div
                      aria-hidden="true"
                      className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 h-4 w-4 rotate-45 border-r-2 border-b-2 border-rose-300/90 bg-rose-50"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              <motion.div
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : moodMotion.effectiveStyle === "funny"
                      ? { opacity: 0, y: 30, scale: 0.72, rotate: -8 }
                      : { opacity: 0, y: 24, scale: 0.85 }
                }
                animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                transition={
                  reduceMotion
                    ? { duration: 0.2 }
                    : moodMotion.effectiveStyle === "emotional"
                      ? { delay: 0.08, duration: 0.55, ease: "easeOut" }
                      : { delay: 0.08, type: "spring", stiffness: 200, damping: 15 }
                }
                className="flex justify-center"
              >
                <MemeCat mood="happy" />
              </motion.div>

              {experience.moodHighlight && (
                <p className="mt-2 mx-auto max-w-md text-sm font-medium text-stone-600 leading-relaxed break-words">
                  {experience.moodHighlight}
                </p>
              )}

              <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-rose-500">
                {experience.transitionMessage}
              </p>

              <div className="mx-auto mt-3 h-1.5 w-48 overflow-hidden rounded-full bg-rose-100">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: Math.max(
                      3.2,
                      catDialogues.length * (reduceMotion ? 1.35 : 1.7) + 0.9
                    ),
                    ease: "linear",
                  }}
                  style={{ transformOrigin: "left center" }}
                  className="h-full w-full rounded-full bg-gradient-to-r from-rose-400 via-pink-500 to-purple-400"
                />
              </div>

              <button
                type="button"
                onClick={onContinue}
                className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full border border-rose-200 bg-rose-50 px-6 py-2 text-xs sm:text-sm font-semibold text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
              >
                {ui.openCakeNow}
              </button>
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
