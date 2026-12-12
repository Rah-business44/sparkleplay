import React, { useEffect, useMemo, useState } from "react";
import { runTransaction, updateDoc } from "firebase/firestore";
import { RotateCcw, Volume2, Sparkles } from "lucide-react";
import { db } from "../firebase";
import {
  HERO_OPTIONS,
  SETTING_OPTIONS,
  CONFLICT_OPTIONS,
  SILLY_SURPRISE_TWISTS
} from "../games";
import {
  createStoryBuilderRound,
  buildSillyStoryText
} from "../multiplayer";
import { soundEngine, playSound } from "../audio/soundEngine";
import { AmbientLayer, ConfettiShower } from "../components/ParticleLayer";
import { SillyArt } from "../components/StorybookArt";

export default function SillyStoryBuilderGame({
  roomData,
  roomDocRef,
  myPlayerSlot,
  bothPlayersJoined
}) {
  const [replayKey, setReplayKey] = useState(0);

  const sg = roomData?.storyGame || createStoryBuilderRound();
  const isPlayer1 = myPlayerSlot === "player1";
  const isPlayer2 = myPlayerSlot === "player2";

  const heroObj = HERO_OPTIONS.find(
    (h) => h.emoji === sg.heroSelection || h.id === sg.heroSelection
  );
  const settingObj = SETTING_OPTIONS.find(
    (s) => s.emoji === sg.settingSelection || s.id === sg.settingSelection
  );
  const conflictObj = CONFLICT_OPTIONS.find(
    (c) => c.emoji === sg.conflictSelection || c.id === sg.conflictSelection
  );

  const generatedStoryText = useMemo(() => buildSillyStoryText(sg), [sg]);

  // Play thematic comedy reveal sounds when entering reveal phase!
  useEffect(() => {
    if (sg.phase !== "reveal") return;
    playSound("curtain");
    const t1 = setTimeout(() => {
      if (conflictObj?.sfx) playSound(conflictObj.sfx);
    }, 360);
    const t2 = setTimeout(() => {
      playSound("win");
    }, 850);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      soundEngine.stopSpeech();
    };
  }, [sg.phase, conflictObj?.sfx, replayKey]);

  const handleSelectStoryElement = async (type, item) => {
    if (!roomDocRef || !myPlayerSlot) return;

    const expectedPhase =
      type === "hero"
        ? "p1_hero"
        : type === "setting"
        ? "p2_setting"
        : type === "conflict"
        ? "p1_conflict"
        : null;
    const expectedSlot = type === "setting" ? "player2" : "player1";

    if (!expectedPhase || myPlayerSlot !== expectedSlot) return;

    try {
      let advanced = false;
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(roomDocRef);
        const data = snap.data() || {};
        const current = data.storyGame || createStoryBuilderRound();
        if (current.phase !== expectedPhase) return;

        advanced = true;
        if (type === "hero") {
          transaction.update(roomDocRef, {
            "storyGame.heroSelection": item.emoji,
            "storyGame.phase": "p2_setting"
          });
        } else if (type === "setting") {
          transaction.update(roomDocRef, {
            "storyGame.settingSelection": item.emoji,
            "storyGame.phase": "p1_conflict"
          });
        } else if (type === "conflict") {
          transaction.update(roomDocRef, {
            "storyGame.conflictSelection": item.emoji,
            "storyGame.twistIdx": Math.floor(
              Math.random() * SILLY_SURPRISE_TWISTS.length
            ),
            "storyGame.phase": "reveal"
          });
        }
      });

      if (advanced) {
        playSound(item.sfx || "click");
      }
    } catch (err) {
      console.error("Story Builder selection failed:", err);
    }
  };

  const handleResetStoryBuilder = async () => {
    if (!roomDocRef) return;
    soundEngine.stopSpeech();
    playSound("click");
    await updateDoc(roomDocRef, {
      storyGame: createStoryBuilderRound()
    });
  };

  const handleReplayPerformance = () => {
    setReplayKey((k) => k + 1);
  };

  const handleReadStory = () => {
    if (generatedStoryText) {
      soundEngine.speakText(generatedStoryText, { rate: 0.94, pitch: 1.12 });
    }
  };

  const phaseStep =
    sg.phase === "p1_hero"
      ? 1
      : sg.phase === "p2_setting"
      ? 2
      : sg.phase === "p1_conflict"
      ? 3
      : 4;

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden">
      {/* Illustrated Velvet Puppet Theater Stage */}
      <img
        src="/assets/backgrounds/theater_stage.webp"
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/55 via-indigo-950/45 to-amber-950/70" />
      <AmbientLayer mode="stars" />

      {/* Stage Step Progress Bar */}
      <div className="relative z-10 max-w-2xl w-full mx-auto px-4 pt-3">
        <div className="flex items-center justify-center gap-2 bg-white/15 backdrop-blur-md rounded-full px-4 py-1.5 border border-white/25 text-xs font-extrabold text-amber-100">
          <span className={phaseStep >= 1 ? "text-amber-300" : "opacity-50"}>
            1. Hero
          </span>
          <span className="opacity-40">→</span>
          <span className={phaseStep >= 2 ? "text-amber-300" : "opacity-50"}>
            2. Ride
          </span>
          <span className="opacity-40">→</span>
          <span className={phaseStep >= 3 ? "text-amber-300" : "opacity-50"}>
            3. Chaos
          </span>
          <span className="opacity-40">→</span>
          <span className={phaseStep >= 4 ? "text-amber-300" : "opacity-50"}>
            4. Showtime!
          </span>
        </div>
      </div>

      {/* PHASE 1: PLAYER 1 PICKS HERO */}
      {sg.phase === "p1_hero" && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-4 sm:p-6 text-center overflow-y-auto">
          {isPlayer1 ? (
            <div className="w-full max-w-xl sp-glass-card rounded-[2.5rem] p-5 sm:p-6 border-4 border-amber-200 shadow-2xl sp-animate-pop-in">
              <h2 className="font-display text-3xl font-bold text-amber-700 mb-1">
                Your Turn!
              </h2>
              <p className="text-base sm:text-lg text-amber-600 font-extrabold mb-5">
                Choose a secret main character:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {HERO_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectStoryElement("hero", item)}
                    className="sp-toy-btn bg-white border-4 border-amber-200 border-b-[6px] p-3.5 rounded-[1.75rem] shadow-md flex flex-col items-center hover:border-amber-400"
                  >
                    <SillyArt id={item.id} className="w-16 h-16 sm:w-20 sm:h-20 mb-1" />
                    <span className="font-display font-bold text-slate-800 text-sm sm:text-base">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-sm sp-glass-card rounded-[2.5rem] p-7 border-4 border-amber-200 shadow-2xl flex flex-col items-center">
              <img
                src="/assets/mascots/cauldron.png"
                alt="Bubbling Mystery Story Cauldron"
                className="w-32 h-32 object-contain sp-animate-float mb-3"
              />
              <h2 className="font-display text-3xl font-bold text-amber-700">
                Player 1 is Thinking...
              </h2>
              <p className="text-base text-amber-700/80 font-extrabold mt-2">
                They are choosing a secret main character!
              </p>
            </div>
          )}
        </div>
      )}

      {/* PHASE 2: PLAYER 2 PICKS SETTING */}
      {sg.phase === "p2_setting" && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-4 sm:p-6 text-center overflow-y-auto">
          {isPlayer2 ? (
            <div className="w-full max-w-xl sp-glass-card rounded-[2.5rem] p-5 sm:p-6 border-4 border-amber-200 shadow-2xl sp-animate-pop-in">
              <h2 className="font-display text-3xl font-bold text-amber-700 mb-1">
                Your Turn!
              </h2>
              <p className="text-base sm:text-lg text-amber-600 font-extrabold mb-5">
                Where does the character travel to?
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {SETTING_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectStoryElement("setting", item)}
                    className="sp-toy-btn bg-white border-4 border-amber-200 border-b-[6px] p-3.5 rounded-[1.75rem] shadow-md flex flex-col items-center hover:border-amber-400"
                  >
                    <SillyArt id={item.id} className="w-16 h-16 sm:w-20 sm:h-20 mb-1" />
                    <span className="font-display font-bold text-slate-800 text-sm sm:text-base">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-sm sp-glass-card rounded-[2.5rem] p-7 border-4 border-amber-200 shadow-2xl flex flex-col items-center">
              <img
                src="/assets/mascots/cauldron.png"
                alt="Bubbling Mystery Story Cauldron"
                className="w-32 h-32 object-contain sp-animate-float mb-3"
              />
              <h2 className="font-display text-3xl font-bold text-amber-700">
                Player 2&apos;s Turn!
              </h2>
              <p className="text-base text-amber-700/80 font-extrabold mt-2">
                {bothPlayersJoined
                  ? "They are choosing a secret silly vehicle..."
                  : "Waiting for Player 2 to join and pick a silly vehicle..."}
              </p>
            </div>
          )}
        </div>
      )}

      {/* PHASE 3: PLAYER 1 PICKS CRISIS */}
      {sg.phase === "p1_conflict" && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-4 sm:p-6 text-center overflow-y-auto">
          {isPlayer1 ? (
            <div className="w-full max-w-xl sp-glass-card rounded-[2.5rem] p-5 sm:p-6 border-4 border-amber-200 shadow-2xl sp-animate-pop-in">
              <h2 className="font-display text-3xl font-bold text-amber-700 mb-1">
                Your Turn Again!
              </h2>
              <p className="text-base sm:text-lg text-amber-600 font-extrabold mb-5">
                What unexpected trouble happens?
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {CONFLICT_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectStoryElement("conflict", item)}
                    className="sp-toy-btn bg-white border-4 border-amber-200 border-b-[6px] p-3.5 rounded-[1.75rem] shadow-md flex flex-col items-center hover:border-amber-400"
                  >
                    <SillyArt id={item.id} className="w-16 h-16 sm:w-20 sm:h-20 mb-1" />
                    <span className="font-display font-bold text-slate-800 text-sm sm:text-base">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-sm sp-glass-card rounded-[2.5rem] p-7 border-4 border-amber-200 shadow-2xl flex flex-col items-center">
              <img
                src="/assets/mascots/cauldron.png"
                alt="Bubbling Mystery Story Cauldron"
                className="w-32 h-32 object-contain sp-animate-float mb-3"
              />
              <h2 className="font-display text-3xl font-bold text-amber-700">
                Player 1 is wrapping up...
              </h2>
              <p className="text-base text-amber-700/80 font-extrabold mt-2">
                They are choosing the funny crisis event!
              </p>
            </div>
          )}
        </div>
      )}

      {/* PHASE 4: ANIMATED THEATRICAL STORY PERFORMANCE REVEAL */}
      {sg.phase === "reveal" && (
        <div
          key={replayKey}
          className="relative z-10 flex-1 flex flex-col items-center justify-center p-4 sm:p-6 text-center overflow-y-auto sp-animate-curtain"
        >
          <ConfettiShower
            active
            count={26}
            variant={conflictObj?.particleType || "confetti"}
          />

          {/* Live Animated Performance Stage */}
          <div className="relative w-full max-w-xl rounded-[2.5rem] bg-gradient-to-b from-indigo-900/80 via-purple-900/75 to-amber-900/75 border-4 border-amber-300 shadow-2xl p-5 sm:p-6 mb-4 overflow-hidden">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-amber-950 text-xs font-black uppercase tracking-wider mb-3 shadow">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Live Story Show!</span>
            </div>

            <div className="flex items-center justify-center gap-3 sm:gap-5 py-2">
              <div className="bg-white/95 rounded-3xl p-3 shadow-xl border-2 border-amber-200 sp-animate-hop">
                {heroObj ? (
                  <SillyArt id={heroObj.id} className="w-16 h-16 sm:w-24 sm:h-24" />
                ) : (
                  <span className="text-5xl">{sg.heroSelection}</span>
                )}
              </div>

              <span className="text-2xl sm:text-3xl text-amber-300 font-black">➕</span>

              <div className="bg-white/95 rounded-3xl p-3 shadow-xl border-2 border-amber-200 sp-animate-float">
                {settingObj ? (
                  <SillyArt id={settingObj.id} className="w-16 h-16 sm:w-24 sm:h-24" />
                ) : (
                  <span className="text-5xl">{sg.settingSelection}</span>
                )}
              </div>

              <span className="text-2xl sm:text-3xl text-amber-300 font-black">💥</span>

              <div className="bg-white/95 rounded-3xl p-3 shadow-xl border-2 border-amber-200 sp-animate-jiggle">
                {conflictObj ? (
                  <SillyArt id={conflictObj.id} className="w-16 h-16 sm:w-24 sm:h-24" />
                ) : (
                  <span className="text-5xl">{sg.conflictSelection}</span>
                )}
              </div>
            </div>
          </div>

          {/* Storybook Caption Card */}
          <div className="bg-white/95 rounded-[2.25rem] border-4 border-amber-200 p-5 sm:p-7 shadow-2xl max-w-xl">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-800 leading-snug">
              {generatedStoryText}
            </h2>
          </div>

          {/* Stage Action Buttons */}
          <div className="mt-5 flex flex-wrap gap-3 justify-center">
            <button
              type="button"
              onClick={handleReplayPerformance}
              className="sp-toy-btn px-5 py-3.5 bg-amber-400 border-b-4 border-amber-600 text-amber-950 font-display font-bold text-base rounded-2xl shadow-lg flex items-center gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Replay Show</span>
            </button>

            <button
              type="button"
              onClick={handleReadStory}
              className="sp-toy-btn px-5 py-3.5 bg-white border-b-4 border-slate-300 text-indigo-700 font-display font-bold text-base rounded-2xl shadow-lg flex items-center gap-2"
            >
              <Volume2 className="w-5 h-5" />
              <span>Read Aloud</span>
            </button>

            <button
              type="button"
              onClick={handleResetStoryBuilder}
              className="sp-toy-btn px-7 py-3.5 bg-gradient-to-b from-indigo-500 to-purple-600 border-b-4 border-purple-800 text-white font-display font-bold text-base sm:text-lg rounded-2xl shadow-xl"
            >
              Build Another Story!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
