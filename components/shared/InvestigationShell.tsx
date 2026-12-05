"use client";

import { useSyncExternalStore } from "react";
import { soundEngine } from "@/lib/audio/soundEngine";

interface InvestigationShellProps {
  suspicion: number;
  stageLabel: string;
  showMeter?: boolean;
  allowSkip?: boolean;
  onSkip?: () => void;
  theme?: "noir" | "arcade" | "neon";
  children: React.ReactNode;
}

export function InvestigationShell({
  suspicion,
  stageLabel,
  showMeter = false,
  allowSkip = false,
  onSkip,
  theme = "noir",
  children,
}: InvestigationShellProps) {
  const muted = useSyncExternalStore(
    soundEngine.subscribe,
    soundEngine.getMutedSnapshot,
    () => false
  );

  const accentBar =
    theme === "neon"
      ? "from-fuchsia-500 via-cyan-400 to-amber-400"
      : theme === "arcade"
        ? "from-emerald-400 via-amber-400 to-rose-500"
        : "from-amber-400 via-orange-500 to-rose-500";

  const handleToggleMute = () => {
    soundEngine.unlock();
    soundEngine.toggleMute();
  };

  return (
    <div className="bg-dossier-grid relative min-h-[100dvh] w-full flex flex-col text-zinc-100 overflow-x-hidden">
      {/* Top classification bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090b10]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3 gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400 animate-pulse" />
            <span className="font-mono text-[11px] tracking-[0.18em] uppercase text-amber-300/90 truncate">
              {stageLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {allowSkip && onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="rounded-full border border-white/15 px-3 py-1 font-mono text-[11px] text-zinc-300 hover:border-amber-400/50 hover:text-amber-200 transition-colors cursor-pointer"
              >
                Skip to Cake
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? "Unmute sound" : "Mute sound"}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-zinc-200 hover:border-amber-400/60 hover:text-amber-200 transition-colors cursor-pointer"
            >
              {muted ? (
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {showMeter && (
          <div className="mx-auto max-w-2xl px-4 pb-3">
            <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400 mb-1.5">
              <span>SUSPICION METER</span>
              <span className="text-amber-300 font-semibold">{suspicion}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${accentBar} transition-all duration-500 ease-out`}
                style={{ width: `${Math.min(100, Math.max(5, suspicion))}%` }}
              />
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
