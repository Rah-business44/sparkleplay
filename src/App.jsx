import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import {
  doc,
  onSnapshot,
  updateDoc,
  arrayUnion,
  runTransaction
} from "firebase/firestore";
import { signInAnonymously, onAuthStateChanged } from "firebase/auth";
import {
  Ghost,
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Share,
  Check,
  Home,
  Zap,
  Trophy,
  Palette,
  Eraser,
  X,
  Circle,
  Wand2
} from "lucide-react";
import { auth, db } from "./firebase";
import {
  HERO_OPTIONS,
  SETTING_OPTIONS,
  CONFLICT_OPTIONS,
  DRAW_COLORS,
  RACE_CHARACTERS,
  GAME_REGISTRY
} from "./games";
import {
  HEARTBEAT_INTERVAL_MS,
  generateRoomId,
  getOrCreatePlayerId,
  touchLocalTabHeartbeat,
  clearLocalTabHeartbeat,
  getSavedSessionView,
  saveSessionView,
  createPeekabooRound,
  createStoryTimeRound,
  createStoryBuilderRound,
  createRaceRound,
  createTTTRound,
  createInitialRoomState,
  getMyPlayerSlot,
  getOtherPlayerSlot,
  getSeatLabel,
  resolveSeatClaim,
  getTTTMarkForSlot,
  getTTTWinner,
  getRaceCharacterForSlot,
  getRacePositionForSlot,
  getRaceWinnerLabel,
  getPeekabooWinnerLabel,
  buildSillyStoryText,
  getStoryTimeState
} from "./multiplayer";

// --- SOUND ENGINE ---
const playSound = (type) => {
  const sounds = {
    pop: "https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3",
    win: "https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3",
    click: "https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3",
    boom: "https://assets.mixkit.co/active_storage/sfx/1690/1690-preview.mp3"
  };
  if (!sounds[type] || typeof Audio === "undefined") return;
  try {
    const audio = new Audio(sounds[type]);
    audio.volume = 0.4;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {});
    }
  } catch {
    // Ignore audio playback issues in headless or restricted environments
  }
};

const copyTextFallback = (text) => {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand("copy");
  } finally {
    document.body.removeChild(textarea);
  }
};

const renderMenuIcon = (iconName, className) => {
  switch (iconName) {
    case "ghost":
      return <Ghost className={className} />;
    case "zap":
      return <Zap className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "palette":
      return <Palette className={className} />;
    case "bookOpen":
      return <BookOpen className={className} />;
    case "wand":
      return <Wand2 className={className} />;
    default:
      return <Sparkles className={className} />;
  }
};

function Header({ roomId, myPlayerSlot, playersCount, copyFeedback, onGoMenu, onShare }) {
  const seatBadge = myPlayerSlot ? getSeatLabel(myPlayerSlot) : "Connecting";

  return (
    <div className="sticky top-0 z-50 flex items-center justify-between p-4 bg-white border-b">
      <button
        type="button"
        aria-label="Home"
        onClick={onGoMenu}
        className="p-2 rounded-xl bg-slate-100 active:bg-slate-200"
      >
        <Home />
      </button>

      <div className="flex flex-col items-center">
        <h1 className="text-lg font-black text-indigo-600">SparklePlay</h1>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          Room: {roomId ?? "—"} • {seatBadge} ({playersCount}/2)
        </span>
      </div>

      <button
        type="button"
        aria-label="Share room link"
        onClick={onShare}
        className="p-2 rounded-xl bg-indigo-50"
      >
        {copyFeedback ? (
          <Check className="text-green-600" />
        ) : (
          <Share className="w-6 h-6 text-indigo-600" />
        )}
      </button>
    </div>
  );
}

