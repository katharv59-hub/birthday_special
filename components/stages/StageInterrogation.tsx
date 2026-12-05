"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type {
  AnswerRecord,
  ReactionEffect,
  RenderedQuestion,
} from "@/engine/types";
import { soundEngine } from "@/lib/audio/soundEngine";

interface StageInterrogationProps {
  questions: RenderedQuestion[];
  currentIndex: number;
  showingReaction: AnswerRecord | null;
  onAnswer: (answer: AnswerRecord) => void;
  onNext: () => void;
}

export function StageInterrogation({
  questions,
  currentIndex,
  showingReaction,
  onAnswer,
  onNext,
}: StageInterrogationProps) {
  const question = questions[currentIndex];
  if (!question) return null;

  return (
    <QuestionCard
      key={question.id}
      question={question}
      currentIndex={currentIndex}
      totalQuestions={questions.length}
      showingReaction={showingReaction}
      onAnswer={onAnswer}
      onNext={onNext}
    />
  );
}

function QuestionCard({
  question,
  currentIndex,
  totalQuestions,
  showingReaction,
  onAnswer,
  onNext,
}: {
  question: RenderedQuestion;
  currentIndex: number;
  totalQuestions: number;
  showingReaction: AnswerRecord | null;
  onAnswer: (answer: AnswerRecord) => void;
  onNext: () => void;
}) {
  const [sliderValue, setSliderValue] = useState(6);
  const [rankList, setRankList] = useState<string[]>(
    () => (question.kind === "rank" && question.rankItems ? [...question.rankItems] : [])
  );
  const [speedLeft, setSpeedLeft] = useState(4.0);
  const [holdProgress, setHoldProgress] = useState<Record<string, number>>({});
  const holdTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) {
        window.clearInterval(holdTimerRef.current);
      }
    };
  }, []);

  // Speed-tap countdown
  useEffect(() => {
    if (!question || question.kind !== "speed-tap" || showingReaction) return;
    const started = performance.now();
    const interval = window.setInterval(() => {
      const elapsed = (performance.now() - started) / 1000;
      const remaining = Math.max(0, 4.0 - elapsed);
      setSpeedLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(interval);
        const fallback = question.options?.[0];
        soundEngine.play("glitch");
        onAnswer({
          questionId: question.id,
          answerLabel: "Timed out (froze under pressure)",
          reaction: fallback
            ? `Timer expired! System auto-selected "${fallback.label}". Suspicious hesitation.`
            : "Timer expired! Freezing under pressure is basically a confession.",
          suspicionDelta: 17,
          effect: "glitch",
        });
      }
    }, 60);
    return () => window.clearInterval(interval);
  }, [question, showingReaction, onAnswer]);

  if (!question) return null;

  const triggerEffectSound = (effect: ReactionEffect) => {
    if (effect === "stamp") soundEngine.play("stamp");
    else if (effect === "glitch") soundEngine.play("glitch");
    else if (effect === "shake") soundEngine.play("bonk");
    else soundEngine.play("blip");
  };

  const handleOptionPick = (
    optId: string,
    label: string,
    reaction: string,
    suspicionDelta: number,
    effect: ReactionEffect,
    callbackValue?: string
  ) => {
    if (showingReaction) return;
    triggerEffectSound(effect);
    onAnswer({
      questionId: `${question.id}:${optId}`,
      answerLabel: label,
      reaction,
      suspicionDelta,
      effect,
      callbackId: question.callbackId,
      callbackValue,
    });
  };

  const handleSliderSubmit = () => {
    if (!question.sliderConfig || showingReaction) return;
    const reaction =
      sliderValue <= 3
        ? question.sliderConfig.lowReaction
        : sliderValue <= 7
          ? question.sliderConfig.midReaction
          : question.sliderConfig.highReaction;
    const effect: ReactionEffect = sliderValue >= 8 ? "shake" : "stamp";
    triggerEffectSound(effect);
    onAnswer({
      questionId: question.id,
      answerLabel: `${sliderValue}/10`,
      reaction,
      suspicionDelta: sliderValue >= 8 ? 16 : sliderValue >= 5 ? 11 : 7,
      effect,
      callbackId: question.callbackId,
      callbackValue: String(sliderValue),
    });
  };

  const handleRankMoveUp = (idx: number) => {
    if (idx === 0 || showingReaction) return;
    soundEngine.play("tap");
    setRankList((prev) => {
      const next = [...prev];
      const tmp = next[idx - 1];
      next[idx - 1] = next[idx];
      next[idx] = tmp;
      return next;
    });
  };

  const handleRankSubmit = () => {
    if (showingReaction) return;
    soundEngine.play("stamp");
    onAnswer({
      questionId: question.id,
      answerLabel: `Top priority: ${rankList[0] ?? ""}`,
      reaction:
        question.rankReaction ||
        "Priorities officially archived into the evidence folder.",
      suspicionDelta: 12,
      effect: "stamp",
      callbackId: question.callbackId,
      callbackValue: rankList[0],
    });
  };

  const startHold = (opt: NonNullable<RenderedQuestion["options"]>[number]) => {
    if (showingReaction) return;
    if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    let elapsed = 0;
    holdTimerRef.current = window.setInterval(() => {
      elapsed += 30;
      const pct = Math.min(100, (elapsed / 1100) * 100);
      setHoldProgress({ [opt.id]: pct });
      if (pct >= 100) {
        if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
        handleOptionPick(
          opt.id,
          opt.label,
          opt.reaction,
          opt.suspicionDelta,
          opt.effect,
          opt.callbackValue
        );
      }
    }, 30);
  };

  const cancelHold = () => {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress({});
  };

  return (
    <AnimatePresence mode="wait">
      <motion.section
        key={`${question.id}-${showingReaction ? "reaction" : "prompt"}`}
        initial={{ opacity: 0, y: 14 }}
        animate={
          showingReaction?.effect === "shake"
            ? { opacity: 1, y: 0, x: [0, -8, 8, -5, 5, 0] }
            : { opacity: 1, y: 0 }
        }
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.3 }}
        className="rounded-2xl border border-white/10 bg-[#111520]/90 p-6 sm:p-8 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <span className="font-mono text-xs tracking-[0.18em] text-amber-400">
            QUESTION {currentIndex + 1} OF {totalQuestions}
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            {question.kind.replace("-", " ")}
          </span>
        </div>

        <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-white">
          {question.prompt}
        </h2>

        {question.subtitle && !showingReaction && (
          <p className="mt-2 font-mono text-xs tracking-wider text-amber-300/80">
            {question.subtitle}
          </p>
        )}

        {/* Reaction Overlay / Card */}
        {showingReaction ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-6 space-y-6"
          >
            <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[11px] uppercase tracking-widest text-amber-300">
                  ANALYST NOTE
                </span>
                <span className="font-mono text-xs text-rose-300 font-semibold">
                  +{showingReaction.suspicionDelta}% Suspicion
                </span>
              </div>
              <p className="text-base sm:text-lg font-medium text-zinc-100 leading-relaxed">
                {showingReaction.reaction}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.play("tap");
                onNext();
              }}
              className="w-full min-h-[50px] rounded-xl bg-white px-6 py-3.5 font-display text-base font-bold text-zinc-950 hover:bg-zinc-200 active:scale-[0.98] transition-all cursor-pointer"
            >
              {currentIndex + 1 >= totalQuestions
                ? "Proceed to Final Field Test"
                : "Next Question"}
            </button>
          </motion.div>
        ) : (
          <div className="mt-6">
            {/* CHOICE & SPEED-TAP */}
            {(question.kind === "choice" || question.kind === "speed-tap") &&
              question.options && (
                <div className="space-y-3">
                  {question.kind === "speed-tap" && (
                    <div className="mb-3">
                      <div className="flex justify-between font-mono text-xs text-rose-400 mb-1">
                        <span>TIME REMAINING</span>
                        <span>{speedLeft.toFixed(1)}s</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-rose-500 transition-all duration-75"
                          style={{ width: `${(speedLeft / 4.0) * 100}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {question.options.map((opt, idx) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        handleOptionPick(
                          opt.id,
                          opt.label,
                          opt.reaction,
                          opt.suspicionDelta,
                          opt.effect,
                          opt.callbackValue
                        )
                      }
                      className="flex min-h-[54px] w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-left text-sm sm:text-base text-zinc-100 hover:border-amber-400/60 hover:bg-amber-400/10 active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 font-mono text-xs text-amber-300">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="leading-snug">{opt.label}</span>
                    </button>
                  ))}
                </div>
              )}

            {/* SLIDER */}
            {question.kind === "slider" && question.sliderConfig && (
              <div className="space-y-6">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                  <div className="mb-4 flex items-baseline justify-between">
                    <span className="font-mono text-xs text-zinc-400">
                      SELECTED RATING
                    </span>
                    <span className="font-display text-3xl font-bold text-amber-400">
                      {sliderValue}
                      <span className="text-base text-zinc-500">/10</span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={sliderValue}
                    onChange={(e) => setSliderValue(Number(e.target.value))}
                    className="w-full accent-amber-400 h-2 cursor-pointer"
                    aria-label="Rating slider from 1 to 10"
                  />
                  <div className="mt-3 flex justify-between font-mono text-[11px] text-zinc-400">
                    <span>{question.sliderConfig.minLabel}</span>
                    <span>{question.sliderConfig.maxLabel}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSliderSubmit}
                  className="w-full min-h-[50px] rounded-xl bg-amber-400 px-6 py-3.5 font-display text-base font-bold text-zinc-950 hover:bg-amber-300 active:scale-[0.98] transition-all cursor-pointer"
                >
                  Lock In Testimony
                </button>
              </div>
            )}

            {/* LIE DETECTOR */}
            {question.kind === "lie-detector" && question.options && (
              <div className="space-y-3">
                {question.options.map((opt) => {
                  const pct = holdProgress[opt.id] ?? 0;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onPointerDown={() => startHold(opt)}
                      onPointerUp={cancelHold}
                      onPointerLeave={cancelHold}
                      onPointerCancel={cancelHold}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleOptionPick(
                            opt.id,
                            opt.label,
                            opt.reaction,
                            opt.suspicionDelta,
                            opt.effect,
                            opt.callbackValue
                          );
                        }
                      }}
                      className="relative overflow-hidden flex min-h-[60px] w-full items-center justify-between rounded-xl border border-amber-400/30 bg-white/[0.03] px-5 py-4 text-left font-mono text-sm font-semibold tracking-wider text-zinc-100 select-none touch-none cursor-pointer"
                    >
                      <span
                        className="pointer-events-none absolute inset-y-0 left-0 bg-amber-400/25 transition-all duration-75"
                        style={{ width: `${pct}%` }}
                      />
                      <span className="relative z-10">{opt.label}</span>
                      <span className="relative z-10 text-xs text-amber-300">
                        {pct > 0 ? `${Math.round(pct)}%` : "HOLD"}
                      </span>
                    </button>
                  );
                })}
                <p className="font-mono text-[11px] text-zinc-500 text-center pt-1">
                  Press and hold on mobile/mouse (or press Enter on keyboard)
                </p>
              </div>
            )}

            {/* RANK */}
            {question.kind === "rank" && (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  {rankList.map((item, idx) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleRankMoveUp(idx)}
                      className="flex min-h-[50px] w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-sm sm:text-base text-zinc-100 hover:border-amber-400/50 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-3">
                        <span className="font-mono text-xs font-bold text-amber-400">
                          #{idx + 1}
                        </span>
                        <span>{item}</span>
                      </span>
                      {idx > 0 && (
                        <span className="font-mono text-[11px] text-zinc-400">
                          Move up ↑
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleRankSubmit}
                  className="w-full min-h-[50px] rounded-xl bg-amber-400 px-6 py-3.5 font-display text-base font-bold text-zinc-950 hover:bg-amber-300 active:scale-[0.98] transition-all cursor-pointer"
                >
                  Submit Priorities
                </button>
              </div>
            )}
          </div>
        )}
      </motion.section>
    </AnimatePresence>
  );
}
