"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicProfile } from "@/lib/schema/profile";
import type { GameResult } from "@/engine/types";
import { soundEngine } from "@/lib/audio/soundEngine";

interface BrainCellCollectorProps {
  profile: PublicProfile;
  callbacks: Record<string, string>;
  onComplete: (result: GameResult) => void;
}

interface FallingItem {
  x: number;
  y: number;
  speed: number;
  radius: number;
  kind: "brain" | "distraction";
  label: string;
}

export function BrainCellCollector({
  profile,
  callbacks,
  onComplete,
}: BrainCellCollectorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [timeLeft, setTimeLeft] = useState(25);
  const [score, setScore] = useState(0);
  const [caughtHit, setCaughtHit] = useState<string | null>(null);
  const [assistMode, setAssistMode] = useState(false);

  const scoreRef = useRef(0);
  const hitsRef = useRef(0);
  const assistRef = useRef(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    assistRef.current = assistMode;
  }, [assistMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const distractionPool = [
      ...(profile.favorites.food.slice(0, 2) || []),
      ...(profile.favorites.hobbies.slice(0, 2) || []),
      "3am Reels",
      "Snooze Button",
      "Overthinking",
    ].filter((s) => s.trim().length > 0 && s.length <= 22);

    const width = 360;
    const height = 400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    let playerX = width / 2;
    let targetX = width / 2;
    let items: FallingItem[] = [];
    let spawnTimer = 0;
    let remaining = 25;
    let lastTime = performance.now();
    let rafId = 0;
    const keys = { left: false, right: false };

    const finishGame = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const finalScore = scoreRef.current;
      const outcome: GameResult["outcome"] =
        finalScore >= 12 ? "great" : finalScore >= 6 ? "okay" : "chaotic";

      const alias = profile.nickname?.trim() || profile.name;
      const snoozeNote =
        callbacks.sleep_habit === "defeated-the-alarm-clock"
          ? " (alarm clocks are still terrified of you)"
          : "";

      const summaryLine =
        outcome === "great"
          ? `${alias} secured ${finalScore} brain cells under pressure. Surprisingly functional!${snoozeNote}`
          : outcome === "okay"
            ? `${alias} caught ${finalScore} brain cells and only lost a few to distractions.${snoozeNote}`
            : `${alias} ended with ${finalScore} brain cells. Diagnostic status: vibes only.${snoozeNote}`;

      onComplete({
        gameId: "brain-cells",
        score: finalScore,
        outcome,
        summaryLine,
      });
    };

    const updatePointer = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      const rel = ((clientX - rect.left) / rect.width) * width;
      targetX = Math.max(36, Math.min(width - 36, rel));
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX);
    };
    const onPointerDown = (e: PointerEvent) => {
      updatePointer(e.clientX);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") keys.left = true;
      if (e.key === "ArrowRight" || e.key === "d") keys.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") keys.left = false;
      if (e.key === "ArrowRight" || e.key === "d") keys.right = false;
    };

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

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

      // Keyboard movement
      if (keys.left) targetX = Math.max(36, targetX - 300 * dt);
      if (keys.right) targetX = Math.min(width - 36, targetX + 300 * dt);

      playerX += (targetX - playerX) * Math.min(1, dt * 18);

      // Spawn falling items
      spawnTimer += dt;
      const spawnEvery = assistRef.current ? 0.62 : 0.48;
      if (spawnTimer >= spawnEvery) {
        spawnTimer = 0;
        const isBrain = Math.random() < 0.64;
        const label = isBrain
          ? "IQ"
          : distractionPool[Math.floor(Math.random() * distractionPool.length)];
        const baseSpeed = assistRef.current ? 115 : 155;
        items.push({
          x: 28 + Math.random() * (width - 56),
          y: -20,
          speed: baseSpeed + Math.random() * 65,
          radius: isBrain ? 16 : 18,
          kind: isBrain ? "brain" : "distraction",
          label,
        });
      }

      // Clear background
      ctx.fillStyle = "#0b0e17";
      ctx.fillRect(0, 0, width, height);

      // Subtle grid lines
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
      ctx.lineWidth = 1;
      for (let gx = 40; gx < width; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }

      const catcherW = assistRef.current ? 92 : 72;
      const catcherH = 16;
      const catcherY = height - 34;

      // Update and draw items
      const nextItems: FallingItem[] = [];
      for (const item of items) {
        item.y += item.speed * dt;

        const hitCatcher =
          item.y + item.radius >= catcherY &&
          item.y - item.radius <= catcherY + catcherH &&
          Math.abs(item.x - playerX) <= catcherW / 2 + item.radius * 0.6;

        if (hitCatcher) {
          if (item.kind === "brain") {
            scoreRef.current += 1;
            setScore(scoreRef.current);
            soundEngine.play("collect");
          } else {
            scoreRef.current = Math.max(0, scoreRef.current - 1);
            hitsRef.current += 1;
            setScore(scoreRef.current);
            setCaughtHit(item.label);
            soundEngine.play("bonk");
          }
          continue;
        }

        if (item.y > height + 30) continue;
        nextItems.push(item);

        // Draw item
        ctx.save();
        if (item.kind === "brain") {
          ctx.beginPath();
          ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = "#f59e0b";
          ctx.stroke();

          ctx.fillStyle = "#fef3c7";
          ctx.font = "bold 11px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("+1", item.x, item.y);
        } else {
          ctx.fillStyle = "rgba(244, 63, 94, 0.2)";
          ctx.strokeStyle = "#f43f5e";
          ctx.lineWidth = 1.5;
          const boxW = Math.max(66, item.label.length * 6.5 + 16);
          const boxH = 26;
          ctx.beginPath();
          ctx.roundRect(item.x - boxW / 2, item.y - boxH / 2, boxW, boxH, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#fecdd3";
          ctx.font = "600 10px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(item.label, item.x, item.y);
        }
        ctx.restore();
      }
      items = nextItems;

      // Draw catcher tray
      ctx.save();
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.roundRect(playerX - catcherW / 2, catcherY, catcherW, catcherH, 8);
      ctx.fill();
      ctx.fillStyle = "#090b10";
      ctx.font = "bold 9px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("BRAIN NET", playerX, catcherY + catcherH / 2 + 0.5);
      ctx.restore();

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [profile, callbacks, onComplete]);

  return (
    <div className="flex flex-col items-center">
      <div className="mb-3 flex w-full max-w-[360px] items-center justify-between font-mono text-xs">
        <span className="rounded-md bg-amber-400/15 px-2.5 py-1 text-amber-300">
          CELLS: <strong>{score}</strong>
        </span>
        <span className="text-zinc-400">
          {caughtHit ? `Distracted by ${caughtHit}` : "Drag or use ← → keys"}
        </span>
        <span className="rounded-md bg-white/10 px-2.5 py-1 text-white">
          {timeLeft}s
        </span>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full max-w-[360px] aspect-[360/400] rounded-xl border border-white/15 bg-[#0b0e17] touch-none cursor-ew-resize shadow-inner"
      />

      <div className="mt-3 flex w-full max-w-[360px] items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => setAssistMode((a) => !a)}
          className="font-mono text-zinc-400 hover:text-amber-300 transition-colors cursor-pointer"
        >
          {assistMode ? "Assist Mode: ON (wider net)" : "Assist Mode: OFF"}
        </button>
        <span className="font-mono text-[11px] text-zinc-500">
          Catch gold · Dodge red
        </span>
      </div>
    </div>
  );
}
