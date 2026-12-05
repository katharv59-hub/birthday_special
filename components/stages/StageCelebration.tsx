"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  resolveCatConfig,
  resolveMusicConfig,
  type CatConfig,
  type MusicConfig,
  type PublicProfile,
} from "@/lib/schema/profile";
import { MemeCatSticker } from "@/components/cats/MemeCatSticker";
import { resolveContextualCatSticker } from "@/lib/cats/memeCats";
import {
  resolveRecipientExperience,
  type ResolvedRecipientExperience,
} from "@/lib/content/experienceContent";
import { BirthdayCake } from "@/components/cake/BirthdayCake";
import { ConfettiOverlay } from "@/components/cake/ConfettiOverlay";
import { soundEngine } from "@/lib/audio/soundEngine";

interface StageCelebrationProps {
  profile: PublicProfile;
  musicConfig?: MusicConfig;
  catConfig?: CatConfig;
  experience?: ResolvedRecipientExperience;
  accessToken?: string;
  candlesLit: boolean[];
  candlesExtinguished: boolean;
  suspicionScore: number;
  gameOutcome?: string;
  onBlowCandle: (index: number) => void;
  onBlowAll: () => void;
  onReplay: () => void;
}

const REACTION_EMOJIS = ["🥳", "🥹", "😂", "❤️", "🎂"];

const SERVER_PLAYBACK_SNAPSHOT = {
  isPlaying: false,
  currentKey: null,
  activeMode: null,
  currentTime: 0,
  duration: 0,
  error: null,
};
const getServerPlaybackSnapshot = () => SERVER_PLAYBACK_SNAPSHOT;

