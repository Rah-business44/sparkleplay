import React, { useEffect, useState, useRef, useCallback } from "react";
import { runTransaction, updateDoc } from "firebase/firestore";
import { Bot, Sparkles, Zap } from "lucide-react";
import { db } from "../firebase";
import { RACE_RACERS, RACE_TRACKS } from "../games";
import {
  createRaceRound,
  createRaceBoostZones,
  getOtherPlayerSlot,
  getSeatLabel,
  getRaceCharacterForSlot,
  getRacePositionForSlot,
  getRaceWinnerLabel,
  getRacerObject
} from "../multiplayer";
import { playSound } from "../audio/soundEngine";
import { AmbientLayer, SparkleBursts, createBurst } from "../components/ParticleLayer";
import VictoryModal from "../components/VictoryModal";

export default function RaceTapGame({
  roomData,
  roomDocRef,
  roomDataRef,
  myPlayerSlot,
  bothPlayersJoined,
  playersCount
}) {
  const [localRacePos, setLocalRacePos] = useState(null);
  const [soloBotMode, setSoloBotMode] = useState(false);
  const [botPos, setBotPos] = useState(0);
  const [botWinner, setBotWinner] = useState(null);
  const [soloStarted, setSoloStarted] = useState(false);
  const [countdownText, setCountdownText] = useState(null);
  const [boostToast, setBoostToast] = useState(null);
  const [isSprinting, setIsSprinting] = useState(false);
  const [bursts, setBursts] = useState([]);

  const pendingRacePosRef = useRef(null);
  const raceDirtyRef = useRef(false);
  const raceFlushingRef = useRef(false);
  const raceInterval = useRef(null);
  const lastRaceRoundIdRef = useRef(null);
  const claimedBoostsRef = useRef(new Set());
  const sprintTimerRef = useRef(null);

  const otherPlayerSlot = getOtherPlayerSlot(myPlayerSlot);
  const activeSoloMode = soloBotMode && !bothPlayersJoined;

  // Automatically exit solo bot mode once Player 2 joins
  useEffect(() => {
    if (bothPlayersJoined && soloBotMode) {
      setSoloBotMode(false);
      setSoloStarted(false);
      setBotPos(0);
      setBotWinner(null);
    }
  }, [bothPlayersJoined, soloBotMode]);

  const rt = roomData?.raceTap || {};
  const track = RACE_TRACKS.find((t) => t.id === rt.trackId) || RACE_TRACKS[0];
  const boostZones = Array.isArray(rt.boostZones) ? rt.boostZones : [];
  const scores = rt.scores || { player1: 0, player2: 0 };

  const myCharacter = getRaceCharacterForSlot(roomData?.players, myPlayerSlot);
  const otherCharacter = getRaceCharacterForSlot(roomData?.players, otherPlayerSlot);
  const p1CharRaw = getRaceCharacterForSlot(roomData?.players, "player1");
  const p2CharRaw = getRaceCharacterForSlot(roomData?.players, "player2");

  const p1Racer = p1CharRaw ? getRacerObject(p1CharRaw) : null;
  const p2Racer = activeSoloMode
    ? RACE_RACERS.find((r) => r.emoji !== myCharacter) || RACE_RACERS[1]
    : p2CharRaw
    ? getRacerObject(p2CharRaw)
    : null;

  const bothCharactersChosen = activeSoloMode
    ? Boolean(myCharacter)
    : Boolean(p1CharRaw && p2CharRaw);

  const raceStarted = activeSoloMode ? soloStarted : Boolean(rt.started);
  const raceWinner = activeSoloMode ? botWinner : rt.winner || null;
  const raceWinnerLabel = activeSoloMode
    ? botWinner === "player1"
      ? "You Beat Turbo Bot!"
      : botWinner === "bot"
      ? "Turbo Bot Wins!"
      : null
    : getRaceWinnerLabel(rt, roomData?.players);

  const serverPlayer1Pos = getRacePositionForSlot(rt, roomData?.players, "player1");
  const serverPlayer2Pos = getRacePositionForSlot(rt, roomData?.players, "player2");

  const player1Pos = activeSoloMode
    ? localRacePos ?? 0
    : myPlayerSlot === "player1" && raceStarted && localRacePos !== null
    ? Math.max(serverPlayer1Pos, localRacePos)
    : serverPlayer1Pos;

  const player2Pos = activeSoloMode
    ? botPos
    : myPlayerSlot === "player2" && raceStarted && localRacePos !== null
    ? Math.max(serverPlayer2Pos, localRacePos)
    : serverPlayer2Pos;

  // Reset local state whenever multiplayer round changes
  useEffect(() => {
    const roundId = rt.roundId ?? null;
    if (!rt.started || roundId !== lastRaceRoundIdRef.current) {
      lastRaceRoundIdRef.current = roundId;
      pendingRacePosRef.current = null;
      raceDirtyRef.current = false;
      claimedBoostsRef.current = new Set();
      setLocalRacePos(null);
      setBoostToast(null);
    }
  }, [rt.started, rt.roundId]);

  // Brief celebratory 3-2-1-GO visual banner when a race starts (does NOT block tapping!)
  useEffect(() => {
    if (!raceStarted || raceWinner) {
      setCountdownText(null);
      return;
    }
    setCountdownText("GO!");
    const t = setTimeout(() => setCountdownText(null), 900);
    return () => clearTimeout(t);
  }, [raceStarted, raceWinner, rt.roundId]);

  // Solo Turbo Bot ticker
  useEffect(() => {
    if (!activeSoloMode || !soloStarted || botWinner) return;
    const timer = setInterval(() => {
      setBotPos((prev) => {
        const step = 2 + Math.floor(Math.random() * 4);
        const next = Math.min(100, prev + step);
        if (next >= 100) {
          setBotWinner((w) => w || "bot");
          playSound("win");
        }
        return next;
      });
    }, 240);
    return () => clearInterval(timer);
  }, [activeSoloMode, soloStarted, botWinner]);

  const spawnBurst = (x, y, chars = ["✨", "⭐", "💨", "★"]) => {
    const b = createBurst(x, y, chars);
    setBursts((prev) => [...prev.slice(-4), b]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== b.id));
    }, 700);
  };

  const handleSelectTrack = async (trackId) => {
    if (!roomDocRef || raceStarted) return;
    playSound("click");
    await updateDoc(roomDocRef, {
      "raceTap.trackId": trackId
    });
  };

  const handleChooseRaceCharacter = async (emoji) => {
    if (!roomDocRef || !myPlayerSlot || raceStarted) return;
    try {
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(roomDocRef);
        const data = snap.data() || {};
        if (data.raceTap?.started) return;

        const existingChars = data.players?.characters || {};
        const updatedCharacters = {
          player1: existingChars.player1 || null,
          player2: existingChars.player2 || null,
          [myPlayerSlot]: emoji
        };

        transaction.update(roomDocRef, {
          "players.characters": updatedCharacters
        });
      });
      playSound("hop");
    } catch (err) {
      console.error("Character selection failed:", err);
    }
  };

  const handleRaceStart = async () => {
    if (activeSoloMode) {
      if (!myCharacter) return;
      claimedBoostsRef.current = new Set();
      setLocalRacePos(0);
      setBotPos(0);
      setBotWinner(null);
      setSoloStarted(true);
      playSound("raceGo");
      return;
    }

    if (!roomDocRef || !bothPlayersJoined || !bothCharactersChosen || raceStarted) {
      return;
    }

    try {
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(roomDocRef);
        const data = snap.data() || {};
        if (data.raceTap?.started) return;
        const p1Char = getRaceCharacterForSlot(data.players, "player1");
        const p2Char = getRaceCharacterForSlot(data.players, "player2");
        if (!data.players?.player1 || !data.players?.player2 || !p1Char || !p2Char) {
          return;
        }

        const currentTrack = data.raceTap?.trackId || "meadow";
        const currentScores = data.raceTap?.scores || { player1: 0, player2: 0 };

        transaction.update(roomDocRef, {
          raceTap: {
            roundId: Date.now(),
            trackId: currentTrack,
            boostZones: createRaceBoostZones(),
            racePositions: {
              player1: 0,
              player2: 0
            },
            scores: currentScores,
            winner: null,
            started: true
          }
        });
      });

      playSound("raceGo");
    } catch (err) {
      console.error("Race start failed:", err);
    }
  };

  const flushRaceProgress = useCallback(async () => {
    if (
      activeSoloMode ||
      !roomDocRef ||
      !myPlayerSlot ||
      !raceDirtyRef.current ||
      raceFlushingRef.current
    ) {
      return;
    }

    const latestRace = roomDataRef.current?.raceTap;
    if (!latestRace?.started || latestRace?.winner) {
      raceDirtyRef.current = false;
      return;
    }

    const targetPos = pendingRacePosRef.current;
    if (typeof targetPos !== "number") {
      raceDirtyRef.current = false;
      return;
    }

    raceDirtyRef.current = false;
    raceFlushingRef.current = true;

    try {
      if (targetPos >= 100) {
        let didWin = false;
        await runTransaction(db, async (transaction) => {
          const snap = await transaction.get(roomDocRef);
          const data = snap.data() || {};
          const latest = data.raceTap;
          if (!latest?.started || latest.winner) return;

          const currentServerPos = getRacePositionForSlot(latest, data.players, myPlayerSlot);
          const nextPos = Math.min(100, Math.max(currentServerPos, targetPos));

          const updates = {
            [`raceTap.racePositions.${myPlayerSlot}`]: nextPos
          };
          if (nextPos >= 100 && !latest.winner) {
            updates["raceTap.winner"] = myPlayerSlot;
            const prevScore = latest.scores?.[myPlayerSlot] || 0;
            updates[`raceTap.scores.${myPlayerSlot}`] = prevScore + 1;
            didWin = true;
          }
          transaction.update(roomDocRef, updates);
        });
        if (didWin) playSound("win");
      } else {
        const currentServerPos = getRacePositionForSlot(
          latestRace,
          roomDataRef.current?.players,
          myPlayerSlot
        );
        const nextPos = Math.min(100, Math.max(currentServerPos, targetPos));
        await updateDoc(roomDocRef, {
          [`raceTap.racePositions.${myPlayerSlot}`]: nextPos
        });
      }
    } catch (err) {
      console.error("Race update failed:", err);
      raceDirtyRef.current = true;
    } finally {
      raceFlushingRef.current = false;
    }
  }, [activeSoloMode, roomDocRef, myPlayerSlot, roomDataRef]);

  useEffect(() => {
    if (activeSoloMode || !roomDocRef || !myPlayerSlot) return;

    raceInterval.current = setInterval(() => {
      flushRaceProgress();
    }, 100);

    return () => {
      clearInterval(raceInterval.current);
      flushRaceProgress();
    };
  }, [activeSoloMode, roomDocRef, myPlayerSlot, flushRaceProgress]);

  const handleRaceTap = (e) => {
    if (!raceStarted || raceWinner || !myPlayerSlot || !myCharacter) return;

    if (e && e.clientX) {
      spawnBurst(e.clientX, e.clientY, ["✨", "⭐", "⚡"]);
    }

    setIsSprinting(true);
    clearTimeout(sprintTimerRef.current);
    sprintTimerRef.current = setTimeout(() => setIsSprinting(false), 320);

    if (activeSoloMode) {
      setLocalRacePos((prev) => {
        const curr = prev ?? 0;
        let next = Math.min(100, curr + 3);
        for (const bz of boostZones) {
          if (next >= bz.pos && !claimedBoostsRef.current.has(bz.pos)) {
            claimedBoostsRef.current.add(bz.pos);
            next = Math.min(100, next + (bz.bonus || 7));
            setBoostToast(bz.type === "rainbow" ? "RAINBOW TURBO! 🌈" : "STAR BOOST! ⭐");
            setTimeout(() => setBoostToast(null), 1100);
            playSound("boost");
          }
        }
        if (next >= 100) {
          setBotWinner((w) => w || "player1");
          playSound("win");
        } else {
          playSound("pop");
        }
        return next;
      });
      return;
    }

    const currentServerPos = getRacePositionForSlot(
      roomDataRef.current?.raceTap,
      roomDataRef.current?.players,
      myPlayerSlot
    );
    const basePos =
      typeof pendingRacePosRef.current === "number"
        ? Math.max(pendingRacePosRef.current, currentServerPos)
        : currentServerPos;
    let nextPos = Math.min(100, basePos + 3);

    // Check deterministic track boost pickups!
    const activeZones = roomDataRef.current?.raceTap?.boostZones || [];
    let hitBoost = false;
    for (const bz of activeZones) {
      if (nextPos >= bz.pos && !claimedBoostsRef.current.has(bz.pos)) {
        claimedBoostsRef.current.add(bz.pos);
        nextPos = Math.min(100, nextPos + (bz.bonus || 7));
        hitBoost = true;
        setBoostToast(bz.type === "rainbow" ? "RAINBOW TURBO! 🌈" : "STAR BOOST! ⭐");
        setTimeout(() => setBoostToast(null), 1100);
      }
    }

    pendingRacePosRef.current = nextPos;
    raceDirtyRef.current = true;
    setLocalRacePos(nextPos);
    playSound(hitBoost ? "boost" : "pop");

    if (nextPos >= 100) {
      flushRaceProgress();
    }
  };

  const resetRaceTap = async () => {
    playSound("click");
    if (activeSoloMode) {
      setSoloStarted(false);
      setLocalRacePos(null);
      setBotPos(0);
      setBotWinner(null);
      claimedBoostsRef.current = new Set();
      return;
    }
    if (!roomDocRef) return;
    pendingRacePosRef.current = null;
    raceDirtyRef.current = false;
    claimedBoostsRef.current = new Set();
    setLocalRacePos(null);
    await updateDoc(roomDocRef, {
      raceTap: createRaceRound(track.id, scores),
      "players.characters": {
        player1: null,
        player2: null
      }
    });
  };

  const myLabel = myPlayerSlot ? getSeatLabel(myPlayerSlot) : "Waiting";
  const winnerRacerImg =
    raceWinner === "player1"
      ? p1Racer?.img
      : raceWinner === "player2" || raceWinner === "bot"
      ? p2Racer?.img
      : null;

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden">
      {/* Scenic Illustrated Racetrack World */}
      <img
        src={track.bg}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div
        className={`absolute inset-0 ${
          track.dark
            ? "bg-gradient-to-b from-slate-950/60 via-indigo-950/45 to-slate-950/75"
            : "bg-gradient-to-b from-sky-100/45 via-white/35 to-emerald-100/60"
        }`}
      />
      <AmbientLayer mode={track.dark ? "stars" : "sparkles"} />
      <SparkleBursts bursts={bursts} />

      <div className="relative z-10 flex-1 max-w-3xl w-full mx-auto p-4 sm:p-5 flex flex-col gap-4">
        {/* Top Setup & Track Selector Card */}
        <div className="sp-glass-card rounded-[2rem] p-4 sm:p-5 shadow-xl border-4 border-white/90">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-emerald-700 leading-tight">
                Race Tap
              </h2>
              <p className="text-xs sm:text-sm font-extrabold text-slate-500">
                You are: {myLabel}
                {scores.player1 > 0 || scores.player2 > 0 ? (
                  <span className="ml-2 text-amber-600">
                    • 🏆 P1 {scores.player1} – {scores.player2} P2
                  </span>
                ) : null}
              </p>
            </div>

            {!bothPlayersJoined && !raceStarted && (
              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  setSoloBotMode((v) => !v);
                }}
                className={`sp-toy-btn px-3.5 py-2 rounded-2xl text-xs font-black border-b-4 flex items-center gap-1.5 ${
                  activeSoloMode
                    ? "bg-amber-400 border-amber-600 text-amber-950"
                    : "bg-white border-slate-200 text-slate-600"
                }`}
              >
                <Bot className="w-4 h-4" />
                <span>{activeSoloMode ? "Solo vs Bot: ON" : "Practice vs Bot"}</span>
              </button>
            )}
          </div>

          {/* Track World Switcher (before race starts) */}
          {!raceStarted && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {RACE_TRACKS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTrack(t.id)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-black border-2 transition-all ${
                    track.id === t.id
                      ? `${t.badgeClass} border-white shadow-md scale-105`
                      : "bg-white/90 text-slate-600 border-slate-200"
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          )}

          {/* 6 Original Illustrated Cartoon Racers */}
          <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
            {RACE_RACERS.map((racer) => {
              const isMine = myCharacter === racer.emoji;
              const isOthers = !activeSoloMode && otherCharacter === racer.emoji;

              return (
                <button
                  key={racer.id}
                  type="button"
                  aria-label={racer.name}
                  data-testid={`race-char-${racer.emoji}`}
                  onClick={() => handleChooseRaceCharacter(racer.emoji)}
                  disabled={!myPlayerSlot || raceStarted}
                  className={`sp-toy-btn relative rounded-2xl p-2 flex flex-col items-center border-2 transition-all ${
                    isMine
                      ? "bg-emerald-500 text-white border-emerald-700 border-b-4 scale-105 shadow-md"
                      : "bg-white border-emerald-200 border-b-4 text-slate-700"
                  } ${!myPlayerSlot || raceStarted ? "opacity-75" : ""}`}
                >
                  <img
                    src={racer.img}
                    alt={racer.name}
                    className="w-12 h-12 sm:w-14 sm:h-14 object-contain"
                  />
                  <span className="text-[10px] font-black leading-tight mt-0.5 truncate max-w-full">
                    {racer.name.split(" ")[1] || racer.name}
                  </span>
                  {isMine && (
                    <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[9px] font-black shadow">
                      You
                    </span>
                  )}
                  {!isMine && isOthers && (
                    <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-indigo-600 text-white text-[9px] font-black shadow">
                      {otherPlayerSlot === "player1" ? "P1" : "P2"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-600">
            <div>
              Players joined:{" "}
              {activeSoloMode
                ? "Solo vs Turbo Bot"
                : bothPlayersJoined
                ? "2 / 2"
                : `${playersCount} / 2 — Waiting for both players`}
            </div>
            <div>
              Characters ready:{" "}
              {bothCharactersChosen
                ? "Ready"
                : myCharacter
                ? "Waiting for other player to choose"
                : "Choose a character"}
            </div>
          </div>

          {!raceStarted && (
            <button
              type="button"
              onClick={handleRaceStart}
              disabled={(!bothPlayersJoined && !activeSoloMode) || !bothCharactersChosen}
              className={`sp-toy-btn mt-4 w-full py-4 rounded-2xl font-display font-bold text-xl border-b-4 ${
                (bothPlayersJoined || activeSoloMode) && bothCharactersChosen
                  ? "bg-gradient-to-b from-emerald-400 to-green-600 border-green-800 text-white shadow-lg"
                  : "bg-slate-200 border-slate-300 text-slate-400"
              }`}
            >
              Start Race
            </button>
          )}
        </div>

        {/* Boost / Countdown Celebration Pill */}
        {(boostToast || countdownText) && (
          <div className="mx-auto px-5 py-1.5 rounded-full bg-amber-400 text-amber-950 font-display font-bold text-lg shadow-lg border-2 border-white sp-animate-pop-in">
            {boostToast || `🏁 ${countdownText}`}
          </div>
        )}

        {/* Illustrated Dual Race Lanes with Boost Pickups & Checkered Finish Line */}
        <div className="flex flex-col gap-4">
          {[
            {
              slot: "player1",
              label: "P1",
              pos: player1Pos,
              racer: p1Racer,
              charRaw: p1CharRaw,
              mine: myPlayerSlot === "player1"
            },
            {
              slot: "player2",
              label: activeSoloMode ? "BOT" : "P2",
              pos: player2Pos,
              racer: p2Racer,
              charRaw: activeSoloMode ? p2Racer?.emoji : p2CharRaw,
              mine: !activeSoloMode && myPlayerSlot === "player2"
            }
          ].map((lane) => (
            <div
              key={lane.slot}
              data-testid={`race-lane-${lane.slot}`}
              data-progress={lane.pos}
              className={`relative w-full h-24 sm:h-28 rounded-[2rem] border-4 shadow-lg overflow-hidden ${track.laneClass}`}
            >
              {/* Subtle dashed track center markings */}
              <div className="absolute inset-x-10 top-1/2 border-t-2 border-dashed border-current opacity-20" />

              {/* Checkered Finish Line on right */}
              <div
                aria-hidden="true"
                className="absolute right-0 top-0 bottom-0 w-7 opacity-85"
                style={{
                  backgroundImage:
                    "repeating-conic-gradient(#1e293b 0% 25%, #ffffff 0% 50%)",
                  backgroundSize: "14px 14px"
                }}
              />

              {/* Star / Rainbow Boost Pickups along the track */}
              {boostZones.map((bz) => (
                <div
                  key={bz.pos}
                  aria-hidden="true"
                  className="absolute top-2 text-lg sm:text-xl sp-animate-twinkle select-none"
                  style={{ left: `${Math.min(bz.pos, 78)}%` }}
                >
                  {bz.type === "rainbow" ? "🌈" : "⭐"}
                </div>
              ))}

              {/* Lane Label Badge */}
              <div
                className={`absolute left-3 top-2 px-2.5 py-0.5 rounded-full text-[11px] font-black shadow-sm ${
                  lane.mine
                    ? "bg-amber-400 text-amber-950"
                    : "bg-white/90 text-slate-700"
                }`}
              >
                {lane.label} {lane.mine ? "• You" : ""}
              </div>

              {/* Animated Original Cartoon Racer Sprite */}
              <div
                className="absolute top-1/2 -translate-y-1/2 transition-all duration-100 flex items-center"
                style={{ left: `${Math.min(lane.pos, 78)}%` }}
              >
                {lane.racer ? (
                  <div className="relative flex items-center">
                    {raceStarted && lane.pos > 0 && (
                      <span
                        aria-hidden="true"
                        className="text-xl -mr-2 opacity-75 sp-animate-pulse select-none"
                      >
                        💨
                      </span>
                    )}
                    <img
                      src={lane.racer.img}
                      alt={lane.racer.name}
                      className={`w-16 h-16 sm:w-20 sm:h-20 object-contain drop-shadow-lg ${
                        raceStarted && (lane.mine ? isSprinting : lane.pos > 0)
                          ? "sp-animate-sprint"
                          : "sp-animate-float"
                      }`}
                    />
                    <span className="sr-only">{lane.charRaw}</span>
                  </div>
                ) : (
                  <span className="ml-8 text-4xl font-black opacity-60">❔</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Chunky Tactile Mega-Tap Pad */}
        <button
          type="button"
          onClick={handleRaceTap}
          disabled={!raceStarted || Boolean(raceWinner) || !myPlayerSlot}
          className={`sp-toy-btn mt-auto w-full rounded-[2.25rem] py-7 sm:py-8 font-display font-bold text-3xl sm:text-4xl shadow-2xl select-none border-b-[8px] flex items-center justify-center gap-3 ${
            raceStarted && !raceWinner && myPlayerSlot
              ? "bg-gradient-to-b from-emerald-400 via-green-500 to-emerald-600 border-emerald-800 text-white"
              : "bg-slate-200/90 border-slate-300 text-slate-400"
          }`}
        >
          <Zap className="w-8 h-8" />
          <span>TAP!</span>
          <Sparkles className="w-8 h-8" />
        </button>
      </div>

      {/* Victory Trophy Celebration */}
      {raceWinner && (
        <VictoryModal
          title={raceWinnerLabel}
          subtitle={
            activeSoloMode
              ? "Great racing against Turbo Bot!"
              : `Score: Player 1 (${scores.player1}) – Player 2 (${scores.player2})`
          }
          imageSrc="/assets/mascots/trophy.png"
          secondaryImageSrc={winnerRacerImg}
          accentClass="from-emerald-500 via-teal-500 to-green-600"
          primaryLabel="Race Again"
          onPrimary={resetRaceTap}
        />
      )}
    </div>
  );
}
