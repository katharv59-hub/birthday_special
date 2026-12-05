"use client";

import { motion } from "framer-motion";

interface BirthdayCakeProps {
  candlesLit: boolean[];
  onBlowCandle: (index: number) => void;
}

export function BirthdayCake({
  candlesLit,
  onBlowCandle,
}: BirthdayCakeProps) {
  const count = candlesLit.length;
  // Keep 1..9 candles safely within the top frosting tier (x = 92..228)
  const usableSpan = Math.min(118, Math.max(0, (count - 1) * 28));
  const step = count > 1 ? usableSpan / (count - 1) : 0;
  const startX = 160 - usableSpan / 2;

  return (
    <div className="relative mx-auto w-full max-w-[340px] select-none touch-manipulation">
      <svg
        viewBox="0 0 320 260"
        className="w-full h-auto drop-shadow-xl"
        role="img"
        aria-label="Animated birthday cake with interactive candles"
      >
        {/* Plate shadow & base */}
        <ellipse cx="160" cy="238" rx="126" ry="14" fill="#e7d9c9" />
        <ellipse cx="160" cy="234" rx="116" ry="10" fill="#fffdf9" />

        {/* Bottom tier */}
        <rect x="64" y="158" width="192" height="72" rx="14" fill="#f9d5bb" />
        <path
          d="M64 172 Q80 186 96 172 T128 172 T160 172 T192 172 T224 172 T256 172 L256 158 Q256 148 242 148 L78 148 Q64 148 64 158 Z"
          fill="#fb7185"
        />

        {/* Top tier */}
        <rect x="92" y="102" width="136" height="54" rx="12" fill="#fde68a" />
        <path
          d="M92 115 Q106 127 120 115 T148 115 T176 115 T204 115 T228 115 L228 102 Q228 94 216 94 L104 94 Q92 94 92 102 Z"
          fill="#fffaf3"
        />

        {/* Sprinkles */}
        <circle cx="116" cy="196" r="3" fill="#e11d48" />
        <circle cx="144" cy="208" r="3" fill="#f59e0b" />
        <circle cx="176" cy="194" r="3" fill="#10b981" />
        <circle cx="206" cy="206" r="3" fill="#ec4899" />
        <circle cx="132" cy="134" r="2.5" fill="#f43f5e" />
        <circle cx="164" cy="138" r="2.5" fill="#d97706" />
        <circle cx="192" cy="132" r="2.5" fill="#ec4899" />

        {/* Candles */}
        {candlesLit.map((isLit, idx) => {
          const cx = startX + idx * step;
          const hitWidth = count >= 7 ? 16 : 28;
          return (
            <g
              key={idx}
              onClick={() => isLit && onBlowCandle(idx)}
              className={isLit ? "cursor-pointer" : "cursor-default"}
              role={isLit ? "button" : undefined}
              tabIndex={isLit ? 0 : -1}
              aria-label={
                isLit
                  ? `Candle ${idx + 1} lit, tap to blow out`
                  : `Candle ${idx + 1} blown out`
              }
              onKeyDown={(e) => {
                if (isLit && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  onBlowCandle(idx);
                }
              }}
            >
              {/* Invisible wide touch target */}
              <rect
                x={cx - hitWidth / 2}
                y={22}
                width={hitWidth}
                height={76}
                fill="transparent"
              />
              {/* Candle stick */}
              <rect
                x={cx - 5}
                y={60}
                width={10}
                height={36}
                rx={3}
                fill={idx % 2 === 0 ? "#fb7185" : "#fbbf24"}
              />
              <line
                x1={cx}
                y1={54}
                x2={cx}
                y2={60}
                stroke="#44403c"
                strokeWidth={2}
              />

              {isLit ? (
                <g className="animate-flame">
                  <ellipse
                    cx={cx}
                    cy={43}
                    rx={10}
                    ry={14}
                    fill="rgba(251, 191, 36, 0.25)"
                  />
                  <path
                    d={`M${cx} 28 C${cx + 7} 38 ${cx + 6} 50 ${cx} 52 C${cx - 6} 50 ${cx - 7} 38 ${cx} 28 Z`}
                    fill="#f97316"
                  />
                  <path
                    d={`M${cx} 34 C${cx + 3.5} 40 ${cx + 3} 48 ${cx} 50 C${cx - 3} 48 ${cx - 3.5} 40 ${cx} 34 Z`}
                    fill="#fef08a"
                  />
                </g>
              ) : (
                <motion.path
                  initial={{ opacity: 0.8, y: 0 }}
                  animate={{ opacity: 0, y: -18 }}
                  transition={{ duration: 1.1 }}
                  d={`M${cx} 52 Q${cx - 4} 42 ${cx + 2} 34`}
                  fill="none"
                  stroke="#a8a29e"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
