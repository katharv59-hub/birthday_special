"use client";

import { useMemo, useState } from "react";
import {
  CAT_STICKER_LIST,
  CAT_STYLE_OPTIONS,
  getCatStickerMeta,
  resolveContextualCatSticker,
} from "@/lib/cats/memeCats";
import { MemeCatSticker } from "@/components/cats/MemeCatSticker";
import type {
  CatConfig,
  CatStickerExpression,
  ExperienceMood,
  MixedMoodWeights,
} from "@/lib/schema/profile";

interface CatStickerControlsProps {
  value: CatConfig;
  mood: ExperienceMood;
  mixedMoodWeights: MixedMoodWeights;
  catDialogues: string[];
  recipientName: string;
  onChange: (next: CatConfig) => void;
}

const DEFAULT_SAMPLE_LINES = [
  "Hehe! I knew you'd click YES! 🎉",
  "Wait until you see the cake! 🎂",
];

export function CatStickerControls({
  value,
  mood,
  mixedMoodWeights,
  catDialogues,
  recipientName,
  onChange,
}: CatStickerControlsProps) {
  const [previewStage, setPreviewStage] = useState<
    "opening" | "noEscalation" | "catShow" | "celebration"
  >("catShow");
  const [previewDialogueIdx, setPreviewDialogueIdx] = useState(0);
  const [manualPreviewExpr, setManualPreviewExpr] =
    useState<CatStickerExpression | null>(null);

  const activeLines = useMemo(() => {
    const clean = catDialogues.map((s) => s.trim()).filter(Boolean);
    return clean.length > 0 ? clean : DEFAULT_SAMPLE_LINES;
  }, [catDialogues]);

  const safeIdx = previewDialogueIdx % activeLines.length;
  const activeDialogue =
    previewStage === "opening"
      ? `Hey ${recipientName || "there"}, ready for your birthday surprise?`
      : previewStage === "noEscalation"
        ? "Excuse me?! Clicking NO is not allowed today!"
        : previewStage === "celebration"
          ? "Make a wish and blow out the candles! 🎂"
          : activeLines[safeIdx];

  const computedExpression = useMemo(
    () =>
      resolveContextualCatSticker({
        catConfig: value,
        mood,
        mixedMoodWeights,
        stage: previewStage === "noEscalation" ? "opening" : previewStage,
        noClicks: previewStage === "noEscalation" ? 2 : 0,
        bubbleIndex: safeIdx,
        dialogueText: activeDialogue,
        candlesExtinguished: previewStage === "celebration",
      }),
    [
      activeDialogue,
      mixedMoodWeights,
      mood,
      previewStage,
      safeIdx,
      value,
    ]
  );

  const previewExpression = manualPreviewExpr ?? computedExpression;
  const previewMeta = getCatStickerMeta(previewExpression);

  const setStageOverride = (
    stageKey: "opening" | "noEscalation" | "surprise" | "celebration",
    expr: CatStickerExpression
  ) => {
    onChange({
      ...value,
      reactionStyle: "custom",
      stageOverrides: {
        ...value.stageOverrides,
        [stageKey]: expr,
      },
    });
  };

  return (
    <div className="space-y-4 rounded-xl border border-white/10 bg-black/25 p-4">
      {/* Enable / Disable Meme Cats Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">
            WHATSAPP MEME REACTION CATS
          </p>
          <p className="text-xs text-zinc-400">
            Expressive transparent sticker reactions that adapt to dialogue &amp; clicks.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-zinc-100 cursor-pointer">
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
            className="accent-amber-400 h-4 w-4"
          />
          <span>{value.enabled ? "Meme Cats Enabled" : "Meme Cats Disabled"}</span>
        </label>
      </div>

      {!value.enabled ? (
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs text-zinc-400">
          Meme cat stickers are turned off for this profile. Speech bubbles and buttons will render cleanly without cat stickers.
        </div>
      ) : (
        <>
          {/* Reaction Style Selector */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-300">
              Cat Reaction Style
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {CAT_STYLE_OPTIONS.map((opt) => {
                const active = value.reactionStyle === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setManualPreviewExpr(null);
                      onChange({ ...value, reactionStyle: opt.value });
                    }}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                      active
                        ? "border-amber-400 bg-amber-400/15 text-white"
                        : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25"
                    }`}
                  >
                    <MemeCatSticker
                      expression={opt.previewExpression}
                      size="xs"
                      animatePop={false}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">
                        {opt.label}
                      </p>
                      <p className="line-clamp-2 text-[10px] text-zinc-400 leading-tight">
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Per-Stage Sticker Overrides */}
          {value.reactionStyle === "custom" ? (
            <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.04] p-3.5 space-y-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-300">
                CUSTOM STICKER PER STAGE
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    { key: "opening", label: "Opening Prompt", fallback: "pleading" },
                    { key: "noEscalation", label: "When Clicking NO", fallback: "judging" },
                    { key: "surprise", label: "Cat Dialogue Card", fallback: "happy" },
                    { key: "celebration", label: "Cake Celebration", fallback: "blushing" },
                  ] as const
                ).map((item) => {
                  const selectedExpr =
                    value.stageOverrides?.[item.key] ?? item.fallback;
                  return (
                    <div key={item.key} className="space-y-1">
                      <label className="block text-[11px] font-medium text-zinc-300">
                        {item.label}
                      </label>
                      <select
                        value={selectedExpr}
                        onChange={(e) => {
                          setManualPreviewExpr(null);
                          setStageOverride(
                            item.key,
                            e.target.value as CatStickerExpression
                          );
                        }}
                        className="w-full rounded-lg border border-white/15 bg-[#171c2b] px-3 py-2 text-xs text-zinc-100"
                      >
                        {CAT_STICKER_LIST.map((st) => (
                          <option key={st.expression} value={st.expression}>
                            {st.label} ({st.shortTag})
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Interactive Sticker + Dialogue Combined Preview */}
          <div className="rounded-2xl border border-rose-200/20 bg-gradient-to-br from-[#fff5f7] via-white to-[#f5f3ff] p-4 sm:p-5 text-stone-900 shadow-inner space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-rose-500 font-semibold">
                LIVE STICKER &amp; DIALOGUE PREVIEW
              </span>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: "opening", label: "Opening" },
                    { id: "noEscalation", label: "NO Click" },
                    { id: "catShow", label: "Dialogue" },
                    { id: "celebration", label: "Cake" },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setManualPreviewExpr(null);
                      setPreviewStage(st.id);
                    }}
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                      previewStage === st.id
                        ? "bg-rose-500 text-white"
                        : "bg-rose-100/80 text-rose-700 hover:bg-rose-200"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-center py-2 text-center">
              <div className="relative mb-3 max-w-sm rounded-2xl border-2 border-rose-300/90 bg-white px-4 py-2.5 shadow-sm">
                <p className="font-serif text-sm sm:text-base font-bold text-stone-900">
                  {activeDialogue}
                </p>
                <div
                  aria-hidden="true"
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-3.5 w-3.5 rotate-45 border-r-2 border-b-2 border-rose-300/90 bg-white"
                />
              </div>

              <MemeCatSticker expression={previewExpression} size="md" />

              <p className="mt-2 font-mono text-[11px] text-stone-600">
                Expression: <strong className="text-rose-600">{previewMeta.label}</strong>{" "}
                ({previewMeta.shortTag})
              </p>

              {previewStage === "catShow" && activeLines.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setManualPreviewExpr(null);
                    setPreviewDialogueIdx((i) => (i + 1) % activeLines.length);
                  }}
                  className="mt-2 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 font-mono text-[11px] text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  Next Cat Dialogue ({safeIdx + 1}/{activeLines.length}) →
                </button>
              ) : null}
            </div>

            {/* Quick Sticker Expression Tester Strip */}
            <div className="border-t border-rose-200/70 pt-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500">
                  INSPECT ALL 9 STICKERS
                </span>
                {manualPreviewExpr ? (
                  <button
                    type="button"
                    onClick={() => setManualPreviewExpr(null)}
                    className="font-mono text-[10px] text-rose-600 hover:underline cursor-pointer"
                  >
                    Reset to Context-Aware
                  </button>
                ) : null}
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {CAT_STICKER_LIST.map((st) => {
                  const selected = previewExpression === st.expression;
                  return (
                    <button
                      key={st.expression}
                      type="button"
                      title={`${st.label} — ${st.vibe}`}
                      onClick={() => setManualPreviewExpr(st.expression)}
                      className={`flex shrink-0 flex-col items-center rounded-xl border p-1.5 transition-all cursor-pointer ${
                        selected
                          ? "border-rose-500 bg-rose-100/70 scale-105"
                          : "border-rose-200/70 bg-white/75 hover:bg-white"
                      }`}
                    >
                      <MemeCatSticker
                        expression={st.expression}
                        size="xs"
                        animatePop={false}
                      />
                      <span className="mt-0.5 font-mono text-[9px] text-stone-700">
                        {st.shortTag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
