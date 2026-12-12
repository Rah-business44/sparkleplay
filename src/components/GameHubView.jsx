import React from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { GAME_REGISTRY, UPCOMING_INTEGRATIONS } from "../games";
import { AmbientLayer } from "./ParticleLayer";
import { playSound } from "../audio/soundEngine";

export default function GameHubView({
  myPlayerSlot,
  bothPlayersJoined,
  onSelectGame,
  onShare
}) {
  return (
    <div className="relative flex-1 overflow-y-auto">
      {/* Illustrated Storybook Meadow Hub backdrop */}
      <img
        src="/assets/backgrounds/meadow_world.webp"
        alt=""
        className="fixed inset-0 w-full h-full object-cover pointer-events-none opacity-45"
      />
      <div className="fixed inset-0 bg-gradient-to-b from-amber-50/75 via-white/65 to-sky-50/80 pointer-events-none" />
      <AmbientLayer mode="sparkles" />

      <div className="relative z-10 max-w-4xl mx-auto p-4 sm:p-6 pb-20">
        {/* Welcome / Room Co-Play Status Hero Banner */}
        <div className="mb-5 rounded-[2.25rem] sp-glass-card border-4 border-white shadow-lg p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/assets/mascots/pip.png"
              alt="Pip mascot"
              className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0 sp-animate-float"
            />
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-800 leading-tight">
                Pick an Adventure!
              </h2>
              <p className="text-xs sm:text-sm font-bold text-slate-600 mt-0.5">
                {bothPlayersJoined
                  ? "Both players are connected and ready to play together!"
                  : `You're ${
                      myPlayerSlot === "player1"
                        ? "Player 1"
                        : myPlayerSlot === "player2"
                        ? "Player 2"
                        : "joining"
                    }. Invite a friend or try solo mode anytime!`}
              </p>
            </div>
          </div>

          {!bothPlayersJoined && (
            <button
              type="button"
              onClick={onShare}
              className="sp-toy-btn shrink-0 px-4 py-2.5 rounded-2xl bg-indigo-600 border-b-4 border-indigo-800 text-white font-display font-bold text-xs sm:text-sm shadow-md"
            >
              Invite P2
            </button>
          )}
        </div>

        {/* Modernized Illustrated 5-Game Portal Grid (Peekaboo intentionally removed) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {GAME_REGISTRY.map((game) => (
            <button
              key={game.id}
              type="button"
              aria-label={game.title}
              data-testid={`hub-card-${game.id}`}
              onClick={() => {
                playSound("click");
                onSelectGame(game.id);
              }}
              className={`group sp-toy-btn relative overflow-hidden rounded-[2.25rem] bg-white border-4 ${game.borderClass} shadow-xl text-left flex flex-col`}
            >
              {/* Illustrated Scene Banner */}
              <div className="relative h-28 sm:h-32 w-full overflow-hidden">
                <img
                  src={game.bannerImg}
                  alt=""
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/55 via-slate-900/10 to-transparent" />

                <span
                  className={`absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider shadow-sm ${game.pillClass}`}
                >
                  {game.badge}
                </span>

                <img
                  src={game.mascotImg}
                  alt=""
                  className="absolute -bottom-1 right-3 w-20 h-20 sm:w-24 sm:h-24 object-contain drop-shadow-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3"
                />
              </div>

              {/* Card Body */}
              <div className="p-4 sm:p-5 flex items-center justify-between gap-3 bg-white">
                <div className="min-w-0">
                  <span className="font-display text-xl sm:text-2xl font-bold text-slate-800 block">
                    {game.title}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-500 block mt-0.5">
                    {game.subtitle}
                  </span>
                </div>
                <span
                  className={`shrink-0 w-11 h-11 rounded-2xl bg-gradient-to-b ${game.accentGradient} text-white flex items-center justify-center shadow-md`}
                >
                  <ArrowRight className="w-5 h-5" />
                </span>
              </div>
            </button>
          ))}

          {/* Modular Future Integration Teaser Slot (Puppy's Phonics Adventure) */}
          {UPCOMING_INTEGRATIONS.map((upcoming) => (
            <div
              key={upcoming.id}
              aria-label={`${upcoming.title} coming soon`}
              className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-amber-50 via-white to-indigo-50 border-4 border-dashed border-indigo-200 p-5 flex items-center justify-between gap-4 opacity-90"
            >
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-black uppercase tracking-wider mb-1.5">
                  <Sparkles className="w-3 h-3" />
                  {upcoming.badge}
                </span>
                <div className="font-display text-xl font-bold text-slate-700">
                  {upcoming.title}
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-500 mt-0.5">
                  {upcoming.subtitle}
                </p>
              </div>
              <img
                src={upcoming.mascotImg}
                alt=""
                className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0 opacity-85"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
