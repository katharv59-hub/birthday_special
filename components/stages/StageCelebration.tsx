"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import type { PublicProfile } from "@/lib/schema/profile";
import { BirthdayCake } from "@/components/cake/BirthdayCake";
import { ConfettiOverlay } from "@/components/cake/ConfettiOverlay";
import { soundEngine } from "@/lib/audio/soundEngine";

interface StageCelebrationProps {
  profile: PublicProfile;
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

export function StageCelebration({
  profile,
  accessToken,
  candlesLit,
  candlesExtinguished,
  suspicionScore,
  gameOutcome,
  onBlowCandle,
  onBlowAll,
  onReplay,
}: StageCelebrationProps) {
  const muted = useSyncExternalStore(
    soundEngine.subscribe,
    soundEngine.getMutedSnapshot,
    () => false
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
    soundEngine.startCelebrationMusic(profile.musicTrack);
    return () => {
      soundEngine.stopCelebrationMusic();
    };
  }, [profile.musicTrack]);

  useEffect(() => {
    if (candlesExtinguished) {
      soundEngine.play("celebrate");
    }
  }, [candlesExtinguished]);

  const handleToggleMute = () => {
    soundEngine.unlock();
    const nextMuted = soundEngine.toggleMute();
    if (!nextMuted) {
      soundEngine.startCelebrationMusic(profile.musicTrack);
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
      setMicStatus("Microphone unavailable here — tap the candles!");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicActive(true);
      setMicStatus("Listening... blow gently toward your mic!");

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
      setMicStatus("Mic permission declined — tap any candle flame instead!");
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
    <div className="bg-celebration-canvas min-h-[100dvh] w-full text-[#1e1b18] transition-colors duration-700">
      <ConfettiOverlay active={candlesExtinguished} />

      <header className="mx-auto flex max-w-2xl items-center justify-between px-4 py-4">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-rose-600/80">
          BIRTHDAY PROTOCOL // ACTIVE
        </span>
        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={muted ? "Unmute music" : "Mute music"}
          className="flex h-9 items-center gap-2 rounded-full border border-stone-300 bg-white/80 px-3.5 text-xs font-medium text-stone-700 shadow-sm hover:bg-white transition-colors cursor-pointer"
        >
          <span>{muted ? "Sound Off" : "Music On"}</span>
        </button>
      </header>

      <main className="mx-auto max-w-2xl px-4 pb-16 pt-2 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-amber-700">
            {candlesExtinguished ? "WISH GRANTED" : "MAKE A WISH"}
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold tracking-tight text-stone-900">
            Happy Birthday, {profile.name}
            {profile.showAge && profile.age ? ` (${profile.age})` : ""}!
          </h1>

          {!candlesExtinguished ? (
            <p className="mt-3 text-base text-stone-600">
              Tap each flame to blow out your candles ({remainingCandles} left)
            </p>
          ) : (
            <p className="mt-3 text-base text-rose-600 font-medium">
              All candles blown out — here&apos;s to your best year yet.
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
                  Blow Out Candles
                </button>
                {!micActive && (
                  <button
                    type="button"
                    onClick={startMicBlow}
                    className="min-h-[44px] rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    Use Mic to Blow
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
            <article className="rounded-3xl border border-amber-200/80 bg-white/95 p-7 sm:p-10 shadow-xl shadow-amber-900/5">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-700 mb-4">
                A NOTE FOR YOU
              </p>
              <div className="space-y-4 text-base sm:text-lg leading-relaxed text-stone-800 whitespace-pre-line">
                {profile.birthdayMessage}
              </div>
              {profile.senderName && (
                <p className="mt-6 font-serif text-lg italic text-rose-700">
                  — {profile.senderName}
                </p>
              )}
            </article>

            {/* Optional Photo Gallery */}
            {profile.photos.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-stone-900 text-center">
                  Moments Worth Keeping
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {profile.photos.map((photo, idx) => (
                    <figure
                      key={`${photo.url}-${idx}`}
                      className="overflow-hidden rounded-2xl border border-stone-200 bg-white p-3 shadow-sm"
                    >
                      <Image
                        src={photo.url}
                        alt={photo.caption || `Memory ${idx + 1}`}
                        width={600}
                        height={400}
                        className="h-56 w-full rounded-xl object-cover"
                      />
                      {photo.caption && (
                        <figcaption className="mt-2.5 text-center text-sm text-stone-600">
                          {photo.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {/* Leave a Reaction */}
            <section className="rounded-2xl border border-stone-200 bg-white/85 p-6 shadow-sm">
              {reactionSent ? (
                <div className="text-center py-2">
                  <p className="font-medium text-stone-800">
                    Reaction saved! {selectedEmoji}
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    Sent back to {profile.senderName || "the creator"}.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSendReaction} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-stone-800">
                      Send a quick reaction back
                    </p>
                    <div className="flex gap-1.5">
                      {REACTION_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setSelectedEmoji(em)}
                          className={`h-9 w-9 rounded-full text-lg transition-transform cursor-pointer ${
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
                      placeholder="Write a quick reply (optional)..."
                      className="flex-1 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-rose-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sendingReaction}
                      className="min-h-[42px] rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-60 cursor-pointer"
                    >
                      {sendingReaction ? "Sending..." : "Send"}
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
                Replay Investigation
              </button>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
