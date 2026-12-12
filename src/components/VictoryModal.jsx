import React from "react";
import { ConfettiShower } from "./ParticleLayer";

/**
 * Reusable storybook celebration modal used by Race Tap, Tic Tac Toe,
 * and future SparklePlay modules (including Puppy's Phonics Adventure).
 */
export default function VictoryModal({
  title,
  subtitle,
  imageSrc = "/assets/mascots/trophy.png",
  imageAlt = "Victory Trophy",
  secondaryImageSrc = null,
  accentClass = "from-emerald-500 via-teal-500 to-green-600",
  primaryLabel = "Play Again",
  onPrimary,
  secondaryLabel = null,
  onSecondary = null,
  confettiVariant = "confetti"
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed inset-0 z-50 bg-gradient-to-b ${accentClass} flex flex-col items-center justify-center p-6 text-center`}
    >
      <ConfettiShower active variant={confettiVariant} />

      <div className="relative z-50 max-w-md w-full bg-white/95 rounded-[2.5rem] p-7 sm:p-8 shadow-2xl border-4 border-white sp-animate-pop-in">
        <div className="flex items-center justify-center gap-3 mb-3">
          {secondaryImageSrc && (
            <img
              src={secondaryImageSrc}
              alt=""
              className="w-24 h-24 sm:w-28 sm:h-28 object-contain sp-animate-hop drop-shadow-lg"
            />
          )}
          <img
            src={imageSrc}
            alt={imageAlt}
            className="w-28 h-28 sm:w-36 sm:h-36 object-contain sp-animate-float drop-shadow-xl"
          />
        </div>

        <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-800">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-2 text-base font-bold text-slate-500">{subtitle}</p>
        )}

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={onPrimary}
            className="sp-toy-btn flex-1 px-8 py-4 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 border-b-4 border-orange-700 text-white font-display font-bold text-xl shadow-lg"
          >
            {primaryLabel}
          </button>

          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="sp-toy-btn px-6 py-4 rounded-2xl bg-slate-100 border-b-4 border-slate-300 text-slate-700 font-display font-bold text-lg"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
