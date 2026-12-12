import React, { useMemo } from "react";
import { usePreferences } from "../context/PreferencesContext";

const CONFETTI_COLORS = [
  "#f43f5e",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#facc15"
];

/**
 * Reusable client-local celebration confetti & themed particle overlay.
 * Purely decorative (zero Firestore writes) and automatically honors Calm Mode.
 */
export function ConfettiShower({ active = true, count = 34, variant = "confetti" }) {
  const { calmMode } = usePreferences();

  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, idx) => {
        const left = (idx * 29 + 7) % 98;
        const delay = ((idx * 17) % 18) * 0.08;
        const duration = 2.4 + ((idx * 13) % 14) * 0.14;
        const drift = ((idx % 2 === 0 ? 1 : -1) * (15 + (idx * 11) % 45));
        const size = 9 + (idx % 4) * 4;
        const color = CONFETTI_COLORS[idx % CONFETTI_COLORS.length];
        const emoji =
          variant === "popcorn"
            ? "🍿"
            : variant === "bubbles"
            ? "🫧"
            : variant === "toot"
            ? idx % 2 === 0
              ? "💨"
              : "⭐"
            : null;
        return { idx, left, delay, duration, drift, size, color, emoji };
      }),
    [count, variant]
  );

  if (!active || calmMode) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      {pieces.map((p) => (
        <span
          key={p.idx}
          style={{
            position: "absolute",
            top: "-56px",
            left: `${p.left}%`,
            width: p.emoji ? "auto" : `${p.size}px`,
            height: p.emoji ? "auto" : `${p.size * 0.65}px`,
            fontSize: p.emoji ? `${p.size + 14}px` : undefined,
            backgroundColor: p.emoji ? "transparent" : p.color,
            borderRadius: p.idx % 3 === 0 ? "999px" : "3px",
            "--drift": `${p.drift}px`,
            animation: `sp-confetti-fall ${p.duration}s linear ${p.delay}s infinite both`
          }}
        >
          {p.emoji || ""}
        </span>
      ))}
    </div>
  );
}

/**
 * Ambient floating stars, petals, or ocean bubbles for Storybook worlds.
 */
export function AmbientLayer({ mode = "sparkles" }) {
  const { calmMode } = usePreferences();

  const items = useMemo(
    () =>
      Array.from({ length: 12 }, (_, idx) => ({
        id: idx,
        left: 5 + ((idx * 23) % 90),
        top: 8 + ((idx * 31) % 78),
        delay: (idx % 6) * 0.55,
        size: 14 + (idx % 3) * 7
      })),
    []
  );

  if (calmMode) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-0"
    >
      {items.map((item) => {
        if (mode === "bubbles") {
          return (
            <span
              key={item.id}
              className="sp-animate-bubble absolute rounded-full border-2 border-white/60 bg-white/25"
              style={{
                left: `${item.left}%`,
                bottom: `${(item.id * 11) % 35}%`,
                width: `${item.size}px`,
                height: `${item.size}px`,
                animationDelay: `${item.delay}s`
              }}
            />
          );
        }
        if (mode === "stars") {
          return (
            <span
              key={item.id}
              className="sp-animate-twinkle absolute text-yellow-200 select-none"
              style={{
                left: `${item.left}%`,
                top: `${item.top}%`,
                fontSize: `${item.size}px`,
                animationDelay: `${item.delay}s`
              }}
            >
              ✦
            </span>
          );
        }
        if (mode === "petals") {
          return (
            <span
              key={item.id}
              className="sp-animate-float-slow absolute rounded-full bg-pink-200/70"
              style={{
                left: `${item.left}%`,
                top: `${item.top}%`,
                width: `${Math.max(8, item.size * 0.65)}px`,
                height: `${Math.max(6, item.size * 0.45)}px`,
                animationDelay: `${item.delay}s`
              }}
            />
          );
        }
        return (
          <span
            key={item.id}
            className="sp-animate-twinkle absolute text-amber-300/80 select-none"
            style={{
              left: `${item.left}%`,
              top: `${item.top}%`,
              fontSize: `${item.size}px`,
              animationDelay: `${item.delay}s`
            }}
          >
            ✦
          </span>
        );
      })}
    </div>
  );
}

/**
 * Local one-shot particle burst rendered around tap coordinates.
 */
export function SparkleBursts({ bursts }) {
  const { calmMode } = usePreferences();
  if (calmMode || !bursts || bursts.length === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {bursts.map((b) =>
        b.particles.map((pt, idx) => (
          <span
            key={`${b.id}-${idx}`}
            style={{
              position: "fixed",
              left: `${b.x}px`,
              top: `${b.y}px`,
              fontSize: `${pt.size}px`,
              color: pt.color,
              "--tx": `${pt.tx}px`,
              "--ty": `${pt.ty}px`,
              "--rot": `${pt.rot}deg`,
              animation: "sp-particle-burst 0.65s ease-out forwards"
            }}
          >
            {pt.char}
          </span>
        ))
      )}
    </div>
  );
}

export const createBurst = (x, y, chars = ["✦", "★", "✨", "●"]) => ({
  id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  x,
  y,
  particles: Array.from({ length: 8 }, (_, idx) => {
    const angle = (Math.PI * 2 * idx) / 8 + (Math.random() - 0.5) * 0.4;
    const dist = 36 + Math.random() * 44;
    return {
      tx: Math.round(Math.cos(angle) * dist),
      ty: Math.round(Math.sin(angle) * dist - 14),
      rot: Math.round((Math.random() - 0.5) * 240),
      size: 14 + Math.round(Math.random() * 10),
      color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
      char: chars[idx % chars.length]
    };
  })
});
