"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { MiniGameId, PublicProfile } from "@/lib/schema/profile";
import type { GameResult } from "@/engine/types";
import { BrainCellCollector } from "@/components/games/BrainCellCollector";
import { DodgeResponsibilities } from "@/components/games/DodgeResponsibilities";
import { soundEngine } from "@/lib/audio/soundEngine";

interface StageMiniGameProps {
  profile: PublicProfile;
  gameId: MiniGameId;
  gameNumber: number;
  totalGames: number;
  callbacks: Record<string, string>;
  onComplete: (result: GameResult) => void;
}

const GAME_META: Record<
  MiniGameId,
  { title: string; instruction: string; badge: string }
> = {
  "brain-cells": {
    title: "Collect Missing Brain Cells",
    instruction: "Catch the glowing gold brain cells. Avoid distractions.",
    badge: "COGNITIVE FIELD TEST · 25s",
  },
  "dodge-responsibilities": {
    title: "Dodge Responsibilities",
    instruction: "Tap lanes or press ← → to survive adulting for 25 seconds.",
    badge: "EVASION DIAGNOSTIC · 25s",
  },
};

export function StageMiniGame({
  profile,
  gameId,
  gameNumber,
  totalGames,
  callbacks,
  onComplete,
}: StageMiniGameProps) {
  const [phase, setPhase] = useState<"ready" | "playing" | "result">("ready");
  const [result, setResult] = useState<GameResult | null>(null);

  const meta = GAME_META[gameId];

  const handleGameEnd = (res: GameResult) => {
    soundEngine.play("stamp");
    setResult(res);
    setPhase("result");
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-white/10 bg-[#111520]/95 p-6 sm:p-8 shadow-2xl"
    >
      <div className="mb-4 flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-amber-400">
          {meta.badge}
        </span>
        {totalGames > 1 && (
          <span className="font-mono text-xs text-zinc-400">
            Test {gameNumber}/{totalGames}
          </span>
        )}
      </div>

      {phase === "ready" && (
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {meta.title}
            </h2>
            <p className="mt-2 text-zinc-300 text-base">{meta.instruction}</p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 font-mono text-xs text-zinc-400 space-y-1.5">
            <p>• Works on mobile touch and desktop mouse/keyboard</p>
            <p>• Duration: 25 seconds</p>
            <p>• Warning: Failure only makes the report funnier</p>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.play("blip");
              setPhase("playing");
            }}
            className="w-full min-h-[52px] rounded-xl bg-amber-400 px-6 py-3.5 font-display text-base font-bold text-zinc-950 hover:bg-amber-300 active:scale-[0.98] transition-all cursor-pointer"
          >
            Start 25s Test
          </button>
        </div>
      )}

      {phase === "playing" && (
        <div>
          {gameId === "brain-cells" ? (
            <BrainCellCollector
              profile={profile}
              callbacks={callbacks}
              onComplete={handleGameEnd}
            />
          ) : (
            <DodgeResponsibilities
              profile={profile}
              onComplete={handleGameEnd}
            />
          )}
        </div>
      )}

      {phase === "result" && result && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-6"
        >
          <div>
            <span className="inline-block rounded border border-amber-400/50 bg-amber-400/10 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-widest text-amber-300">
              DIAGNOSTIC COMPLETE · {result.outcome.toUpperCase()}
            </span>
            <h2 className="mt-3 font-display text-2xl font-bold text-white">
              Test Score: {result.score}
            </h2>
            <p className="mt-2 text-zinc-200 text-base sm:text-lg leading-relaxed">
              {result.summaryLine}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.play("siren");
              onComplete(result);
            }}
            className="w-full min-h-[52px] rounded-xl bg-white px-6 py-3.5 font-display text-base font-bold text-zinc-950 hover:bg-zinc-200 active:scale-[0.98] transition-all cursor-pointer"
          >
            Finalize Investigation Report
          </button>
        </motion.div>
      )}
    </motion.section>
  );
}
