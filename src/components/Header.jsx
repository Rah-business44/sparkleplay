import React, { useState } from "react";
import {
  Home,
  Share,
  Check,
  Volume2,
  VolumeX,
  Music,
  Sparkles,
  SlidersHorizontal
} from "lucide-react";
import { getSeatLabel } from "../multiplayer";
import { usePreferences } from "../context/PreferencesContext";

export default function Header({
  roomId,
  myPlayerSlot,
  playersCount,
  copyFeedback,
  onGoMenu,
  onShare
}) {
  const [audioOpen, setAudioOpen] = useState(false);
  const {
    sfxEnabled,
    musicEnabled,
    calmMode,
    toggleSfx,
    toggleMusic,
    toggleCalmMode
  } = usePreferences();

  const seatBadge = myPlayerSlot ? getSeatLabel(myPlayerSlot) : "Connecting";

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b-2 border-amber-200/70 shadow-sm">
      <div className="max-w-4xl mx-auto flex items-center justify-between px-3 py-2.5 sm:px-4">
        <button
          type="button"
          aria-label="Home"
          onClick={() => {
            setAudioOpen(false);
            onGoMenu();
          }}
          className="sp-toy-btn p-2.5 rounded-2xl bg-amber-100 border-b-4 border-amber-300 text-amber-800 hover:bg-amber-200"
        >
          <Home className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center min-w-0 px-2">
          <div className="flex items-center gap-1.5">
            <img
              src="/assets/mascots/pip.png"
              alt=""
              className="w-6 h-6 object-contain"
            />
            <h1 className="font-display text-lg sm:text-xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 bg-clip-text text-transparent">
              SparklePlay
            </h1>
          </div>
          <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider truncate">
            Room: {roomId ?? "—"} • {seatBadge} ({playersCount}/2)
          </span>
        </div>

        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Audio and motion settings"
            aria-expanded={audioOpen}
            onClick={() => setAudioOpen((v) => !v)}
            className={`sp-toy-btn p-2.5 rounded-2xl border-b-4 ${
              audioOpen
                ? "bg-purple-600 border-purple-800 text-white"
                : "bg-purple-100 border-purple-300 text-purple-700"
            }`}
          >
            {sfxEnabled ? (
              <Volume2 className="w-5 h-5" />
            ) : (
              <VolumeX className="w-5 h-5" />
            )}
          </button>

          <button
            type="button"
            aria-label="Share room link"
            onClick={onShare}
            className="sp-toy-btn p-2.5 rounded-2xl bg-indigo-100 border-b-4 border-indigo-300 text-indigo-700"
          >
            {copyFeedback ? (
              <Check className="w-5 h-5 text-emerald-600" />
            ) : (
              <Share className="w-5 h-5" />
            )}
          </button>

          {audioOpen && (
            <div className="absolute right-0 top-14 w-64 rounded-3xl bg-white shadow-2xl border-2 border-purple-200 p-4 z-50 sp-animate-pop-in">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-purple-600 mb-3">
                <SlidersHorizontal className="w-4 h-4" />
                <span>Play Controls</span>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={toggleSfx}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl font-bold text-sm border-2 transition-colors ${
                    sfxEnabled
                      ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                      : "bg-slate-50 border-slate-200 text-slate-500"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    Sound Effects
                  </span>
                  <span className="text-xs font-black uppercase">
                    {sfxEnabled ? "On" : "Off"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={toggleMusic}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl font-bold text-sm border-2 transition-colors ${
                    musicEnabled
                      ? "bg-indigo-50 border-indigo-300 text-indigo-800"
                      : "bg-slate-50 border-slate-200 text-slate-500"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Music className="w-4 h-4" />
                    Music Box
                  </span>
                  <span className="text-xs font-black uppercase">
                    {musicEnabled ? "On" : "Off"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={toggleCalmMode}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl font-bold text-sm border-2 transition-colors ${
                    calmMode
                      ? "bg-amber-50 border-amber-300 text-amber-800"
                      : "bg-slate-50 border-slate-200 text-slate-500"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    Calm Motion
                  </span>
                  <span className="text-xs font-black uppercase">
                    {calmMode ? "Calm" : "Playful"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {copyFeedback && (
        <div className="bg-emerald-500 text-white text-center text-xs font-black py-1 tracking-wide">
          Room invite link copied! Send it to Player 2!
        </div>
      )}
    </header>
  );
}