function SeatRecoveryBanner({ onTakeSeat }) {
  return (
    <div className="mx-4 mt-4 rounded-2xl bg-amber-50 border-2 border-amber-200 p-4 text-center shadow-sm">
      <p className="text-sm font-bold text-amber-800">
        Both player seats are currently assigned. Reconnecting from another device?
      </p>
      <div className="mt-3 flex gap-2 justify-center">
        <button
          type="button"
          onClick={() => onTakeSeat("player1")}
          className="px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-black active:scale-95"
        >
          Take Player 1 Seat
        </button>
        <button
          type="button"
          onClick={() => onTakeSeat("player2")}
          className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black active:scale-95"
        >
          Take Player 2 Seat
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [roomId, setRoomId] = useState(null);
  const [myPlayerId, setMyPlayerId] = useState(null);
  const [view, setView] = useState("lobby");
  const [roomData, setRoomData] = useState({});
  const [roomLoaded, setRoomLoaded] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [currentColor, setCurrentColor] = useState("#4f46e5");
  const [localRacePos, setLocalRacePos] = useState(null);

  const canvasRef = useRef(null);
  const isDrawing = useRef(false);
  const currentLine = useRef([]);
  const currentColorRef = useRef(currentColor);
  const pendingRacePosRef = useRef(null);
  const raceDirtyRef = useRef(false);
  const raceFlushingRef = useRef(false);
  const raceInterval = useRef(null);
  const roomDataRef = useRef({});
  const seatClaimInFlightRef = useRef(false);
  const lastRaceRoundIdRef = useRef(null);

  const roomDocRef = useMemo(
    () => (roomId ? doc(db, "rooms", roomId) : null),
    [roomId]
  );

  useEffect(() => {
    roomDataRef.current = roomData;
  }, [roomData]);

  useEffect(() => {
    currentColorRef.current = currentColor;
  }, [currentColor]);

  // --- AUTH & INITIAL ROUTE ---
  useEffect(() => {
    let active = true;
    let signingIn = false;

    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      if (!active) return;
      if (u) {
        setUser(u);
      } else if (!signingIn) {
        signingIn = true;
        signInAnonymously(auth).catch((err) => {
          signingIn = false;
          console.error("Anonymous sign-in failed:", err);
        });
      }
    });

    const syncFromUrl = () => {
      const rId = new URLSearchParams(window.location.search).get("room");
      if (rId) {
        const cleanId = rId.trim().toUpperCase();
        setRoomId(cleanId);
        setMyPlayerId(getOrCreatePlayerId(cleanId));
        setView(getSavedSessionView(cleanId));
      } else {
        setRoomId(null);
        setMyPlayerId(null);
        setRoomData({});
        setRoomLoaded(false);
        setView("lobby");
      }
    };

    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);

    return () => {
      active = false;
      unsubscribeAuth();
      window.removeEventListener("popstate", syncFromUrl);
    };
  }, []);

  // Persist current view per tab so refresh returns smoothly to the same game
  useEffect(() => {
    if (roomId && view !== "lobby") {
      saveSessionView(roomId, view);
    }
  }, [roomId, view]);

  // Keep same-browser local tab heartbeat active so a 2nd tab knows this tab is open
  useEffect(() => {
    if (!myPlayerId) return;

    touchLocalTabHeartbeat(myPlayerId);
    const interval = setInterval(() => {
      touchLocalTabHeartbeat(myPlayerId);
    }, 2000);

    const handleLeave = () => clearLocalTabHeartbeat(myPlayerId);
    window.addEventListener("pagehide", handleLeave);
    window.addEventListener("beforeunload", handleLeave);

    return () => {
      clearInterval(interval);
      window.removeEventListener("pagehide", handleLeave);
      window.removeEventListener("beforeunload", handleLeave);
      clearLocalTabHeartbeat(myPlayerId);
    };
  }, [myPlayerId]);

  // Lock page scroll while in Drawing Pad
  useEffect(() => {
    if (view !== "drawing") return;

    const originalHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    const originalBodyOverscroll = document.body.style.overscrollBehavior;
    const originalBodyOverflow = document.body.style.overflow;
    const originalBodyTouchAction = document.body.style.touchAction;

    document.documentElement.style.overscrollBehavior = "none";
    document.body.style.overscrollBehavior = "none";
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";

    return () => {
      document.documentElement.style.overscrollBehavior = originalHtmlOverscroll;
      document.body.style.overscrollBehavior = originalBodyOverscroll;
      document.body.style.overflow = originalBodyOverflow;
      document.body.style.touchAction = originalBodyTouchAction;
    };
  }, [view]);

  // --- UNIFIED ROOM INITIALIZATION & SEAT CLAIM ---
  const ensureRoomAndClaimSeat = useCallback(
    async ({ forceSlot = null } = {}) => {
      if (!user || !roomDocRef || !myPlayerId) return;
      if (seatClaimInFlightRef.current && !forceSlot) return;

      seatClaimInFlightRef.current = true;
      try {
        await runTransaction(db, async (transaction) => {
          const snap = await transaction.get(roomDocRef);
          const now = Date.now();

          if (!snap.exists()) {
            const initial = createInitialRoomState();
            const resolved = resolveSeatClaim(initial.players, myPlayerId, user.uid, {
              now,
              forceSlot
            });
            transaction.set(roomDocRef, {
              ...initial,
              players: resolved.players
            });
            return;
          }

          const data = snap.data() || {};
          const resolved = resolveSeatClaim(data.players, myPlayerId, user.uid, {
            now,
            forceSlot
          });

          const patch = {};
          if (resolved.changed) {
            patch.players = resolved.players;
          }
          if (!data.hideReveal) patch.hideReveal = createPeekabooRound();
          if (!data.raceTap) patch.raceTap = createRaceRound();
          if (!data.tictactoe) patch.tictactoe = createTTTRound();
          if (!data.storyGame) patch.storyGame = createStoryBuilderRound();
          if (!data.storyTime) {
            const fallbackStory =
              typeof data.storyIdx === "number"
                ? { storyIdx: data.storyIdx, storyPage: data.storyPage || 0 }
                : createStoryTimeRound();
            patch.storyTime = fallbackStory;
            patch.storyIdx = fallbackStory.storyIdx;
            patch.storyPage = fallbackStory.storyPage;
          }
          if (!Array.isArray(data.drawingLines)) patch.drawingLines = [];

          if (Object.keys(patch).length > 0) {
            transaction.set(roomDocRef, patch, { merge: true });
          }
        });
      } catch (err) {
        console.error("Room init / seat claim failed:", err);
      } finally {
        seatClaimInFlightRef.current = false;
      }
    },
    [user, roomDocRef, myPlayerId]
  );

  // Subscribe to room document
  useEffect(() => {
    if (!user || !roomDocRef || !myPlayerId) return;

    setRoomLoaded(false);
    const unsubscribe = onSnapshot(
      roomDocRef,
      (snap) => {
        if (snap.exists()) {
          setRoomData(snap.data());
          setRoomLoaded(true);
        } else {
          setRoomData({});
          setRoomLoaded(false);
          ensureRoomAndClaimSeat();
        }
      },
      (err) => {
        console.error("Room snapshot error:", err);
      }
    );

    return () => unsubscribe();
  }, [user, roomDocRef, myPlayerId, ensureRoomAndClaimSeat]);

  const myPlayerSlot = useMemo(
    () => getMyPlayerSlot(roomData?.players, myPlayerId, user?.uid),
    [roomData?.players, myPlayerId, user?.uid]
  );

  const otherPlayerSlot = getOtherPlayerSlot(myPlayerSlot);

  const player1Assigned = Boolean(roomData?.players?.player1);
  const player2Assigned = Boolean(roomData?.players?.player2);
  const playersCount = (player1Assigned ? 1 : 0) + (player2Assigned ? 1 : 0);
  const bothPlayersJoined = player1Assigned && player2Assigned;

  // Claim a seat automatically whenever connected to a loaded room without a seat,
  // or upgrade legacy seat metadata
  useEffect(() => {
    if (!user || !roomDocRef || !myPlayerId || !roomLoaded) return;

    const needsBackfill =
      !roomData.hideReveal ||
      !roomData.raceTap ||
      !roomData.tictactoe ||
      !roomData.storyGame ||
      !roomData.storyTime;

    const mySeatMeta = myPlayerSlot ? roomData?.players?.seats?.[myPlayerSlot] : null;
    const needsSeatUpgrade =
      Boolean(myPlayerSlot) &&
      (!mySeatMeta || mySeatMeta.id !== myPlayerId || mySeatMeta.uid !== user.uid);

    if (!myPlayerSlot || needsBackfill || needsSeatUpgrade) {
      ensureRoomAndClaimSeat();
    }
  }, [
    user,
    roomDocRef,
    myPlayerId,
    roomLoaded,
    myPlayerSlot,
    roomData.hideReveal,
    roomData.raceTap,
    roomData.tictactoe,
    roomData.storyGame,
    roomData.storyTime,
    roomData?.players?.player1,
    roomData?.players?.player2,
    roomData?.players?.seats,
    ensureRoomAndClaimSeat
  ]);

  // Firestore heartbeat for active seated player (enables reliable stale seat recovery)
  useEffect(() => {
    if (!user || !roomDocRef || !myPlayerSlot || !myPlayerId) return;

    const sendHeartbeat = () => {
      if (document.visibilityState === "hidden") return;
      updateDoc(roomDocRef, {
        [`players.seats.${myPlayerSlot}`]: {
          id: myPlayerId,
          uid: user.uid,
          lastSeen: Date.now()
        }
      }).catch(() => {});
    };

    sendHeartbeat();
    const timer = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") sendHeartbeat();
    };
    window.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("online", sendHeartbeat);

    return () => {
      clearInterval(timer);
      window.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("online", sendHeartbeat);
    };
  }, [user, roomDocRef, myPlayerSlot, myPlayerId]);

  const handleManualTakeSeat = useCallback(
    async (slot) => {
      playSound("click");
      await ensureRoomAndClaimSeat({ forceSlot: slot });
    },
    [ensureRoomAndClaimSeat]
  );

  // --- DERIVED GAME STATE ---
  const player1Character = getRaceCharacterForSlot(roomData?.players, "player1") || "❔";
  const player2Character = getRaceCharacterForSlot(roomData?.players, "player2") || "❔";
  const myCharacter = getRaceCharacterForSlot(roomData?.players, myPlayerSlot);
  const otherCharacter = getRaceCharacterForSlot(roomData?.players, otherPlayerSlot);

  const bothCharactersChosen = Boolean(
    getRaceCharacterForSlot(roomData?.players, "player1") &&
      getRaceCharacterForSlot(roomData?.players, "player2")
  );
  const raceStarted = Boolean(roomData?.raceTap?.started);
  const raceWinner = roomData?.raceTap?.winner || null;
  const raceWinnerLabel = getRaceWinnerLabel(roomData?.raceTap, roomData?.players);

  const serverPlayer1Pos = getRacePositionForSlot(
    roomData?.raceTap,
    roomData?.players,
    "player1"
  );
  const serverPlayer2Pos = getRacePositionForSlot(
    roomData?.raceTap,
    roomData?.players,
    "player2"
  );

  const player1Pos =
    myPlayerSlot === "player1" && raceStarted && localRacePos !== null
      ? Math.max(serverPlayer1Pos, localRacePos)
      : serverPlayer1Pos;
  const player2Pos =
    myPlayerSlot === "player2" && raceStarted && localRacePos !== null
      ? Math.max(serverPlayer2Pos, localRacePos)
      : serverPlayer2Pos;

  const myTTTMark = getTTTMarkForSlot(myPlayerSlot);

  // Reset local optimistic race state whenever a new race starts or resets
  useEffect(() => {
    const roundId = roomData?.raceTap?.roundId ?? null;
    if (!raceStarted || roundId !== lastRaceRoundIdRef.current) {
      lastRaceRoundIdRef.current = roundId;
      pendingRacePosRef.current = null;
      raceDirtyRef.current = false;
      setLocalRacePos(null);
    }
  }, [raceStarted, roomData?.raceTap?.roundId]);

  // --- RESET ACTIONS ---
  const resetPeekaboo = useCallback(async () => {
    if (!roomDocRef) return;
    playSound("click");
    await updateDoc(roomDocRef, {
      hideReveal: createPeekabooRound()
    });
  }, [roomDocRef]);

  const resetRaceTap = useCallback(async () => {
    if (!roomDocRef) return;
    playSound("click");
    pendingRacePosRef.current = null;
    raceDirtyRef.current = false;
    setLocalRacePos(null);
    await updateDoc(roomDocRef, {
      raceTap: createRaceRound(),
      "players.characters": {
        player1: null,
        player2: null
      }
    });
  }, [roomDocRef]);

  const resetTTT = useCallback(async () => {
    if (!roomDocRef) return;
    playSound("click");
    await updateDoc(roomDocRef, {
      tictactoe: createTTTRound()
    });
  }, [roomDocRef]);

  const clearDrawing = useCallback(async () => {
    if (!roomDocRef) return;
    await updateDoc(roomDocRef, {
      drawingLines: []
    });
  }, [roomDocRef]);

  const handleNewStoryTime = useCallback(async () => {
    if (!roomDocRef) return;
    playSound("click");
    const currentIdx = getStoryTimeState(roomDataRef.current).storyIdx;
    const nextRound = createStoryTimeRound(currentIdx);
    await updateDoc(roomDocRef, {
      storyTime: nextRound,
      storyIdx: nextRound.storyIdx,
      storyPage: nextRound.storyPage
    });
  }, [roomDocRef]);

  const handleStoryTimePage = useCallback(
    async (delta) => {
      if (!roomDocRef) return;
      playSound("click");
      try {
        await runTransaction(db, async (transaction) => {
          const snap = await transaction.get(roomDocRef);
          const data = snap.data() || {};
          const { storyIdx, storyPage, story } = getStoryTimeState(data);
          const nextPage = Math.max(0, Math.min(story.length - 1, storyPage + delta));
          if (nextPage === storyPage) return;

          transaction.update(roomDocRef, {
            storyTime: { storyIdx, storyPage: nextPage },
            storyIdx,
            storyPage: nextPage
          });
        });
      } catch (err) {
        console.error("Story page update failed:", err);
      }
    },
    [roomDocRef]
  );

  // --- DRAWING LOGIC ---
  useEffect(() => {
    if (view !== "drawing" || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const drawStroke = (points, color, rect) => {
      if (!points || points.length === 0) return;
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const firstX = (points[0].x / 100) * rect.width;
      const firstY = (points[0].y / 100) * rect.height;
      ctx.moveTo(firstX, firstY);

      if (points.length === 1) {
        ctx.lineTo(firstX + 0.1, firstY + 0.1);
      } else {
        for (let i = 1; i < points.length; i += 1) {
          ctx.lineTo(
            (points[i].x / 100) * rect.width,
            (points[i].y / 100) * rect.height
          );
        }
      }
      ctx.stroke();
    };

    const redrawAllLines = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = window.devicePixelRatio || 1;

      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      (roomData.drawingLines || []).forEach((line) => {
        drawStroke(line.points, line.color, rect);
      });

      // Preserve any active local stroke if remote strokes arrive mid-draw
      if (isDrawing.current && currentLine.current.length > 0) {
        drawStroke(currentLine.current, currentColorRef.current, rect);
      }
    };

    redrawAllLines();

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => redrawAllLines())
        : null;

    if (resizeObserver) resizeObserver.observe(canvas);
    window.addEventListener("resize", redrawAllLines);

    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener("resize", redrawAllLines);
    };
  }, [view, roomData.drawingLines]);

  const handleDrawStart = (e) => {
    if (!canvasRef.current) return;
    if (e.cancelable) e.preventDefault();

    isDrawing.current = true;
    const rect = canvasRef.current.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : e;

    const x = ((touch.clientX - rect.left) / rect.width) * 100;
    const y = ((touch.clientY - rect.top) / rect.height) * 100;

    currentLine.current = [{ x, y }];

    const ctx = canvasRef.current.getContext("2d");
    ctx.strokeStyle = currentColor;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo((x / 100) * rect.width, (y / 100) * rect.height);
    ctx.lineTo((x / 100) * rect.width + 0.1, (y / 100) * rect.height + 0.1);
    ctx.stroke();
  };

  const handleDrawMove = (e) => {
    if (!isDrawing.current || !canvasRef.current) return;
    if (e.cancelable) e.preventDefault();

    const rect = canvasRef.current.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : e;
    const x = ((touch.clientX - rect.left) / rect.width) * 100;
    const y = ((touch.clientY - rect.top) / rect.height) * 100;

    currentLine.current.push({ x, y });

    const ctx = canvasRef.current.getContext("2d");
    const p1 = currentLine.current[currentLine.current.length - 2];
    if (!p1) return;

    ctx.strokeStyle = currentColor;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo((p1.x / 100) * rect.width, (p1.y / 100) * rect.height);
    ctx.lineTo((x / 100) * rect.width, (y / 100) * rect.height);
    ctx.stroke();
  };

  const handleDrawEnd = async () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;

    const pointsToSave =
      currentLine.current.length === 1
        ? [
            currentLine.current[0],
            {
              x: currentLine.current[0].x + 0.05,
              y: currentLine.current[0].y + 0.05
            }
          ]
        : currentLine.current;

    currentLine.current = [];

    if (pointsToSave.length > 1 && roomDocRef) {
      try {
        await updateDoc(roomDocRef, {
          drawingLines: arrayUnion({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            color: currentColor,
            points: pointsToSave
          })
        });
      } catch (err) {
        console.error("Drawing stroke save failed:", err);
      }
    }
  };

  // --- PEEKABOO ---
  const handlePeekClick = async (spotId) => {
    if (!roomData.hideReveal || roomData.hideReveal.gameWon || !roomDocRef) return;
    const localSpot = roomData.hideReveal.hideSpots?.find((s) => s.id === spotId);
    if (!localSpot || localSpot.revealed) return;

    try {
      let foundAnimal = false;
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(roomDocRef);
        const data = snap.data() || {};
        const hr = data.hideReveal;
        if (!hr || hr.gameWon) return;

        const targetSpot = hr.hideSpots?.find((s) => s.id === spotId);
        if (!targetSpot || targetSpot.revealed) return;

        const newSpots = hr.hideSpots.map((s) =>
          s.id === spotId ? { ...s, revealed: true } : s
        );

        if (targetSpot.hasAnimal) {
          foundAnimal = true;
          transaction.update(roomDocRef, {
            "hideReveal.hideSpots": newSpots,
            "hideReveal.gameWon": true,
            "hideReveal.winnerSlot": myPlayerSlot,
            "hideReveal.winnerUid": myPlayerId || user?.uid || null
          });
        } else {
          transaction.update(roomDocRef, {
            "hideReveal.hideSpots": newSpots
          });
        }
      });

      playSound(foundAnimal ? "win" : "click");
    } catch (err) {
      console.error("Peekaboo move failed:", err);
    }
  };

  // --- RACE TAP ---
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

      playSound("click");
    } catch (err) {
      console.error("Character selection failed:", err);
    }
  };

  const handleRaceStart = async () => {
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

        transaction.update(roomDocRef, {
          raceTap: {
            roundId: Date.now(),
            racePositions: {
              player1: 0,
              player2: 0
            },
            winner: null,
            started: true
          }
        });
      });

      playSound("boom");
    } catch (err) {
      console.error("Race start failed:", err);
    }
  };

  const flushRaceProgress = useCallback(async () => {
    if (!roomDocRef || !myPlayerSlot || !raceDirtyRef.current || raceFlushingRef.current) {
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
          const rt = data.raceTap;
          if (!rt?.started || rt.winner) return;

          const currentServerPos = getRacePositionForSlot(rt, data.players, myPlayerSlot);
          const nextPos = Math.min(100, Math.max(currentServerPos, targetPos));

          const updates = {
            [`raceTap.racePositions.${myPlayerSlot}`]: nextPos
          };
          if (nextPos >= 100 && !rt.winner) {
            updates["raceTap.winner"] = myPlayerSlot;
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
  }, [roomDocRef, myPlayerSlot]);

  const handleRaceTap = () => {
    if (!raceStarted || raceWinner || !myPlayerSlot || !myCharacter) return;

    const currentServerPos = getRacePositionForSlot(
      roomDataRef.current?.raceTap,
      roomDataRef.current?.players,
      myPlayerSlot
    );
    const basePos =
      typeof pendingRacePosRef.current === "number"
        ? Math.max(pendingRacePosRef.current, currentServerPos)
        : currentServerPos;
    const nextPos = Math.min(100, basePos + 3);

    pendingRacePosRef.current = nextPos;
    raceDirtyRef.current = true;
    setLocalRacePos(nextPos);
    playSound("pop");

    if (nextPos >= 100) {
      flushRaceProgress();
    }
  };

  useEffect(() => {
    if (view !== "raceTap" || !roomDocRef || !myPlayerSlot) return;

    raceInterval.current = setInterval(() => {
      flushRaceProgress();
    }, 100);

    return () => {
      clearInterval(raceInterval.current);
      flushRaceProgress();
    };
  }, [view, roomDocRef, myPlayerSlot, flushRaceProgress]);

  // --- TIC TAC TOE ---
  const handleTTTClick = async (i) => {
    const ttt = roomData.tictactoe;
    if (!ttt || ttt.winner || ttt.board?.[i] || !roomDocRef || !myTTTMark) return;
    if (ttt.turn !== myTTTMark) return;

    try {
      let winResult = null;
      let moved = false;

      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(roomDocRef);
        const data = snap.data() || {};
        const current = data.tictactoe || createTTTRound();
        const board = Array.isArray(current.board)
          ? [...current.board]
          : Array(9).fill(null);

        if (current.winner || board[i] || current.turn !== myTTTMark) return;

        board[i] = myTTTMark;
        winResult = getTTTWinner(board);
        moved = true;

        transaction.update(roomDocRef, {
          "tictactoe.board": board,
          "tictactoe.turn": myTTTMark === "X" ? "O" : "X",
          "tictactoe.winner": winResult,
          "tictactoe.lastMove": i
        });
      });

      if (moved) {
        playSound("boom");
        if (winResult && winResult !== "Draw") playSound("win");
      }
    } catch (err) {
      console.error("Tic Tac Toe move failed:", err);
    }
  };

  // --- CO-OP SILLY STORY BUILDER LOGIC ---
  const handleSelectStoryElement = async (type, emoji) => {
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
        const sg = data.storyGame || createStoryBuilderRound();
        if (sg.phase !== expectedPhase) return;

        advanced = true;
        if (type === "hero") {
          transaction.update(roomDocRef, {
            "storyGame.heroSelection": emoji,
            "storyGame.phase": "p2_setting"
          });
        } else if (type === "setting") {
          transaction.update(roomDocRef, {
            "storyGame.settingSelection": emoji,
            "storyGame.phase": "p1_conflict"
          });
        } else if (type === "conflict") {
          transaction.update(roomDocRef, {
            "storyGame.conflictSelection": emoji,
            "storyGame.phase": "reveal"
          });
        }
      });

      if (advanced) {
        playSound(type === "conflict" ? "win" : "click");
      }
    } catch (err) {
      console.error("Story Builder selection failed:", err);
    }
  };

  const handleResetStoryBuilder = useCallback(async () => {
    if (!roomDocRef) return;
    playSound("click");
    await updateDoc(roomDocRef, {
      storyGame: createStoryBuilderRound()
    });
  }, [roomDocRef]);

  const generatedStoryText = useMemo(
    () => buildSillyStoryText(roomData?.storyGame),
    [roomData?.storyGame]
  );

  // --- HEADER CALLBACKS ---
  const handleGoMenu = useCallback(() => {
    playSound("click");
    setView("menu");
  }, []);

  const handleShare = useCallback(async () => {
    const shareUrl = window.location.href;
    const showCopied = () => {
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    };

    try {
      if (navigator.share) {
        await navigator.share({
          title: "SparklePlay",
          text: `Join my SparklePlay room: ${roomId}`,
          url: shareUrl
        });
        return;
      }
    } catch {
      // Fall through to clipboard copy if share sheet was dismissed or unsupported
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showCopied();
        return;
      }
    } catch {
      // Fall through to execCommand fallback
    }

    try {
      copyTextFallback(shareUrl);
      showCopied();
    } catch (copyErr) {
      console.error("Share/copy failed:", copyErr);
    }
  }, [roomId]);

  const headerProps = {
    roomId,
    myPlayerSlot,
    playersCount,
    copyFeedback,
    onGoMenu: handleGoMenu,
    onShare: handleShare
  };

  const showSpectatorRecovery = roomLoaded && !myPlayerSlot && bothPlayersJoined;

  // --- VIEWS ---

  if (view === "lobby") {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-8 bg-white text-center">
        <div className="w-24 h-24 bg-indigo-600 rounded-[2rem] flex items-center justify-center shadow-2xl mb-8 animate-bounce">
          <Sparkles className="w-12 h-12 text-white" />
        </div>

        <h1 className="text-4xl font-black text-slate-800">SparklePlay</h1>

        <button
          type="button"
          onClick={() => {
            playSound("click");
            const id = generateRoomId();
            window.history.pushState({}, "", `?room=${id}`);
            setRoomId(id);
            setMyPlayerId(getOrCreatePlayerId(id));
            setView("menu");
          }}
          className="mt-10 px-12 py-6 bg-indigo-600 text-white rounded-[2rem] font-bold text-2xl shadow-xl active:scale-95 transition-all"
        >
          Start Playing
        </button>
      </div>
    );
  }

  if (view === "menu") {
    return (
      <div className="min-h-[100dvh] bg-slate-50 flex flex-col">
        <Header {...headerProps} />
        {showSpectatorRecovery && (
          <SeatRecoveryBanner onTakeSeat={handleManualTakeSeat} />
        )}

        <div className="flex-1 overflow-y-auto p-6 pb-24 grid grid-cols-1 gap-4">
          {GAME_REGISTRY.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => {
                playSound("click");
                setView(game.id);
              }}
              className={`${game.cardClass} p-6 rounded-[2.5rem] flex items-center justify-between active:scale-[0.99] transition-transform`}
            >
              <div className="flex flex-col items-start">
                {renderMenuIcon(game.icon, game.iconClass)}
                <span className={game.titleClass}>{game.title}</span>
              </div>
              <ArrowRight />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (view === "hideReveal") {
    const peekabooWinnerText = getPeekabooWinnerLabel(
      roomData.hideReveal,
      roomData.players
    );

    return (
      <div className="min-h-[100dvh] bg-orange-50 flex flex-col">
        <Header {...headerProps} />
        {showSpectatorRecovery && (
          <SeatRecoveryBanner onTakeSeat={handleManualTakeSeat} />
        )}

        <div className="flex-1 p-6 flex flex-col items-center justify-center">
          <h2 className="text-3xl font-black text-orange-600 mb-8 text-center uppercase">
            Find the {roomData.hideReveal?.targetAnimal}!
          </h2>

          <div className="grid grid-cols-2 gap-6 w-full max-w-sm">
            {roomData.hideReveal?.hideSpots?.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={s.revealed || roomData.hideReveal?.gameWon}
                onClick={() => handlePeekClick(s.id)}
                className={`aspect-square rounded-[2rem] text-6xl flex items-center justify-center shadow-xl transition-all ${
                  s.revealed ? "bg-white" : "bg-orange-400 active:scale-95"
                }`}
              >
                {s.revealed
                  ? s.hasAnimal
                    ? roomData.hideReveal.targetAnimal
                    : "💨"
                  : "❓"}
              </button>
            ))}
          </div>
        </div>

        {roomData.hideReveal?.gameWon && (
          <div className="fixed inset-0 z-50 bg-orange-500 flex flex-col items-center justify-center p-6 text-center">
            <div className="text-[8rem] sm:text-[12rem] animate-bounce">
              {roomData.hideReveal.targetAnimal}
            </div>

            <div className="text-white text-2xl font-black mt-4">
              {peekabooWinnerText}
            </div>

            <button
              type="button"
              onClick={resetPeekaboo}
              className="mt-6 px-12 py-6 bg-white text-orange-600 rounded-[2rem] font-black text-2xl shadow-2xl"
            >
              Play Again
            </button>
          </div>
        )}
      </div>
    );
  }

  if (view === "raceTap") {
    const myLabel = myPlayerSlot ? getSeatLabel(myPlayerSlot) : "Waiting";

    return (
      <div className="min-h-[100dvh] bg-green-50 flex flex-col">
        <Header {...headerProps} />
        {showSpectatorRecovery && (
          <SeatRecoveryBanner onTakeSeat={handleManualTakeSeat} />
        )}

        <div className="flex-1 p-5 sm:p-6 flex flex-col gap-5">
          <div className="bg-white rounded-[2rem] p-5 shadow-lg border border-green-100">
            <div className="text-center">
              <h2 className="text-2xl font-black text-green-600">Race Tap</h2>
              <p className="text-sm text-slate-500 mt-1">You are: {myLabel}</p>
            </div>

            <div className="mt-4 flex gap-3">
              {RACE_CHARACTERS.map((emoji) => {
                const isMine = myCharacter === emoji;
                const isOthers = otherCharacter === emoji;

                return (
                  <button
                    key={emoji}
                    type="button"
                    data-testid={`race-char-${emoji}`}
                    onClick={() => handleChooseRaceCharacter(emoji)}
                    disabled={!myPlayerSlot || raceStarted}
                    className={`relative flex-1 rounded-2xl p-4 text-4xl font-bold border-2 transition-all ${
                      isMine
                        ? "bg-green-500 text-white border-green-500 scale-105"
                        : "bg-white border-green-200 active:scale-95"
                    } ${!myPlayerSlot || raceStarted ? "opacity-70" : ""}`}
                  >
                    <span>{emoji}</span>
                    {isMine && (
                      <span className="block text-[11px] font-black mt-1 text-white">
                        You
                      </span>
                    )}
                    {!isMine && isOthers && (
                      <span className="block text-[11px] font-bold mt-1 text-slate-400">
                        {otherPlayerSlot === "player1" ? "P1" : "P2"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-col gap-2 text-sm text-slate-600">
              <div>
                Players joined:{" "}
                {bothPlayersJoined ? "2 / 2" : `${playersCount} / 2 — Waiting for both players`}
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
                disabled={!bothPlayersJoined || !bothCharactersChosen}
                className={`mt-5 w-full py-4 rounded-2xl font-black text-lg ${
                  bothPlayersJoined && bothCharactersChosen
                    ? "bg-green-500 text-white shadow-lg active:scale-[0.98]"
                    : "bg-slate-200 text-slate-400"
                }`}
              >
                Start Race
              </button>
            )}
          </div>

          <div className="flex flex-col justify-around gap-6">
            <div
              data-testid="race-lane-player1"
              data-progress={player1Pos}
              className="relative w-full h-24 bg-white rounded-full border-4 border-green-200 overflow-hidden"
            >
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                P1
              </div>
              <div
                className="absolute top-1/2 -translate-y-1/2 text-6xl transition-all duration-100"
                style={{ left: `${Math.min(player1Pos, 82)}%` }}
              >
                {player1Character}
              </div>
            </div>

            <div
              data-testid="race-lane-player2"
              data-progress={player2Pos}
              className="relative w-full h-24 bg-white rounded-full border-4 border-green-200 overflow-hidden"
            >
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                P2
              </div>
              <div
                className="absolute top-1/2 -translate-y-1/2 text-6xl transition-all duration-100"
                style={{ left: `${Math.min(player2Pos, 82)}%` }}
              >
                {player2Character}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRaceTap}
            disabled={!raceStarted || Boolean(raceWinner) || !myPlayerSlot}
            className={`mt-auto w-full rounded-[2rem] py-8 text-3xl font-black shadow-2xl select-none ${
              raceStarted && !raceWinner && myPlayerSlot
                ? "bg-green-500 text-white active:scale-[0.98]"
                : "bg-slate-200 text-slate-400"
            }`}
          >
            TAP!
          </button>
        </div>

        {raceWinner && (
          <div className="fixed inset-0 z-50 bg-green-600 flex flex-col items-center justify-center p-6 text-center">
            <Trophy className="w-40 h-40 text-yellow-300 animate-bounce" />
            <div className="text-white text-2xl font-black mt-4">
              {raceWinnerLabel}
            </div>
            <button
              type="button"
              onClick={resetRaceTap}
              className="mt-8 px-12 py-6 bg-white text-green-600 rounded-[2rem] font-black text-2xl shadow-2xl"
            >
              Race Again
            </button>
          </div>
        )}
      </div>
    );
  }

  if (view === "tictactoe") {
    const ttt = roomData.tictactoe || createTTTRound();
    const board = Array.isArray(ttt.board) ? ttt.board : Array(9).fill(null);
    const isMyTurn = Boolean(myTTTMark && !ttt.winner && ttt.turn === myTTTMark);

    return (
      <div className="min-h-[100dvh] bg-purple-50 flex flex-col">
        <Header {...headerProps} />
        {showSpectatorRecovery && (
          <SeatRecoveryBanner onTakeSeat={handleManualTakeSeat} />
        )}

        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="mb-4 text-2xl font-black text-purple-600 uppercase italic text-center">
            {ttt.winner
              ? ttt.winner === "Draw"
                ? "It's a Draw!"
                : `${ttt.winner} Wins!`
              : `Player ${ttt.turn}'s Turn`}
          </div>

          <div className="mb-6 text-sm font-bold text-slate-500 text-center">
            {myTTTMark
              ? `You are ${myTTTMark}${
                  ttt.winner
                    ? ""
                    : isMyTurn
                    ? " — Your Turn!"
                    : ` — Waiting for ${ttt.turn}`
                }`
              : "Waiting for player assignment"}
          </div>

          <div className="grid grid-cols-3 gap-3 w-full max-w-sm aspect-square bg-purple-200 p-3 rounded-[2.5rem] shadow-2xl">
            {board.map((cell, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Cell ${i + 1}${cell ? ` ${cell}` : ""}`}
                data-testid={`ttt-cell-${i}`}
                disabled={!isMyTurn || Boolean(cell)}
                onClick={() => handleTTTClick(i)}
                className={`bg-white rounded-2xl flex items-center justify-center text-6xl shadow-sm transition-all duration-300 ${
                  ttt.lastMove === i ? "scale-110 rotate-3" : ""
                } ${isMyTurn && !cell ? "active:scale-95 cursor-pointer" : "cursor-default"}`}
              >
                {cell === "X" && <X className="w-16 h-16 text-red-500 stroke-[4]" />}
                {cell === "O" && <Circle className="w-16 h-16 text-blue-500 stroke-[4]" />}
              </button>
            ))}
          </div>

          {ttt.winner && (
            <button
              type="button"
              onClick={resetTTT}
              className="mt-10 px-10 py-5 bg-purple-600 text-white rounded-[2rem] font-black text-xl shadow-xl active:scale-95"
            >
              New Game
            </button>
          )}
        </div>
      </div>
    );
  }

  if (view === "drawing") {
    return (
      <div className="h-[100dvh] overflow-hidden bg-white flex flex-col overscroll-none">
        <Header {...headerProps} />

        <div className="flex-1 min-h-0 flex flex-col bg-slate-50 overflow-hidden overscroll-none">
          <div
            className="relative flex-1 min-h-0 overflow-hidden overscroll-none"
            style={{ touchAction: "none" }}
          >
            <canvas
              ref={canvasRef}
              data-testid="drawing-canvas"
              className="absolute inset-0 w-full h-full block"
              style={{ touchAction: "none" }}
              onMouseDown={handleDrawStart}
              onMouseMove={handleDrawMove}
              onMouseUp={handleDrawEnd}
              onMouseLeave={handleDrawEnd}
              onTouchStart={handleDrawStart}
              onTouchMove={handleDrawMove}
              onTouchEnd={handleDrawEnd}
              onTouchCancel={handleDrawEnd}
            />
          </div>

          <div className="shrink-0 bg-white border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(0,0,0,0.06)]">
            <div className="flex gap-2 overflow-x-auto pb-2">
              {DRAW_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  onClick={() => {
                    playSound("click");
                    setCurrentColor(c);
                  }}
                  className={`shrink-0 w-11 h-11 rounded-full shadow-md border-2 transition-transform ${
                    currentColor === c ? "scale-110 border-slate-400" : "border-slate-200"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={async () => {
                  playSound("click");
                  await clearDrawing();
                }}
                className="px-5 py-3 bg-red-100 text-red-600 rounded-2xl flex items-center gap-2 shadow-md active:bg-red-200"
              >
                <Eraser className="w-5 h-5" />
                <span className="font-bold">Clear</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === "storyTime") {
    const { story, storyPage: currentPageIndex } = getStoryTimeState(roomData);
    const page = story[currentPageIndex];
    const isLastPage = currentPageIndex === story.length - 1;
    const isDarkPage = Boolean(page.dark);

    return (
      <div
        className={`min-h-[100dvh] flex flex-col transition-colors duration-700 ${page.color}`}
      >
        <Header {...headerProps} />

        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <div className="text-[7rem] sm:text-[10rem] mb-4">{page.emoji}</div>
          <h2
            className={`text-3xl sm:text-4xl font-black leading-tight max-w-2xl ${
              isDarkPage ? "text-white" : "text-slate-800"
            }`}
          >
            {page.text}
          </h2>
          <p
            className={`mt-6 text-xs font-bold uppercase tracking-widest ${
              isDarkPage ? "text-slate-300" : "text-slate-400"
            }`}
          >
            Page {currentPageIndex + 1} of {story.length}
          </p>
        </div>

        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex gap-4">
          <button
            type="button"
            aria-label="Previous page"
            disabled={currentPageIndex === 0}
            onClick={() => handleStoryTimePage(-1)}
            className={`flex-1 py-5 rounded-3xl ${
              currentPageIndex === 0
                ? "bg-white/30 text-slate-300"
                : "bg-white/80 text-slate-700 shadow-md active:scale-95"
            }`}
          >
            <ArrowLeft className="mx-auto w-8 h-8" />
          </button>

          {isLastPage ? (
            <>
              <button
                type="button"
                onClick={handleNewStoryTime}
                className="flex-1 py-5 bg-indigo-600 text-white rounded-3xl font-bold uppercase text-lg shadow-lg active:scale-95"
              >
                New Story
              </button>
              <button
                type="button"
                onClick={handleGoMenu}
                className="flex-1 py-5 bg-green-500 text-white rounded-3xl font-bold uppercase text-lg shadow-lg active:scale-95"
              >
                Done
              </button>
            </>
          ) : (
            <button
              type="button"
              aria-label="Next page"
              onClick={() => handleStoryTimePage(1)}
              className="flex-1 py-5 bg-indigo-600 text-white rounded-3xl shadow-lg active:scale-95"
            >
              <ArrowRight className="mx-auto w-8 h-8" />
            </button>
          )}
        </div>
      </div>
    );
  }

  if (view === "storyBuilder") {
    const sg = roomData?.storyGame || createStoryBuilderRound();
    const isPlayer1 = myPlayerSlot === "player1";
    const isPlayer2 = myPlayerSlot === "player2";

    return (
      <div className="min-h-[100dvh] flex flex-col bg-amber-50 overflow-hidden">
        <Header {...headerProps} />
        {showSpectatorRecovery && (
          <SeatRecoveryBanner onTakeSeat={handleManualTakeSeat} />
        )}

        {/* PHASE 1: PLAYER 1 PICKS HERO */}
        {sg.phase === "p1_hero" && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            {isPlayer1 ? (
              <>
                <h2 className="text-3xl font-black text-amber-700 mb-2">Your Turn!</h2>
                <p className="text-lg text-amber-600 font-bold mb-8">
                  Choose a secret main character:
                </p>
                <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
                  {HERO_OPTIONS.map((item) => (
                    <button
                      key={item.emoji}
                      type="button"
                      onClick={() => handleSelectStoryElement("hero", item.emoji)}
                      className="bg-white border-4 border-amber-200 p-4 rounded-[2rem] shadow-md active:scale-95 transition-transform"
                    >
                      <span className="text-6xl block mb-2">{item.emoji}</span>
                      <span className="font-extrabold text-slate-700">{item.label}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center animate-pulse">
                <span className="text-8xl mb-4">🤫</span>
                <h2 className="text-3xl font-black text-amber-700">
                  Player 1 is Thinking...
                </h2>
                <p className="text-lg text-amber-600 font-bold mt-2">
                  They are choosing a secret main character!
                </p>
              </div>
            )}
          </div>
        )}

        {/* PHASE 2: PLAYER 2 PICKS SETTING */}
        {sg.phase === "p2_setting" && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            {isPlayer2 ? (
              <>
                <h2 className="text-3xl font-black text-amber-700 mb-2">Your Turn!</h2>
                <p className="text-lg text-amber-600 font-bold mb-8">
                  Where does the character travel to?
                </p>
                <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
                  {SETTING_OPTIONS.map((item) => (
                    <button
                      key={item.emoji}
                      type="button"
                      onClick={() => handleSelectStoryElement("setting", item.emoji)}
                      className="bg-white border-4 border-amber-200 p-4 rounded-[2rem] shadow-md active:scale-95 transition-transform"
                    >
                      <span className="text-6xl block mb-2">{item.emoji}</span>
                      <span className="font-extrabold text-slate-700">{item.label}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center animate-pulse">
                <span className="text-8xl mb-4">🌍</span>
                <h2 className="text-3xl font-black text-amber-700">
                  Player 2&apos;s Turn!
                </h2>
                <p className="text-lg text-amber-600 font-bold mt-2">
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
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            {isPlayer1 ? (
              <>
                <h2 className="text-3xl font-black text-amber-700 mb-2">
                  Your Turn Again!
                </h2>
                <p className="text-lg text-amber-600 font-bold mb-8">
                  What unexpected trouble happens?
                </p>
                <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
                  {CONFLICT_OPTIONS.map((item) => (
                    <button
                      key={item.emoji}
                      type="button"
                      onClick={() => handleSelectStoryElement("conflict", item.emoji)}
                      className="bg-white border-4 border-amber-200 p-4 rounded-[2rem] shadow-md active:scale-95 transition-transform"
                    >
                      <span className="text-6xl block mb-2">{item.emoji}</span>
                      <span className="font-extrabold text-slate-700">{item.label}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center animate-pulse">
                <span className="text-8xl mb-4">💥</span>
                <h2 className="text-3xl font-black text-amber-700">
                  Player 1 is wrapping up...
                </h2>
                <p className="text-lg text-amber-600 font-bold mt-2">
                  They are choosing the funny crisis event!
                </p>
              </div>
            )}
          </div>
        )}

        {/* PHASE 4: REVEAL COMPLETE STORY */}
        {sg.phase === "reveal" && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-amber-100 overflow-y-auto">
            <div className="flex gap-3 sm:gap-4 justify-center items-center mb-6">
              <span className="text-5xl sm:text-7xl bg-white p-3 sm:p-4 rounded-3xl shadow-md transform -rotate-6 animate-bounce">
                {sg.heroSelection}
              </span>
              <span className="text-3xl sm:text-4xl text-amber-400">➡️</span>
              <span className="text-5xl sm:text-7xl bg-white p-3 sm:p-4 rounded-3xl shadow-md transform rotate-3">
                {sg.settingSelection}
              </span>
              <span className="text-3xl sm:text-4xl text-amber-400">➡️</span>
              <span className="text-5xl sm:text-7xl bg-white p-3 sm:p-4 rounded-3xl shadow-md transform -rotate-3">
                {sg.conflictSelection}
              </span>
            </div>

            <div className="bg-white rounded-[2.5rem] border-4 border-amber-200 p-6 sm:p-8 shadow-xl max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-800 leading-tight">
                {generatedStoryText}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleResetStoryBuilder}
              className="mt-10 px-12 py-5 bg-indigo-600 text-white font-black text-xl rounded-[2rem] shadow-2xl active:scale-95 transition-transform"
            >
              Build Another Story!
            </button>
          </div>
        )}
      </div>
    );
  }

  return null;
}
