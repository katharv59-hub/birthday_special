"use client";

import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import type { PublicProfile } from "@/lib/schema/profile";
import type { ExperienceStage } from "@/engine/types";
import { selectQuestionsForProfile } from "@/engine/questions/selector";
import {
  createInitialState,
  experienceReducer,
} from "@/engine/machine";
import { InvestigationShell } from "@/components/shared/InvestigationShell";
import { StageIntro } from "@/components/stages/StageIntro";
import { StageInterrogation } from "@/components/stages/StageInterrogation";
import { StageMiniGame } from "@/components/stages/StageMiniGame";
import { StagePlotTwist } from "@/components/stages/StagePlotTwist";
import { StageCelebration } from "@/components/stages/StageCelebration";
import { soundEngine } from "@/lib/audio/soundEngine";

interface ExperiencePlayerProps {
  profile: PublicProfile;
  accessToken?: string;
  isPreview?: boolean;
}

export function ExperiencePlayer({
  profile,
  accessToken,
  isPreview = false,
}: ExperiencePlayerProps) {
  const candleCount =
    profile.showAge && profile.age && profile.age >= 1 && profile.age <= 9
      ? profile.age
      : 5;

  const [state, dispatch] = useReducer(
    experienceReducer,
    undefined,
    () => createInitialState(profile, candleCount, 0)
  );

  const [passcodeInput, setPasscodeInput] = useState("");
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [verifyingPasscode, setVerifyingPasscode] = useState(false);

  const questions = useMemo(
    () => selectQuestionsForProfile(profile, state.seedOffset),
    [profile, state.seedOffset]
  );

  const games = profile.enabledGames.length
    ? profile.enabledGames
    : (["brain-cells"] as const);

  // Live unlock countdown if profile is scheduled for the future
  const [countdownText, setCountdownText] = useState<string>("");
  useEffect(() => {
    if (state.stage !== "LOCKED" || !profile.unlockAt) return;
    const target = new Date(profile.unlockAt).getTime();
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        dispatch({ type: "UNLOCK_TIME" });
        return;
      }
      const hours = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setCountdownText(
        `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [state.stage, profile.unlockAt]);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcodeInput.trim() || verifyingPasscode) return;
    setVerifyingPasscode(true);
    setPasscodeError(null);
    try {
      const res = await fetch("/api/public/verify-passcode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: profile.slug,
          answer: passcodeInput.trim(),
          accessToken,
        }),
      });
      if (res.ok) {
        soundEngine.unlock();
        soundEngine.play("stamp");
        dispatch({ type: "PASSCODE_SOLVED" });
      } else {
        soundEngine.play("bonk");
        setPasscodeError("Incorrect clearance phrase. Try again.");
      }
    } catch {
      setPasscodeError("Verification failed. Please try again.");
    } finally {
      setVerifyingPasscode(false);
    }
  };

  const handleTwistFinish = useCallback(() => {
    dispatch({ type: "FINISH_TWIST" });
  }, []);

  if (state.stage === "CELEBRATION") {
    return (
      <StageCelebration
        profile={profile}
        accessToken={accessToken}
        candlesLit={state.candlesLit}
        candlesExtinguished={state.candlesExtinguished}
        suspicionScore={state.suspicion}
        gameOutcome={state.gameResults[0]?.outcome}
        onBlowCandle={(index) => dispatch({ type: "BLOW_CANDLE", index })}
        onBlowAll={() => dispatch({ type: "BLOW_ALL_CANDLES" })}
        onReplay={() => dispatch({ type: "REPLAY", candleCount })}
      />
    );
  }

  const stageLabels: Record<ExperienceStage, string> = {
    LOCKED: "FILE SEALED // TIMED LOCK",
    PASSCODE: "CLEARANCE CHECK // IDENTITY",
    INTRO: "STAGE 01 // CASE OPENED",
    INTERROGATION: "STAGE 02 // INTERROGATION",
    MINI_GAME: "STAGE 03 // FIELD TEST",
    PLOT_TWIST: "STAGE 04 // SYSTEM OVERRIDE",
    CELEBRATION: "STAGE 05 // CELEBRATION",
  };

  return (
    <InvestigationShell
      suspicion={state.suspicion}
      stageLabel={
        isPreview
          ? `PREVIEW · ${stageLabels[state.stage]}`
          : stageLabels[state.stage]
      }
      showMeter={
        state.stage === "INTERROGATION" ||
        state.stage === "MINI_GAME" ||
        state.stage === "PLOT_TWIST"
      }
      allowSkip={profile.allowSkip || isPreview}
      onSkip={() => dispatch({ type: "SKIP_TO_CELEBRATION" })}
      theme={profile.theme}
    >
      {state.stage === "LOCKED" && (
        <section className="rounded-2xl border border-white/10 bg-[#111520]/90 p-8 text-center shadow-2xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-amber-400">
            TEMPORAL SEAL ACTIVE
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Classified file for {profile.name} unlocks soon.
          </h1>
          <p className="font-mono text-4xl font-bold text-amber-300 tracking-wider py-2">
            {countdownText || "--:--:--"}
          </p>
          <p className="text-sm text-zinc-400">
            Come back when the countdown hits zero.
          </p>
        </section>
      )}

      {state.stage === "PASSCODE" && (
        <section className="rounded-2xl border border-white/10 bg-[#111520]/90 p-6 sm:p-8 shadow-2xl space-y-5">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-amber-400">
            VERIFY SUBJECT IDENTITY
          </p>
          <h1 className="font-display text-2xl font-bold text-white">
            {profile.passcodeQuestion || `Confirm you're actually ${profile.name}:`}
          </h1>
          <form onSubmit={handlePasscodeSubmit} className="space-y-4">
            <input
              type="text"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Enter your answer..."
              className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
            {passcodeError && (
              <p className="font-mono text-xs text-rose-400">{passcodeError}</p>
            )}
            <button
              type="submit"
              disabled={verifyingPasscode}
              className="w-full min-h-[48px] rounded-xl bg-amber-400 px-6 py-3 font-display font-bold text-zinc-950 hover:bg-amber-300 cursor-pointer"
            >
              {verifyingPasscode ? "Checking..." : "Unlock Case File"}
            </button>
          </form>
        </section>
      )}

      {state.stage === "INTRO" && (
        <StageIntro
          profile={profile}
          onStart={() => dispatch({ type: "START_INVESTIGATION" })}
        />
      )}

      {state.stage === "INTERROGATION" && (
        <StageInterrogation
          questions={questions}
          currentIndex={state.questionIndex}
          showingReaction={state.showingReaction}
          onAnswer={(answer) => dispatch({ type: "SUBMIT_ANSWER", answer })}
          onNext={() =>
            dispatch({
              type: "NEXT_QUESTION",
              totalQuestions: questions.length,
            })
          }
        />
      )}

      {state.stage === "MINI_GAME" && (
        <StageMiniGame
          profile={profile}
          gameId={games[state.gameIndex] ?? "brain-cells"}
          gameNumber={state.gameIndex + 1}
          totalGames={games.length}
          callbacks={state.callbacks}
          onComplete={(result) =>
            dispatch({
              type: "COMPLETE_GAME",
              result,
              totalGames: games.length,
            })
          }
        />
      )}

      {state.stage === "PLOT_TWIST" && (
        <StagePlotTwist
          recipientName={profile.name}
          onFinish={handleTwistFinish}
        />
      )}
    </InvestigationShell>
  );
}
