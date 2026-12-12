import React, { useEffect, useState } from "react";
import { runTransaction, updateDoc } from "firebase/firestore";
import { Bot } from "lucide-react";
import { db } from "../firebase";
import { TTT_THEMES } from "../games";
import {
  createTTTRound,
  getTTTMarkForSlot,
  getTTTWinDetails,
  pickBotTTTMove
} from "../multiplayer";
import { playSound } from "../audio/soundEngine";
import {
  AmbientLayer,
  ConfettiShower,
  SparkleBursts,
  createBurst
} from "../components/ParticleLayer";

const LINE_COORDS = {
  "0,1,2": { x1: 12, y1: 16.7, x2: 88, y2: 16.7 },
  "3,4,5": { x1: 12, y1: 50, x2: 88, y2: 50 },
  "6,7,8": { x1: 12, y1: 83.3, x2: 88, y2: 83.3 },
  "0,3,6": { x1: 16.7, y1: 12, x2: 16.7, y2: 88 },
  "1,4,7": { x1: 50, y1: 12, x2: 50, y2: 88 },
  "2,5,8": { x1: 83.3, y1: 12, x2: 83.3, y2: 88 },
  "0,4,8": { x1: 13, y1: 13, x2: 87, y2: 87 },
  "2,4,6": { x1: 87, y1: 13, x2: 13, y2: 87 }
};

const CHEER_EMOTES = ["🎉", "⭐", "👏"];

