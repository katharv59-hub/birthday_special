"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicProfile } from "@/lib/schema/profile";
import type { GameResult } from "@/engine/types";
import { soundEngine } from "@/lib/audio/soundEngine";

interface DodgeResponsibilitiesProps {
  profile: PublicProfile;
  onComplete: (result: GameResult) => void;
}

interface LaneObstacle {
  lane: number;
  y: number;
  label: string;
}

export function DodgeResponsibilities({
  profile,
  onComplete,
}: DodgeResponsibilitiesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [timeLeft, setTimeLeft] = useState(25);
  const [dodged, setDodged] = useState(0);
  const [hits, setHits] = useState(0);

  const laneRef = useRef(1);
  const dodgedRef = useRef(0);
  const hitsRef = useRef(0);
  const finishedRef = useRef(false);

  const moveLane = (delta: -1 | 1) => {
    laneRef.current = Math.max(0, Math.min(2, laneRef.current + delta));
    soundEngine.play("tap");
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const obstaclesPool = [
      "Unread Emails",
      "Taxes",
      "8 AM Meetings",
      "Laundry Pile",
      ...(profile.habits.slice(0, 2).map((h) => h.slice(0, 18)) || []),
    ];

    const width = 360;
    const height = 400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    let obstacles: LaneObstacle[] = [];
    let spawnTimer = 0;
    let remaining = 25;
    let lastTime = performance.now();
    let rafId = 0;

    const finishGame = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const totalDodged = dodgedRef.current;
      const totalHits = hitsRef.current;
      const outcome: GameResult["outcome"] =
        totalHits <= 2 ? "great" : totalHits <= 5 ? "okay" : "chaotic";

      const alias = profile.nickname?.trim() || profile.name;
      const summaryLine =
        outcome === "great"
          ? `${alias} dodged ${totalDodged} responsibilities like an Olympic champion.`
          : outcome === "okay"
            ? `${alias} dodged ${totalDodged} responsibilities and only got cornered by ${totalHits}.`
            : `${alias} collided with ${totalHits} adult responsibilities. Understandable, honestly.`;

      onComplete({
        gameId: "dodge-responsibilities",
        score: Math.max(0, totalDodged - totalHits),
        outcome,
        summaryLine,
      });
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width) * width;
      const tappedLane = relX < width / 3 ? 0 : relX < (width * 2) / 3 ? 1 : 2;
      laneRef.current = tappedLane;
      soundEngine.play("tap");
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") moveLane(-1);
      if (e.key === "ArrowRight" || e.key === "d") moveLane(1);
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);

    const laneCenter = (lane: number) => (lane + 0.5) * (width / 3);

    const step = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      if (document.hidden) {
        rafId = requestAnimationFrame(step);
        return;
      }

      const dt = Math.min(rawDt, 0.05);
      remaining = Math.max(0, remaining - dt);
      setTimeLeft(Math.ceil(remaining));
      if (remaining <= 0) {
        finishGame();
        return;
      }

      spawnTimer += dt;
      if (spawnTimer >= 0.65) {
        spawnTimer = 0;
        obstacles.push({
          lane: Math.floor(Math.random() * 3),
          y: -24,
          label:
            obstaclesPool[Math.floor(Math.random() * obstaclesPool.length)],
        });
      }

      ctx.fillStyle = "#0b0e17";
      ctx.fillRect(0, 0, width, height);

      // Draw 3 lanes
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.setLineDash([8, 8]);
      for (const x of [width / 3, (width * 2) / 3]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      const playerY = height - 46;
      const nextObstacles: LaneObstacle[] = [];

      for (const ob of obstacles) {
        ob.y += 185 * dt;
        const obX = laneCenter(ob.lane);

        const collided =
          ob.lane === laneRef.current && Math.abs(ob.y - playerY) < 26;

        if (collided) {
          hitsRef.current += 1;
          setHits(hitsRef.current);
          soundEngine.play("bonk");
          continue;
        }

        if (ob.y > height + 24) {
          dodgedRef.current += 1;
          setDodged(dodgedRef.current);
          continue;
        }

        nextObstacles.push(ob);

        ctx.fillStyle = "rgba(244, 63, 94, 0.22)";
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(obX - 50, ob.y - 14, 100, 28, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffe4e6";
        ctx.font = "600 10px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(ob.label, obX, ob.y);
      }
      obstacles = nextObstacles;

      // Draw player marker
      const px = laneCenter(laneRef.current);
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(px, playerY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#090b10";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("YOU", px, playerY + 0.5);

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [profile, onComplete]);

  return (
    <div className="flex flex-col items-center">
      <div className="mb-3 flex w-full max-w-[360px] items-center justify-between font-mono text-xs">
        <span className="rounded-md bg-emerald-400/15 px-2.5 py-1 text-emerald-300">
          DODGED: <strong>{dodged}</strong>
        </span>
        <span className="text-rose-300">HITS: {hits}</span>
        <span className="rounded-md bg-white/10 px-2.5 py-1 text-white">
          {timeLeft}s
        </span>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full max-w-[360px] aspect-[360/400] rounded-xl border border-white/15 bg-[#0b0e17] touch-none cursor-pointer"
      />

      <div className="mt-3 flex w-full max-w-[360px] gap-3">
        <button
          type="button"
          onClick={() => moveLane(-1)}
          className="flex-1 min-h-[44px] rounded-xl border border-white/15 bg-white/5 font-mono text-sm text-white active:bg-white/15 cursor-pointer"
        >
          ← Left Lane
        </button>
        <button
          type="button"
          onClick={() => moveLane(1)}
          className="flex-1 min-h-[44px] rounded-xl border border-white/15 bg-white/5 font-mono text-sm text-white active:bg-white/15 cursor-pointer"
        >
          Right Lane →
        </button>
      </div>
    </div>
  );
}
