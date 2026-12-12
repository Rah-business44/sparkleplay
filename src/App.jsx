import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { doc, onSnapshot, updateDoc, runTransaction } from "firebase/firestore";
import { signInAnonymously, onAuthStateChanged } from "firebase/auth";
import { auth, db } from "./firebase";
import {
  HEARTBEAT_INTERVAL_MS,
  generateRoomId,
  getOrCreatePlayerId,
  touchLocalTabHeartbeat,
  clearLocalTabHeartbeat,
  getSavedSessionView,
  saveSessionView,
  createStoryTimeRound,
  createStoryBuilderRound,
  createRaceRound,
  createTTTRound,
  createInitialRoomState,
  getMyPlayerSlot,
  resolveSeatClaim
} from "./multiplayer";
import { PreferencesProvider } from "./context/PreferencesContext";
import { playSound } from "./audio/soundEngine";
import Header from "./components/Header";
import SeatRecoveryBanner from "./components/SeatRecoveryBanner";
import LobbyView from "./components/LobbyView";
import GameHubView from "./components/GameHubView";
import RaceTapGame from "./games/RaceTapGame";
import TicTacToeGame from "./games/TicTacToeGame";
import DrawingPadGame from "./games/DrawingPadGame";
import StoryTimeGame from "./games/StoryTimeGame";
import SillyStoryBuilderGame from "./games/SillyStoryBuilderGame";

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

function SparklePlayShell() {
  const [user, setUser] = useState(null);
  const [roomId, setRoomId] = useState(null);
  const [myPlayerId, setMyPlayerId] = useState(null);
  const [view, setView] = useState("lobby");
  const [roomData, setRoomData] = useState({});
  const [roomLoaded, setRoomLoaded] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);

  const roomDataRef = useRef({});
  const seatClaimInFlightRef = useRef(false);

  const roomDocRef = useMemo(
    () => (roomId ? doc(db, "rooms", roomId) : null),
    [roomId]
  );

  useEffect(() => {
    roomDataRef.current = roomData;
  }, [roomData]);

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

  // Keep same-browser local tab heartbeat active so a 2nd tab gets its own seat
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
          if (!data.raceTap) patch.raceTap = createRaceRound();
          if (!data.tictactoe) patch.tictactoe = createTTTRound();
          if (!data.storyGame) patch.storyGame = createStoryBuilderRound();
          if (!data.storyTime) {
            const fallbackStory =
              typeof data.storyIdx === "number"
                ? { storyIdx: data.storyIdx, storyPage: data.storyPage || 0, sparkles: 0 }
                : createStoryTimeRound();
            patch.storyTime = fallbackStory;
            patch.storyIdx = fallbackStory.storyIdx;
            patch.storyPage = fallbackStory.storyPage;
          }
          if (!Array.isArray(data.drawingLines)) patch.drawingLines = [];
          if (!Array.isArray(data.drawingStamps)) patch.drawingStamps = [];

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

  const player1Assigned = Boolean(roomData?.players?.player1);
  const player2Assigned = Boolean(roomData?.players?.player2);
  const playersCount = (player1Assigned ? 1 : 0) + (player2Assigned ? 1 : 0);
  const bothPlayersJoined = player1Assigned && player2Assigned;

  // Claim seat automatically when connected to a loaded room without a seat
  useEffect(() => {
    if (!user || !roomDocRef || !myPlayerId || !roomLoaded) return;

    const needsBackfill =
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
    roomData.raceTap,
    roomData.tictactoe,
    roomData.storyGame,
    roomData.storyTime,
    roomData?.players?.player1,
    roomData?.players?.player2,
    roomData?.players?.seats,
    ensureRoomAndClaimSeat
  ]);

  // Firestore heartbeat for active seated player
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

  const handleCreateRoom = useCallback(() => {
    const id = generateRoomId();
    window.history.pushState({}, "", `?room=${id}`);
    setRoomId(id);
    setMyPlayerId(getOrCreatePlayerId(id));
    setView("menu");
  }, []);

  const handleJoinRoom = useCallback((code) => {
    const cleanId = code.trim().toUpperCase();
    window.history.pushState({}, "", `?room=${cleanId}`);
    setRoomId(cleanId);
    setMyPlayerId(getOrCreatePlayerId(cleanId));
    setView("menu");
  }, []);

  const handleGoMenu = useCallback(() => {
    playSound("click");
    setView("menu");
  }, []);

  const handleShare = useCallback(async () => {
    const shareUrl = window.location.href;
    const showCopied = () => {
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2200);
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
      // Fall through to clipboard copy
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

  if (view === "lobby") {
    return (
      <LobbyView onCreateRoom={handleCreateRoom} onJoinRoom={handleJoinRoom} />
    );
  }

  const showSpectatorRecovery = roomLoaded && !myPlayerSlot && bothPlayersJoined;
  const isDrawingView = view === "drawing";

  return (
    <div
      className={`${
        isDrawingView ? "h-[100dvh] overflow-hidden overscroll-none" : "min-h-[100dvh]"
      } flex flex-col bg-amber-50`}
    >
      <Header
        roomId={roomId}
        myPlayerSlot={myPlayerSlot}
        playersCount={playersCount}
        copyFeedback={copyFeedback}
        onGoMenu={handleGoMenu}
        onShare={handleShare}
      />

      {showSpectatorRecovery && !isDrawingView && (
        <SeatRecoveryBanner onTakeSeat={handleManualTakeSeat} />
      )}

      {view === "menu" && (
        <GameHubView
          myPlayerSlot={myPlayerSlot}
          bothPlayersJoined={bothPlayersJoined}
          onSelectGame={setView}
          onShare={handleShare}
        />
      )}

      {view === "raceTap" && (
        <RaceTapGame
          roomData={roomData}
          roomDocRef={roomDocRef}
          roomDataRef={roomDataRef}
          myPlayerSlot={myPlayerSlot}
          bothPlayersJoined={bothPlayersJoined}
          playersCount={playersCount}
        />
      )}

      {view === "tictactoe" && (
        <TicTacToeGame
          roomData={roomData}
          roomDocRef={roomDocRef}
          myPlayerSlot={myPlayerSlot}
          bothPlayersJoined={bothPlayersJoined}
        />
      )}

      {view === "drawing" && (
        <DrawingPadGame
          roomData={roomData}
          roomDocRef={roomDocRef}
          myPlayerSlot={myPlayerSlot}
        />
      )}

      {view === "storyTime" && (
        <StoryTimeGame
          roomData={roomData}
          roomDocRef={roomDocRef}
          roomDataRef={roomDataRef}
          onGoMenu={handleGoMenu}
        />
      )}

      {view === "storyBuilder" && (
        <SillyStoryBuilderGame
          roomData={roomData}
          roomDocRef={roomDocRef}
          myPlayerSlot={myPlayerSlot}
          bothPlayersJoined={bothPlayersJoined}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <PreferencesProvider>
      <SparklePlayShell />
    </PreferencesProvider>
  );
}