export default function TicTacToeGame({
  roomData,
  roomDocRef,
  myPlayerSlot,
  bothPlayersJoined
}) {
  const [botEnabled, setBotEnabled] = useState(false);
  const [bursts, setBursts] = useState([]);
  const [visibleCheer, setVisibleCheer] = useState(null);
  const [lastCheerSentAt, setLastCheerSentAt] = useState(0);

  const ttt = roomData?.tictactoe || createTTTRound();
  const board = Array.isArray(ttt.board) ? ttt.board : Array(9).fill(null);
  const scores = ttt.scores || { X: 0, O: 0, Draw: 0 };
  const theme = TTT_THEMES.find((t) => t.id === ttt.themeId) || TTT_THEMES[0];

  const myTTTMark = getTTTMarkForSlot(myPlayerSlot);
  const activeBot = botEnabled && !bothPlayersJoined && myTTTMark === "X";
  const isMyTurn = Boolean(myTTTMark && !ttt.winner && ttt.turn === myTTTMark);

  const { line: winLine } = getTTTWinDetails(board);
  const winLineCoords = winLine ? LINE_COORDS[winLine.join(",")] : null;

  // Turn off bot cleanly when Player 2 connects
  useEffect(() => {
    if (bothPlayersJoined && botEnabled) {
      setBotEnabled(false);
    }
  }, [bothPlayersJoined, botEnabled]);

  // Display synced cheer reaction bubble briefly
  useEffect(() => {
    const cheer = ttt.lastCheer;
    if (!cheer || !cheer.ts) return;
    if (Date.now() - cheer.ts > 4000) return;
    setVisibleCheer(cheer);
    const timer = setTimeout(() => setVisibleCheer(null), 2200);
    return () => clearTimeout(timer);
  }, [ttt.lastCheer]);

  // Solo Sparkle Bot plays O cleanly when activeBot is enabled
  useEffect(() => {
    if (!activeBot || ttt.winner || ttt.turn !== "O" || !roomDocRef) return;

    const timer = setTimeout(async () => {
      const botIndex = pickBotTTTMove(board, "O");
      if (botIndex === null) return;
      try {
        let winResult = null;
        await runTransaction(db, async (transaction) => {
          const snap = await transaction.get(roomDocRef);
          const data = snap.data() || {};
          if (data.players?.player1 && data.players?.player2) return;
          const current = data.tictactoe || createTTTRound();
          const currentBoard = Array.isArray(current.board)
            ? [...current.board]
            : Array(9).fill(null);
          if (current.winner || current.turn !== "O" || currentBoard[botIndex]) return;

          currentBoard[botIndex] = "O";
          winResult = getTTTWinDetails(currentBoard).winner;
          const updates = {
            "tictactoe.board": currentBoard,
            "tictactoe.turn": "X",
            "tictactoe.winner": winResult,
            "tictactoe.lastMove": botIndex
          };
          if (winResult) {
            const prev = current.scores?.[winResult] || 0;
            updates[`tictactoe.scores.${winResult}`] = prev + 1;
          }
          transaction.update(roomDocRef, updates);
        });
        playSound("placeO");
        if (winResult === "O") playSound("win");
        else if (winResult === "Draw") playSound("draw");
      } catch (err) {
        console.error("Bot TTT move failed:", err);
      }
    }, 550);

    return () => clearTimeout(timer);
  }, [activeBot, ttt.winner, ttt.turn, board, roomDocRef]);

  const spawnBurst = (x, y) => {
    const b = createBurst(x, y, ["✦", "★", "✨"]);
    setBursts((prev) => [...prev.slice(-4), b]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== b.id));
    }, 700);
  };

  const handleSelectTheme = async (themeId) => {
    if (!roomDocRef) return;
    playSound("click");
    await updateDoc(roomDocRef, {
      "tictactoe.themeId": themeId
    });
  };

  const handleSendCheer = async (emoji) => {
    if (!roomDocRef || !myPlayerSlot) return;
    const now = Date.now();
    if (now - lastCheerSentAt < 1000) return;
    setLastCheerSentAt(now);
    playSound("cheer");
    await updateDoc(roomDocRef, {
      "tictactoe.lastCheer": {
        emoji,
        by: myPlayerSlot,
        ts: now
      }
    });
  };

  const handleTTTClick = async (i, e) => {
    if (!ttt || ttt.winner || board[i] || !roomDocRef || !myTTTMark) return;
    if (ttt.turn !== myTTTMark) return;

    if (e && e.clientX) {
      spawnBurst(e.clientX, e.clientY);
    }

    try {
      let winResult = null;
      let moved = false;

      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(roomDocRef);
        const data = snap.data() || {};
        const current = data.tictactoe || createTTTRound();
        const nextBoard = Array.isArray(current.board)
          ? [...current.board]
          : Array(9).fill(null);

        if (current.winner || nextBoard[i] || current.turn !== myTTTMark) return;

        nextBoard[i] = myTTTMark;
        winResult = getTTTWinDetails(nextBoard).winner;
        moved = true;

        const updates = {
          "tictactoe.board": nextBoard,
          "tictactoe.turn": myTTTMark === "X" ? "O" : "X",
          "tictactoe.winner": winResult,
          "tictactoe.lastMove": i
        };
        if (winResult) {
          const prev = current.scores?.[winResult] || 0;
          updates[`tictactoe.scores.${winResult}`] = prev + 1;
        }

        transaction.update(roomDocRef, updates);
      });

      if (moved) {
        playSound(myTTTMark === "X" ? "placeX" : "placeO");
        if (winResult && winResult !== "Draw") playSound("win");
        else if (winResult === "Draw") playSound("draw");
      }
    } catch (err) {
      console.error("Tic Tac Toe move failed:", err);
    }
  };

  const resetTTT = async () => {
    if (!roomDocRef) return;
    playSound("click");
    await updateDoc(roomDocRef, {
      tictactoe: createTTTRound(theme.id, scores)
    });
  };

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden">
      {/* Illustrated Enchanted Backdrop */}
      <img
        src={theme.bg}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div
        className={`absolute inset-0 ${
          theme.dark
            ? "bg-gradient-to-b from-slate-950/60 via-indigo-950/50 to-slate-950/75"
            : "bg-gradient-to-b from-amber-50/45 via-white/35 to-emerald-50/60"
        }`}
      />
      <AmbientLayer mode={theme.dark ? "stars" : "petals"} />
      <SparkleBursts bursts={bursts} />
      {ttt.winner && ttt.winner !== "Draw" && <ConfettiShower active count={28} />}

      {/* Floating Cheer Reaction Bubble */}
      {visibleCheer && (
        <div className="pointer-events-none fixed left-1/2 bottom-24 -translate-x-1/2 z-40 px-5 py-2 rounded-full bg-white shadow-2xl border-4 border-amber-300 text-2xl font-display font-bold text-slate-800 sp-animate-cheer">
          {visibleCheer.emoji}{" "}
          <span className="text-sm text-indigo-600">
            {visibleCheer.by === "player1" ? "P1" : "P2"} cheers!
          </span>
        </div>
      )}

      <div className="relative z-10 flex-1 max-w-xl w-full mx-auto flex flex-col items-center justify-center p-4 gap-4">
        {/* Theme Switcher + Optional Solo Bot Pill */}
        <div className="w-full flex flex-wrap items-center justify-center gap-2">
          {TTT_THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectTheme(t.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-black border-2 transition-all ${
                theme.id === t.id
                  ? "bg-purple-600 text-white border-white shadow-md scale-105"
                  : "bg-white/90 text-slate-700 border-purple-200"
              }`}
            >
              {t.name}
            </button>
          ))}

          {!bothPlayersJoined && myTTTMark === "X" && (
            <button
              type="button"
              onClick={() => {
                playSound("click");
                setBotEnabled((v) => !v);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-black border-2 flex items-center gap-1 ${
                activeBot
                  ? "bg-amber-400 text-amber-950 border-white shadow-md"
                  : "bg-white/90 text-slate-700 border-amber-200"
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>{activeBot ? "vs Sparkle Bot" : "Play Solo Bot"}</span>
            </button>
          )}
        </div>

        {/* Turn Status + Session Scoreboard Card */}
        <div className="w-full max-w-sm sp-glass-card rounded-[2rem] p-4 shadow-xl border-4 border-white/90 text-center">
          <div className="font-display text-2xl sm:text-3xl font-bold text-purple-700">
            {ttt.winner
              ? ttt.winner === "Draw"
                ? "It's a Draw!"
                : `${ttt.winner} Wins!`
              : `Player ${ttt.turn}'s Turn`}
          </div>

          <div className="mt-1 text-sm font-extrabold text-slate-600">
            {myTTTMark
              ? `You are ${myTTTMark}${
                  ttt.winner
                    ? ""
                    : isMyTurn
                    ? " — Your Turn!"
                    : ` — Waiting for ${activeBot ? "Sparkle Bot" : ttt.turn}`
                }`
              : "Waiting for player assignment"}
          </div>

          {/* Scoreboard pills */}
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-black">
            <div className="rounded-2xl bg-rose-100 text-rose-800 py-1.5 px-2">
              X: {scores.X}
            </div>
            <div className="rounded-2xl bg-slate-100 text-slate-600 py-1.5 px-2">
              Ties: {scores.Draw}
            </div>
            <div className="rounded-2xl bg-sky-100 text-sky-800 py-1.5 px-2">
              O: {scores.O}
            </div>
          </div>
        </div>

        {/* Dimensional Illustrated 3x3 Board with Animated Win Line */}
        <div
          className={`relative grid grid-cols-3 grid-rows-3 gap-3 w-full max-w-sm aspect-square p-3.5 rounded-[2.5rem] shadow-2xl border-4 backdrop-blur-sm ${theme.boardClass}`}
        >
          {board.map((cell, i) => {
            const isWinCell = winLine?.includes(i);
            return (
              <button
                key={i}
                type="button"
                aria-label={`Cell ${i + 1}${cell ? ` ${cell}` : ""}`}
                data-testid={`ttt-cell-${i}`}
                disabled={!isMyTurn || Boolean(cell)}
                onClick={(e) => handleTTTClick(i, e)}
                className={`sp-toy-btn relative w-full h-full min-h-0 min-w-0 rounded-3xl border-2 border-b-4 flex items-center justify-center shadow-md overflow-hidden ${
                  theme.cellClass
                } ${isWinCell ? "ring-4 ring-amber-400 scale-105" : ""} ${
                  isMyTurn && !cell ? "cursor-pointer" : "cursor-default"
                }`}
              >
                {cell === "X" && (
                  <div className="relative w-full h-full p-2 flex items-center justify-center sp-animate-pop-in">
                    <img
                      src={theme.xImg}
                      alt="X"
                      className={`w-full h-full object-contain drop-shadow-md ${
                        isWinCell ? "sp-animate-hop" : ""
                      }`}
                    />
                    <span className="absolute bottom-1 right-1.5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-black shadow">
                      X
                    </span>
                  </div>
                )}
                {cell === "O" && (
                  <div className="relative w-full h-full p-2 flex items-center justify-center sp-animate-pop-in">
                    <img
                      src={theme.oImg}
                      alt="O"
                      className={`w-full h-full object-contain drop-shadow-md ${
                        isWinCell ? "sp-animate-hop" : ""
                      }`}
                    />
                    <span className="absolute bottom-1 right-1.5 px-1.5 rounded-full bg-sky-600 text-white text-[10px] font-black shadow">
                      O
                    </span>
                  </div>
                )}
              </button>
            );
          })}

          {/* Animated SVG Winning Strike-Through Bar */}
          {winLineCoords && (
            <svg
              viewBox="0 0 100 100"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full z-20"
            >
              <line
                x1={winLineCoords.x1}
                y1={winLineCoords.y1}
                x2={winLineCoords.x2}
                y2={winLineCoords.y2}
                stroke={theme.winStroke}
                strokeWidth="5"
                strokeLinecap="round"
                className="sp-win-line"
              />
            </svg>
          )}
        </div>

        {/* Bottom Controls: Rematch or Quick Cheer Emotes */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {ttt.winner ? (
            <button
              type="button"
              onClick={resetTTT}
              className="sp-toy-btn px-10 py-4 bg-gradient-to-b from-purple-500 to-indigo-600 border-b-[6px] border-indigo-800 text-white rounded-[2rem] font-display font-bold text-xl shadow-xl"
            >
              New Game
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-white/90 px-4 py-2 rounded-full shadow-md border-2 border-purple-200">
              <span className="text-xs font-extrabold text-slate-500 mr-1">
                Send Cheer:
              </span>
              {CHEER_EMOTES.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`Send ${emoji} cheer`}
                  onClick={() => handleSendCheer(emoji)}
                  className="sp-toy-btn w-9 h-9 rounded-full bg-amber-50 hover:bg-amber-100 text-xl flex items-center justify-center"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
