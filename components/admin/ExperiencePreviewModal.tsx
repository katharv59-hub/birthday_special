"use client";

import { useState } from "react";
import type { PublicProfile } from "@/lib/schema/profile";
import { ExperiencePlayer } from "@/components/ExperiencePlayer";

interface ExperiencePreviewModalProps {
  open: boolean;
  profile: PublicProfile;
  onClose: () => void;
}

export function ExperiencePreviewModal({
  open,
  profile,
  onClose,
}: ExperiencePreviewModalProps) {
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [runKey, setRunKey] = useState(0);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Interactive preview for ${profile.name}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0d111a] px-4 py-3 text-zinc-100">
        <div className="flex items-center gap-3">
          <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-0.5 font-mono text-[11px] text-amber-300">
            LIVE PREVIEW (UNSAVED DRAFT)
          </span>
          <span className="text-sm font-medium text-zinc-200">
            {profile.name} · {profile.mood.toUpperCase()} · {profile.language.toUpperCase()}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-white/15 bg-white/5 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewport("desktop")}
              className={`rounded-md px-3 py-1 cursor-pointer ${
                viewport === "desktop"
                  ? "bg-amber-400 font-semibold text-zinc-950"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport("mobile")}
              className={`rounded-md px-3 py-1 cursor-pointer ${
                viewport === "mobile"
                  ? "bg-amber-400 font-semibold text-zinc-950"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              Mobile (390px)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setRunKey((k) => k + 1)}
            className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/10 cursor-pointer"
          >
            Restart Flow
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-bold text-zinc-950 hover:bg-zinc-200 cursor-pointer"
          >
            Close Preview
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-3 sm:p-6 flex justify-center">
        <div
          className={`w-full overflow-y-auto rounded-2xl border border-white/15 shadow-2xl transition-all duration-200 ${
            viewport === "mobile" ? "max-w-[390px]" : "max-w-4xl"
          }`}
        >
          <ExperiencePlayer key={runKey} profile={profile} isPreview />
        </div>
      </div>
    </div>
  );
}
