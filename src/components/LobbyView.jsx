import React, { useState } from "react";
import { Sparkles, Volume2, VolumeX, Music, ArrowRight } from "lucide-react";
import { AmbientLayer } from "./ParticleLayer";
import { usePreferences } from "../context/PreferencesContext";
import { playSound } from "../audio/soundEngine";

export default function LobbyView({ onCreateRoom, onJoinRoom }) {
  const [joinCode, setJoinCode] = useState("");
  const { sfxEnabled, musicEnabled, toggleSfx, toggleMusic } = usePreferences();

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length < 3) return;
    playSound("click");
    onJoinRoom(cleaned);
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col items-center justify-center p-5 sm:p-8 overflow-hidden text-center">
      {/* Full-bleed illustrated Storybook Meadow world */}
      <img
        src="/assets/backgrounds/meadow_world.webp"
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-sky-100/40 via-white/30 to-amber-100/55" />
      <AmbientLayer mode="sparkles" />

      {/* Top-right quick audio pills */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleSfx}
          aria-label="Toggle sound effects"
          className="sp-toy-btn px-3 py-2 rounded-2xl bg-white/90 border-b-4 border-amber-200 text-slate-700 text-xs font-extrabold flex items-center gap-1.5 shadow-md"
        >
          {sfxEnabled ? (
            <Volume2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-400" />
          )}
          <span>SFX {sfxEnabled ? "On" : "Off"}</span>
        </button>

        <button
          type="button"
          onClick={toggleMusic}
          aria-label="Toggle background music"
          className="sp-toy-btn px-3 py-2 rounded-2xl bg-white/90 border-b-4 border-indigo-200 text-slate-700 text-xs font-extrabold flex items-center gap-1.5 shadow-md"
        >
          <Music className={`w-4 h-4 ${musicEnabled ? "text-indigo-600" : "text-slate-400"}`} />
          <span>Music {musicEnabled ? "On" : "Off"}</span>
        </button>
      </div>

      {/* Main Welcome Storybook Card */}
      <div className="relative z-10 w-full max-w-md sp-glass-card rounded-[2.75rem] p-7 sm:p-9 shadow-2xl border-4 border-white/90 sp-animate-pop-in">
        <div className="relative mx-auto w-32 h-32 sm:w-40 sm:h-40 mb-3">
          <img
            src="/assets/mascots/pip.png"
            alt="Pip the SparklePlay mascot"
            className="w-full h-full object-contain sp-animate-float drop-shadow-xl"
          />
          <span className="absolute -top-1 -right-1 w-9 h-9 rounded-full bg-amber-400 text-white flex items-center justify-center shadow-lg sp-animate-twinkle">
            <Sparkles className="w-5 h-5" />
          </span>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 bg-clip-text text-transparent">
          SparklePlay
        </h1>
        <p className="mt-2 text-sm sm:text-base font-bold text-slate-600">
          Play, draw &amp; create silly stories together from anywhere!
        </p>

        <button
          type="button"
          onClick={() => {
            playSound("sparkle");
            onCreateRoom();
          }}
          className="sp-toy-btn mt-7 w-full py-5 px-8 bg-gradient-to-b from-indigo-500 to-purple-600 border-b-[6px] border-purple-800 text-white rounded-[2rem] font-display font-bold text-2xl shadow-xl"
        >
          Start Playing
        </button>

        {/* Optional Join-by-Code convenience for families on tablets/TVs */}
        <form onSubmit={handleJoinSubmit} className="mt-5 pt-5 border-t-2 border-amber-200/70">
          <label
            htmlFor="join-room-code"
            className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2"
          >
            Have a Room Code?
          </label>
          <div className="flex gap-2">
            <input
              id="join-room-code"
              type="text"
              maxLength={8}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="e.g. ABC12"
              className="flex-1 min-w-0 px-4 py-3 rounded-2xl bg-white border-2 border-indigo-200 font-black tracking-widest uppercase text-center text-slate-800 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={joinCode.trim().length < 3}
              aria-label="Join room"
              className={`sp-toy-btn px-5 py-3 rounded-2xl font-display font-bold border-b-4 flex items-center gap-1 ${
                joinCode.trim().length >= 3
                  ? "bg-emerald-500 border-emerald-700 text-white shadow-md"
                  : "bg-slate-200 border-slate-300 text-slate-400"
              }`}
            >
              <span>Join</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
