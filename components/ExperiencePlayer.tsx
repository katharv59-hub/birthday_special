"use client";

import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import { MotionConfig } from "framer-motion";
import {
  resolveCatConfig,
  resolveMusicConfig,
  type PublicProfile,
} from "@/lib/schema/profile";
import { resolveRecipientExperience } from "@/lib/content/experienceContent";
import {
  createInitialState,
  experienceReducer,
} from "@/engine/machine";
import { StageWelcome } from "@/components/stages/StageWelcome";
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

  const resolvedExperience = useMemo(
    () => resolveRecipientExperience(profile),
    [profile]
  );

  const musicConfig = useMemo(() => resolveMusicConfig(profile), [profile]);
  const catConfig = useMemo(() => resolveCatConfig(profile), [profile]);

  useEffect(() => {
    soundEngine.setMusicVolume(musicConfig.musicVolume);
    soundEngine.setSfxVolume(musicConfig.sfxVolume);
  }, [musicConfig.musicVolume, musicConfig.sfxVolume]);

  useEffect(() => {
    const stopAll = () => {
      soundEngine.stopMusic({ immediate: true, clearExperience: true });
    };
    window.addEventListener("pagehide", stopAll);
    window.addEventListener("beforeunload", stopAll);
    return () => {
      window.removeEventListener("pagehide", stopAll);
      window.removeEventListener("beforeunload", stopAll);
      stopAll();
    };
  }, []);

  const triggerExperienceMusic = useCallback(() => {
    soundEngine.unlock();
    void soundEngine.playMusic(musicConfig, { mode: "experience" });
  }, [musicConfig]);

  const [passcodeInput, setPasscodeInput] = useState("");
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [verifyingPasscode, setVerifyingPasscode] = useState(false);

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
        soundEngine.play("collect");
        void soundEngine.playMusic(musicConfig, { mode: "experience" });
        dispatch({ type: "PASSCODE_SOLVED" });
      } else {
        soundEngine.play("bonk");
        setPasscodeError(resolvedExperience.ui.passcodeError);
      }
    } catch {
      setPasscodeError(resolvedExperience.ui.passcodeError);
    } finally {
      setVerifyingPasscode(false);
    }
  };

  const handleWelcomeContinue = useCallback(() => {
    dispatch({ type: "ACCEPT_WELCOME" });
  }, []);

  if (state.stage === "CELEBRATION") {
    return (
      <MotionConfig reducedMotion="user">
        <StageCelebration
          profile={profile}
          musicConfig={musicConfig}
          catConfig={catConfig}
          experience={resolvedExperience}
          accessToken={accessToken}
          candlesLit={state.candlesLit}
          candlesExtinguished={state.candlesExtinguished}
          suspicionScore={state.suspicion}
          onBlowCandle={(index) => dispatch({ type: "BLOW_CANDLE", index })}
          onBlowAll={() => dispatch({ type: "BLOW_ALL_CANDLES" })}
          onReplay={() => dispatch({ type: "REPLAY", candleCount })}
        />
      </MotionConfig>
    );
  }

  if (state.stage === "LOCKED" || state.stage === "PASSCODE") {
    const { ui } = resolvedExperience;
    return (
      <MotionConfig reducedMotion="user">
        <div
          className="min-h-[100dvh] w-full flex items-center justify-center px-4 py-10 text-stone-800"
          style={{
            backgroundColor: "#fff5f7",
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(251, 207, 232, 0.55), transparent 45%), radial-gradient(circle at 80% 80%, rgba(221, 214, 254, 0.5), transparent 50%)",
          }}
        >
          {state.stage === "LOCKED" && (
            <section className="w-full max-w-md rounded-[2rem] border-2 border-rose-200/80 bg-white/92 p-8 text-center shadow-xl space-y-4">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-rose-500">
                {ui.lockedEyebrow}
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                {profile.name}
                {ui.lockedHeadingSuffix}
              </h1>
              <p className="font-mono text-4xl font-bold text-rose-500 tracking-wider py-2">
                {countdownText || "--:--:--"}
              </p>
              <p className="text-sm text-stone-600">{ui.lockedSubtext}</p>
            </section>
          )}

          {state.stage === "PASSCODE" && (
            <section className="w-full max-w-md rounded-[2rem] border-2 border-rose-200/80 bg-white/92 p-6 sm:p-8 shadow-xl space-y-5 text-center">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-rose-500">
                {ui.passcodeEyebrow}
              </p>
              <h1 className="font-serif text-2xl font-bold text-stone-900">
                {profile.passcodeQuestion || `${profile.name}?`}
              </h1>
              <form onSubmit={handlePasscodeSubmit} className="space-y-4">
                <input
                  type="text"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder={ui.passcodePlaceholder}
                  className="w-full rounded-2xl border-2 border-rose-200 bg-rose-50/40 px-4 py-3 text-stone-900 placeholder:text-stone-400 focus:border-rose-400 focus:outline-none"
                />
                {passcodeError && (
                  <p className="font-mono text-xs text-rose-600">{passcodeError}</p>
                )}
                <button
                  type="submit"
                  disabled={verifyingPasscode}
                  className="w-full min-h-[48px] rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-6 py-3 font-display font-bold text-white shadow-md hover:brightness-105 cursor-pointer"
                >
                  {verifyingPasscode ? ui.passcodeChecking : ui.passcodeButton}
                </button>
              </form>
            </section>
          )}
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <StageWelcome
        recipientName={profile.name}
        experience={resolvedExperience}
        catConfig={catConfig}
        allowSkip={profile.allowSkip || isPreview}
        isPreview={isPreview}
        onStartMusic={triggerExperienceMusic}
        onContinue={handleWelcomeContinue}
        onSkipToCake={() => {
          triggerExperienceMusic();
          dispatch({ type: "SKIP_TO_CELEBRATION" });
        }}
      />
    </MotionConfig>
  );
}
