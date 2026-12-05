"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { PublicProfile } from "@/lib/schema/profile";
import { buildPersonalizedIntroLines } from "@/engine/questions/selector";
import { soundEngine } from "@/lib/audio/soundEngine";

interface StageIntroProps {
  profile: PublicProfile;
  onStart: () => void;
}

export function StageIntro({ profile, onStart }: StageIntroProps) {
  const lines = buildPersonalizedIntroLines(profile);
  const [visibleCount, setVisibleCount] = useState(1);

  useEffect(() => {
    if (visibleCount >= lines.length) return;
    const timer = window.setTimeout(() => {
      setVisibleCount((c) => Math.min(lines.length, c + 1));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [visibleCount, lines.length]);

  const handleInvestigate = () => {
    soundEngine.unlock();
    soundEngine.play("stamp");
    onStart();
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="relative rounded-2xl border border-white/10 bg-[#111520]/90 p-6 sm:p-10 shadow-2xl"
    >
      {/* Subtle corner brackets */}
      <div className="pointer-events-none absolute top-3 left-3 h-4 w-4 border-t-2 border-l-2 border-amber-400/60" />
      <div className="pointer-events-none absolute top-3 right-3 h-4 w-4 border-t-2 border-r-2 border-amber-400/60" />
      <div className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-amber-400/60" />
      <div className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-amber-400/60" />

      <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-400">
            CASE FILE // {profile.slug.toUpperCase()}
          </p>
          <p className="font-mono text-xs text-zinc-400 mt-1">
            CLEARANCE: EYES ONLY
          </p>
        </div>
        <motion.div
          initial={{ scale: 1.4, opacity: 0, rotate: -14 }}
          animate={{ scale: 1, opacity: 1, rotate: -6 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 260, damping: 18 }}
          className="rounded border-2 border-rose-500/80 px-2.5 py-1 font-mono text-[11px] font-bold tracking-widest text-rose-400"
        >
          FLAGGED
        </motion.div>
      </div>

      <div className="space-y-4 min-h-[170px]">
        {lines.slice(0, visibleCount).map((line, index) => {
          const isHeadline = index === 0;
          return (
            <motion.p
              key={line}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className={
                isHeadline
                  ? "font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
                  : index === lines.length - 1
                    ? "font-mono text-sm text-amber-300 pt-2"
                    : "text-base sm:text-lg text-zinc-300 leading-relaxed"
              }
            >
              {index > 0 && (
                <span className="mr-2 font-mono text-amber-400/80">&gt;</span>
              )}
              {line}
            </motion.p>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: visibleCount >= 2 ? 1 : 0.25 }}
        transition={{ duration: 0.35 }}
        className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4"
      >
        <button
          type="button"
          onClick={handleInvestigate}
          className="group relative inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-3 rounded-xl bg-amber-400 px-8 py-3.5 font-display text-base font-bold tracking-wide text-zinc-950 shadow-lg shadow-amber-500/20 hover:bg-amber-300 active:scale-[0.98] transition-all cursor-pointer"
        >
          <span>INVESTIGATE</span>
          <svg
            className="h-4 w-4 transition-transform group-hover:translate-x-1"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <path d="M5 12h14" />
            <path d="M13 5l7 7-7 7" />
          </svg>
        </button>

        <span className="font-mono text-xs text-zinc-500 text-center sm:text-left">
          Est. duration: ~2–3 minutes · Sound optional
        </span>
      </motion.div>
    </motion.section>
  );
}
