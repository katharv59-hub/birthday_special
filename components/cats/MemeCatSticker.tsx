"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { getCatStickerMeta } from "@/lib/cats/memeCats";
import type { CatStickerExpression } from "@/lib/schema/profile";

interface MemeCatStickerProps {
  expression: CatStickerExpression;
  size?: "xs" | "sm" | "md" | "hero";
  className?: string;
  animatePop?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<MemeCatStickerProps["size"]>, string> = {
  xs: "h-12 w-12",
  sm: "h-16 w-16 sm:h-20 sm:w-20",
  md: "h-24 w-24 sm:h-28 sm:w-28",
  hero: "h-40 w-40 sm:h-48 sm:w-48",
};

const FALLBACK_EMOJI: Record<CatStickerExpression, string> = {
  happy: "😸",
  crying: "😿",
  judging: "😼",
  shocked: "🙀",
  smug: "😎",
  pleading: "🥺",
  laughing: "😹",
  angry: "😾",
  blushing: "😻",
};

export function MemeCatSticker({
  expression,
  size = "hero",
  className = "",
  animatePop = true,
}: MemeCatStickerProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const meta = getCatStickerMeta(expression);

  const shouldPop = animatePop && !reduceMotion;

  return (
    <motion.div
      key={meta.expression}
      initial={
        shouldPop
          ? { opacity: 0.7, scale: 0.86, rotate: -3, y: 6 }
          : { opacity: 1 }
      }
      animate={
        shouldPop
          ? { opacity: 1, scale: 1, rotate: 0, y: 0 }
          : { opacity: 1 }
      }
      transition={{ type: "spring", stiffness: 290, damping: 18 }}
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {failedSrc === meta.src ? (
        <span
          role="img"
          aria-label={meta.alt}
          className="text-5xl drop-shadow-md"
        >
          {FALLBACK_EMOJI[meta.expression]}
        </span>
      ) : (
        /* Using plain img intentionally for alpha-transparent WebP sticker cutouts with zero layout wrapper background */
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={meta.src}
          alt={meta.alt}
          decoding="async"
          draggable={false}
          onError={() => setFailedSrc(meta.src)}
          className="h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(24,24,27,0.2)]"
        />
      )}
    </motion.div>
  );
}
