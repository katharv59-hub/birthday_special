"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { soundEngine } from "@/lib/audio/soundEngine";

interface StagePlotTwistProps {
  recipientName: string;
  onFinish: () => void;
}

export function StagePlotTwist({
  recipientName,
  onFinish,
}: StagePlotTwistProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    soundEngine.play("glitch");

    const t1 = window.setTimeout(() => {
      soundEngine.play("siren");
      setStep(1);
    }, 1250);

    const t2 = window.setTimeout(() => {
      soundEngine.play("stamp");
      setStep(2);
    }, 2600);

    const t3 = window.setTimeout(() => {
      soundEngine.play("whoosh");
      setStep(3);
    }, 3900);

    const t4 = window.setTimeout(() => {
      onFinish();
    }, 5400);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [onFinish]);

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative rounded-2xl border border-rose-500/40 bg-[#12090d] p-7 sm:p-10 shadow-2xl overflow-hidden text-center"
    >
      <div className="space-y-5 min-h-[230px] flex flex-col items-center justify-center">
        <motion.p
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="font-mono text-xs sm:text-sm uppercase tracking-[0.25em] text-rose-400"
        >
          FATAL ERROR // SUSPICION AT 100%
        </motion.p>

        {step >= 1 && (
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-amber-300"
          >
            BIRTHDAY DETECTED!
          </motion.h2>
        )}

        {step >= 2 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="font-mono text-sm sm:text-base text-zinc-200"
          >
            Investigation against {recipientName} terminated.
          </motion.p>
        )}

        {step >= 3 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="font-mono text-sm text-emerald-300"
          >
            Initiating birthday protocol...
          </motion.p>
        )}
      </div>

      {step >= 2 && (
        <button
          type="button"
          onClick={onFinish}
          className="mt-4 font-mono text-xs text-zinc-400 underline underline-offset-4 hover:text-white cursor-pointer"
        >
          Continue immediately →
        </button>
      )}
    </motion.section>
  );
}