export function StageCelebration({
  profile,
  musicConfig: providedMusicConfig,
  catConfig: providedCatConfig,
  experience: providedExperience,
  accessToken,
  candlesLit,
  candlesExtinguished,
  suspicionScore,
  gameOutcome,
  onBlowCandle,
  onBlowAll,
  onReplay,
}: StageCelebrationProps) {
  const resolved = providedExperience ?? resolveRecipientExperience(profile);
  const { ui, photos } = resolved;
  const resolvedMusic = useMemo(
    () => providedMusicConfig ?? resolveMusicConfig(profile),
    [providedMusicConfig, profile]
  );
  const resolvedCatConfig = useMemo(
    () => providedCatConfig ?? resolveCatConfig(profile),
    [providedCatConfig, profile]
  );
  const celebrationSticker = useMemo(
    () =>
      resolveContextualCatSticker({
        catConfig: resolvedCatConfig,
        mood: profile.mood,
        mixedMoodWeights: profile.mixedMoodWeights,
        stage: "celebration",
        candlesExtinguished,
        dialogueText: candlesExtinguished
          ? resolved.birthdayWishes
          : resolved.cakeRevealMessage,
      }),
    [
      candlesExtinguished,
      profile.mixedMoodWeights,
      profile.mood,
      resolved.birthdayWishes,
      resolved.cakeRevealMessage,
      resolvedCatConfig,
    ]
  );
  const muted = useSyncExternalStore(
    soundEngine.subscribe,
    soundEngine.getMutedSnapshot,
    () => false
  );
  const playback = useSyncExternalStore(
    soundEngine.subscribePlayback,
    soundEngine.getPlaybackSnapshot,
    getServerPlaybackSnapshot
  );
  const [micActive, setMicActive] = useState(false);
  const [micStatus, setMicStatus] = useState<string | null>(null);

  const [selectedEmoji, setSelectedEmoji] = useState("🥳");
  const [reactionNote, setReactionNote] = useState("");
  const [reactionSent, setReactionSent] = useState(false);
  const [sendingReaction, setSendingReaction] = useState(false);

  const candlesLitRef = useRef(candlesLit);
  useEffect(() => {
    candlesLitRef.current = candlesLit;
  }, [candlesLit]);

  useEffect(() => {
    void soundEngine.playMusic(resolvedMusic, { mode: "experience" });
  }, [resolvedMusic]);

  useEffect(() => {
    if (candlesExtinguished) {
      soundEngine.play("celebrate");
    }
  }, [candlesExtinguished]);

  const handleToggleMute = () => {
    soundEngine.unlock();
    const nextMuted = soundEngine.toggleMute();
    if (!nextMuted) {
      void soundEngine.playMusic(resolvedMusic, { mode: "experience" });
    }
  };

  const handleTapCandle = (idx: number) => {
    soundEngine.unlock();
    soundEngine.play("blow");
    onBlowCandle(idx);
  };

  const handleBlowAll = () => {
    soundEngine.unlock();
    soundEngine.play("blow");
    onBlowAll();
  };

  // Optional local-only microphone blow detector
  const startMicBlow = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicStatus(ui.micUnavailable);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicActive(true);
      setMicStatus(ui.micListening);

      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      let lastBlow = 0;

      const check = () => {
        const litIndices = candlesLitRef.current
          .map((lit, idx) => (lit ? idx : -1))
          .filter((idx) => idx !== -1);

        if (litIndices.length === 0) {
          stream.getTracks().forEach((t) => t.stop());
          audioCtx.close().catch(() => undefined);
          setMicActive(false);
          setMicStatus(null);
          return;
        }

        analyser.getByteFrequencyData(data);
        const avg = data.reduce((sum, v) => sum + v, 0) / data.length;

        const now = performance.now();
        if (avg > 45 && now - lastBlow > 280) {
          lastBlow = now;
          soundEngine.play("blow");
          onBlowCandle(litIndices[0]);
        }

        requestAnimationFrame(check);
      };

      requestAnimationFrame(check);
    } catch {
      setMicStatus(ui.micDeclined);
      setMicActive(false);
    }
  };

  const handleSendReaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendingReaction || reactionSent) return;
    setSendingReaction(true);
    try {
      await fetch("/api/public/reaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId: profile.id,
          profileSlug: profile.slug,
          accessToken,
          emoji: selectedEmoji,
          message: reactionNote.trim() || undefined,
          suspicionScore,
          gameOutcome,
        }),
      });
      setReactionSent(true);
    } catch {
      // Ignore network hiccup gently
      setReactionSent(true);
    } finally {
      setSendingReaction(false);
    }
  };

  const remainingCandles = candlesLit.filter(Boolean).length;

  return (
    <div className="bg-celebration-canvas min-h-[100dvh] w-full overflow-x-hidden text-[#1e1b18] transition-colors duration-700">
      <ConfettiOverlay active={candlesExtinguished} />

      <header className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-4">
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] uppercase tracking-[0.2em] text-rose-600/80">
          {ui.celebrationTopLabel}
        </span>
        <div className="flex items-center gap-2">
          {playback.error && !muted ? (
            <span className="hidden sm:inline-block rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] text-rose-700">
              Audio unavailable
            </span>
          ) : null}
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? ui.soundOff : ui.musicOn}
            className="flex h-9 items-center gap-2 rounded-full border border-stone-300 bg-white/80 px-3.5 text-xs font-medium text-stone-700 shadow-sm hover:bg-white transition-colors cursor-pointer"
          >
            <span>{muted ? ui.soundOff : ui.musicOn}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pb-16 pt-2 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-amber-700">
            {candlesExtinguished ? ui.wishGranted : ui.makeAWish}
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold tracking-tight text-stone-900 break-words">
            {resolved.cakeRevealTitle}
          </h1>

          {resolved.ageLine && resolved.agePlacement.cakeCelebration && (
            <p
              data-testid="age-cake"
              className="mt-2.5 inline-block rounded-full border border-amber-200/90 bg-white/85 px-4 py-1 font-serif text-sm sm:text-base font-medium text-rose-600 shadow-xs"
            >
              {resolved.ageLine}
            </p>
          )}

          {!candlesExtinguished ? (
            <div className="mt-3 space-y-1">
              <p className="text-base text-stone-600">
                {ui.tapCandlesHint(remainingCandles)}
              </p>
              {resolved.cakeRevealMessage && (
                <p className="text-sm text-rose-600/90 font-medium">
                  {resolved.cakeRevealMessage}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-3 text-base text-rose-600 font-medium">
              {ui.candlesOutMessage}
            </p>
          )}
        </motion.div>

        {/* Interactive Cake */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.55 }}
          className="mt-6"
        >
          <BirthdayCake
            candlesLit={candlesLit}
            onBlowCandle={handleTapCandle}
          />

          {!candlesExtinguished && (
            <div className="mt-4 flex flex-col items-center gap-2.5">
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleBlowAll}
                  className="min-h-[44px] rounded-full bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-rose-500/20 hover:bg-rose-500 active:scale-[0.98] transition-all cursor-pointer"
                >
                  {ui.blowAllButton}
                </button>
                {!micActive && (
                  <button
                    type="button"
                    onClick={startMicBlow}
                    className="min-h-[44px] rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    {ui.useMicButton}
                  </button>
                )}
              </div>
              {micStatus && (
                <p className="text-xs text-stone-500 font-medium">{micStatus}</p>
              )}
            </div>
          )}
        </motion.div>

        {/* Final Warm Message Revealed Once Candles Are Out */}
        {candlesExtinguished && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="mt-8 space-y-8"
          >
            <article className="rounded-3xl border border-amber-200/80 bg-white/95 p-5 sm:p-10 shadow-xl shadow-amber-900/5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-700">
                    {ui.noteEyebrow}
                  </p>
                  {resolved.ageLine && resolved.agePlacement.finalWishes && (
                    <span
                      data-testid="age-wishes"
                      className="rounded-full border border-rose-200/90 bg-rose-50 px-3 py-0.5 font-serif text-xs font-medium text-rose-700"
                    >
                      {resolved.ageLine}
                    </span>
                  )}
                </div>
                {resolvedCatConfig.enabled ? (
                  <MemeCatSticker
                    expression={celebrationSticker}
                    size="sm"
                    className="-rotate-3"
                  />
                ) : null}
              </div>
              <div className="space-y-4 text-base sm:text-lg leading-relaxed text-stone-800 whitespace-pre-line break-words">
                {resolved.birthdayWishes}
              </div>
              {profile.senderName && (
                <p className="mt-6 font-serif text-lg italic text-rose-700">
                  — {profile.senderName}
                </p>
              )}
            </article>

            {/* Optional Photo Gallery — hidden automatically when empty */}
            {photos.length > 0 && (
              <section className="space-y-4">
                <div className="text-center space-y-1">
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-rose-500">
                    {ui.memoriesEyebrow}
                  </p>
                  <h2 className="font-serif text-2xl font-semibold text-stone-900">
                    {resolved.memoriesHeading}
                  </h2>
                  {resolved.memoriesSubtitle && (
                    <p className="text-sm text-stone-500">
                      {resolved.memoriesSubtitle}
                    </p>
                  )}
                </div>
                <div
                  className={`grid gap-5 ${
                    photos.length === 1
                      ? "grid-cols-1 max-w-md mx-auto"
                      : "grid-cols-1 sm:grid-cols-2"
                  }`}
                >
                  {photos.map((photo, idx) => {
                    const tiltClass =
                      idx % 2 === 0 ? "sm:-rotate-1 hover:rotate-0" : "sm:rotate-1 hover:rotate-0";
                    return (
                      <motion.figure
                        key={`${photo.url.slice(0, 48)}-${idx}`}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, delay: Math.min(idx * 0.08, 0.4) }}
                        className={`overflow-hidden rounded-2xl border border-amber-200/80 bg-white p-3 pb-4 shadow-md shadow-amber-900/5 transition-transform duration-300 ${tiltClass}`}
                      >
                        <div className="overflow-hidden rounded-xl bg-rose-50/40">
                          <Image
                            src={photo.url}
                            alt={photo.caption || `Memory ${idx + 1}`}
                            width={600}
                            height={440}
                            className="h-56 sm:h-60 w-full object-cover"
                          />
                        </div>
                        {photo.caption && (
                          <figcaption className="mt-3 text-center font-serif text-sm italic text-stone-600 px-1">
                            {photo.caption}
                          </figcaption>
                        )}
                      </motion.figure>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Leave a Reaction */}
            <section className="rounded-2xl border border-stone-200 bg-white/85 p-6 shadow-sm">
              {reactionSent ? (
                <div className="text-center py-2">
                  <p className="font-medium text-stone-800">
                    {ui.reactionSavedTitle} {selectedEmoji}
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    {ui.reactionSavedSubPrefix} {profile.senderName || "the creator"}.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSendReaction} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-stone-800">
                      {ui.reactionPrompt}
                    </p>
                    <div className="flex gap-1.5">
                      {REACTION_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setSelectedEmoji(em)}
                          className={`h-11 w-11 rounded-full text-lg transition-transform cursor-pointer ${
                            selectedEmoji === em
                              ? "bg-rose-100 ring-2 ring-rose-500 scale-110"
                              : "bg-stone-100 hover:bg-stone-200"
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      maxLength={300}
                      value={reactionNote}
                      onChange={(e) => setReactionNote(e.target.value)}
                      placeholder={ui.reactionPlaceholder}
                      className="flex-1 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-base sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-rose-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sendingReaction}
                      className="min-h-[42px] rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-60 cursor-pointer"
                    >
                      {sendingReaction ? ui.reactionSending : ui.reactionSend}
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Replay */}
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={onReplay}
                className="rounded-full border border-stone-300 bg-white px-6 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
              >
                {ui.replayButton}
              </button>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
