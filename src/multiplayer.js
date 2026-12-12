import {
  STORIES,
  HERO_OPTIONS,
  SETTING_OPTIONS,
  CONFLICT_OPTIONS,
  SILLY_SURPRISE_TWISTS,
  PEEKABOO_ANIMALS,
  RACE_RACERS,
  VALID_GAME_VIEWS
} from "./games";

export const PLAYER_SLOTS = ["player1", "player2"];
export const LOCAL_TAB_ACTIVE_MS = 6000;
export const HEARTBEAT_INTERVAL_MS = 15000;
export const SEAT_STALE_MS = 45000;

const getRandomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];

export const generateRoomId = () =>
  Math.random().toString(36).substring(2, 7).toUpperCase();

export const generatePlayerId = () =>
  `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;

const sessionPlayerKey = (roomId) => `sparkleplay:v2:sessionPlayer:${roomId}`;
const localRoomPlayerKey = (roomId) => `sparkleplay:v2:roomPlayer:${roomId}`;
const activeTabKey = (playerId) => `sparkleplay:v2:activeTab:${playerId}`;
const sessionViewKey = (roomId) => `sparkleplay:v2:sessionView:${roomId}`;

const safeGet = (storage, key) => {
  try {
    return storage ? storage.getItem(key) : null;
  } catch {
    return null;
  }
};

const safeSet = (storage, key, value) => {
  try {
    if (storage) storage.setItem(key, value);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
};

const safeRemove = (storage, key) => {
  try {
    if (storage) storage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
};

/**
 * Resolves a stable playerId for a given room:
 * 1. Page refresh in the same tab reuses sessionStorage (guaranteed exact seat retention).
 * 2. Reopening a closed tab on the same device reuses localStorage if no active tab holds it.
 * 3. Opening a second tab in the same browser detects the first tab's active heartbeat
 *    and creates a distinct playerId so two tabs can play independently.
 */
export const getOrCreatePlayerId = (
  roomId,
  {
    sessionStorageRef = typeof window !== "undefined" ? window.sessionStorage : null,
    localStorageRef = typeof window !== "undefined" ? window.localStorage : null,
    now = Date.now()
  } = {}
) => {
  if (!roomId) return null;

  const sKey = sessionPlayerKey(roomId);
  const existingSessionId = safeGet(sessionStorageRef, sKey);
  if (existingSessionId) {
    safeSet(localStorageRef, activeTabKey(existingSessionId), String(now));
    return existingSessionId;
  }

  const lKey = localRoomPlayerKey(roomId);
  const savedLocalId = safeGet(localStorageRef, lKey);
  if (savedLocalId) {
    const rawActive = safeGet(localStorageRef, activeTabKey(savedLocalId));
    const lastActive = rawActive ? Number(rawActive) : 0;
    const heldByAnotherOpenTab = lastActive > 0 && now - lastActive <= LOCAL_TAB_ACTIVE_MS;

    if (!heldByAnotherOpenTab) {
      safeSet(sessionStorageRef, sKey, savedLocalId);
      safeSet(localStorageRef, activeTabKey(savedLocalId), String(now));
      return savedLocalId;
    }
  }

  const newId = generatePlayerId();
  safeSet(sessionStorageRef, sKey, newId);
  if (!savedLocalId) {
    safeSet(localStorageRef, lKey, newId);
  }
  safeSet(localStorageRef, activeTabKey(newId), String(now));
  return newId;
};

export const touchLocalTabHeartbeat = (
  playerId,
  {
    localStorageRef = typeof window !== "undefined" ? window.localStorage : null,
    now = Date.now()
  } = {}
) => {
  if (!playerId) return;
  safeSet(localStorageRef, activeTabKey(playerId), String(now));
};

export const clearLocalTabHeartbeat = (
  playerId,
  {
    localStorageRef = typeof window !== "undefined" ? window.localStorage : null
  } = {}
) => {
  if (!playerId) return;
  safeRemove(localStorageRef, activeTabKey(playerId));
};

export const getSavedSessionView = (
  roomId,
  {
    sessionStorageRef = typeof window !== "undefined" ? window.sessionStorage : null
  } = {}
) => {
  if (!roomId) return "menu";
  const saved = safeGet(sessionStorageRef, sessionViewKey(roomId));
  if (saved === "menu" || VALID_GAME_VIEWS.has(saved)) {
    return saved;
  }
  return "menu";
};

export const saveSessionView = (
  roomId,
  view,
  {
    sessionStorageRef = typeof window !== "undefined" ? window.sessionStorage : null
  } = {}
) => {
  if (!roomId) return;
  if (view === "menu" || VALID_GAME_VIEWS.has(view)) {
    safeSet(sessionStorageRef, sessionViewKey(roomId), view);
  }
};

// --- STATE FACTORIES ---

export const createPeekabooRound = () => {
  const targetAnimal = getRandomItem(PEEKABOO_ANIMALS);
  const spots = Array.from({ length: 6 }, (_, i) => ({
    id: i,
    hasAnimal: false,
    revealed: false
  }));
  spots[Math.floor(Math.random() * spots.length)].hasAnimal = true;

  return {
    hideSpots: spots,
    targetAnimal,
    gameWon: false,
    winnerSlot: null,
    winnerUid: null
  };
};

export const createStoryTimeRound = (excludeIdx = null) => {
  let storyIdx = Math.floor(Math.random() * STORIES.length);
  if (
    STORIES.length > 1 &&
    excludeIdx !== null &&
    excludeIdx !== undefined &&
    storyIdx === excludeIdx
  ) {
    storyIdx = (storyIdx + 1 + Math.floor(Math.random() * (STORIES.length - 1))) % STORIES.length;
  }
  return {
    storyIdx,
    storyPage: 0,
    sparkles: 0
  };
};

export const createStoryBuilderRound = () => ({
  heroSelection: "",
  settingSelection: "",
  conflictSelection: "",
  twistIdx: Math.floor(Math.random() * SILLY_SURPRISE_TWISTS.length),
  phase: "p1_hero"
});

export const createRaceBoostZones = () => {
  // Deterministic boost spots along the track (percentage milestones)
  const firstBoost = 24 + Math.floor(Math.random() * 14);
  const secondBoost = 58 + Math.floor(Math.random() * 16);
  return [
    { pos: firstBoost, type: "star", bonus: 7 },
    { pos: secondBoost, type: "rainbow", bonus: 8 }
  ];
};

export const createRaceRound = (trackId = "meadow", scores = { player1: 0, player2: 0 }) => ({
  roundId: Date.now(),
  trackId,
  boostZones: createRaceBoostZones(),
  racePositions: {
    player1: 0,
    player2: 0
  },
  scores: {
    player1: scores?.player1 || 0,
    player2: scores?.player2 || 0
  },
  winner: null,
  started: false
});

export const createTTTRound = (
  themeId = "meadow",
  scores = { X: 0, O: 0, Draw: 0 }
) => ({
  board: Array(9).fill(null),
  turn: "X",
  winner: null,
  lastMove: null,
  themeId,
  scores: {
    X: scores?.X || 0,
    O: scores?.O || 0,
    Draw: scores?.Draw || 0
  }
});

export const createInitialRoomState = () => {
  const storyTime = createStoryTimeRound();
  return {
    players: {
      player1: null,
      player2: null,
      seats: {
        player1: null,
        player2: null
      },
      characters: {
        player1: null,
        player2: null
      }
    },
    drawingLines: [],
    drawingStamps: [],
    drawingTemplate: "blank",
    drawingPromptIdx: 0,
    raceTap: createRaceRound(),
    tictactoe: createTTTRound(),
    storyTime,
    storyIdx: storyTime.storyIdx,
    storyPage: storyTime.storyPage,
    storyGame: createStoryBuilderRound()
  };
};

// --- UNIFIED SEAT RESOLUTION ---

export const getMyPlayerSlot = (players, myPlayerId, myAuthUid = null) => {
  if (!players) return null;

  if (myPlayerId) {
    if (players.player1 === myPlayerId || players.seats?.player1?.id === myPlayerId) {
      return "player1";
    }
    if (players.player2 === myPlayerId || players.seats?.player2?.id === myPlayerId) {
      return "player2";
    }
  }

  // Legacy room fallback (rooms created before seat metadata existed)
  if (myAuthUid) {
    if (!players.seats?.player1 && players.player1 === myAuthUid) {
      return "player1";
    }
    if (!players.seats?.player2 && players.player2 === myAuthUid) {
      return "player2";
    }
  }

  return null;
};

export const getOtherPlayerSlot = (slot) =>
  slot === "player1" ? "player2" : slot === "player2" ? "player1" : null;

export const getSeatLabel = (slot) =>
  slot === "player1" ? "Player 1" : slot === "player2" ? "Player 2" : "Spectator";

export const isSeatStale = (players, slot, now = Date.now(), staleMs = SEAT_STALE_MS) => {
  if (!players?.[slot]) return true;
  const seatMeta = players?.seats?.[slot];
  if (!seatMeta || typeof seatMeta.lastSeen !== "number") {
    return true;
  }
  return now - seatMeta.lastSeen > staleMs;
};

/**
 * Pure seat-claim calculation used inside Firestore transactions.
 * Guarantees deterministic single-source-of-truth assignment across all games.
 */
export const resolveSeatClaim = (
  existingPlayers,
  myPlayerId,
  myAuthUid,
  { now = Date.now(), staleMs = SEAT_STALE_MS, forceSlot = null } = {}
) => {
  const players = {
    player1: existingPlayers?.player1 || null,
    player2: existingPlayers?.player2 || null,
    seats: {
      player1: existingPlayers?.seats?.player1 || null,
      player2: existingPlayers?.seats?.player2 || null
    },
    characters: {
      ...(existingPlayers?.characters || {})
    }
  };

  if (!myPlayerId) {
    return { players, assignedSlot: null, changed: false };
  }

  if (forceSlot === "player1" || forceSlot === "player2") {
    const otherSlot = getOtherPlayerSlot(forceSlot);
    if (players[otherSlot] === myPlayerId) {
      players[otherSlot] = null;
      players.seats[otherSlot] = null;
    }
    players[forceSlot] = myPlayerId;
    players.seats[forceSlot] = {
      id: myPlayerId,
      uid: myAuthUid || null,
      lastSeen: now
    };
    return { players, assignedSlot: forceSlot, changed: true };
  }

  const existingSlot = getMyPlayerSlot(players, myPlayerId, myAuthUid);
  if (existingSlot) {
    const currentSeat = players.seats[existingSlot];
    const needsUpgrade =
      players[existingSlot] !== myPlayerId ||
      !currentSeat ||
      currentSeat.id !== myPlayerId ||
      currentSeat.uid !== (myAuthUid || null);

    if (needsUpgrade) {
      players[existingSlot] = myPlayerId;
      players.seats[existingSlot] = {
        id: myPlayerId,
        uid: myAuthUid || null,
        lastSeen: now
      };
      return { players, assignedSlot: existingSlot, changed: true };
    }

    return { players, assignedSlot: existingSlot, changed: false };
  }

  for (const slot of PLAYER_SLOTS) {
    if (!players[slot]) {
      players[slot] = myPlayerId;
      players.seats[slot] = {
        id: myPlayerId,
        uid: myAuthUid || null,
        lastSeen: now
      };
      return { players, assignedSlot: slot, changed: true };
    }
  }

  const staleSlots = PLAYER_SLOTS.filter((slot) =>
    isSeatStale(players, slot, now, staleMs)
  );
  if (staleSlots.length > 0) {
    staleSlots.sort((a, b) => {
      const aTime = players.seats?.[a]?.lastSeen ?? 0;
      const bTime = players.seats?.[b]?.lastSeen ?? 0;
      return aTime - bTime;
    });
    const reclaimedSlot = staleSlots[0];
    players[reclaimedSlot] = myPlayerId;
    players.seats[reclaimedSlot] = {
      id: myPlayerId,
      uid: myAuthUid || null,
      lastSeen: now
    };
    return { players, assignedSlot: reclaimedSlot, changed: true };
  }

  return { players, assignedSlot: null, changed: false };
};

// --- GAME LOGIC HELPERS ---

export const TTT_WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

export const getTTTMarkForSlot = (slot) =>
  slot === "player1" ? "X" : slot === "player2" ? "O" : null;

export const getTTTWinDetails = (board) => {
  if (!Array.isArray(board) || board.length < 9) {
    return { winner: null, line: null };
  }
  for (const line of TTT_WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return {
    winner: board.every((cell) => Boolean(cell)) ? "Draw" : null,
    line: null
  };
};

export const getTTTWinner = (board) => getTTTWinDetails(board).winner;

/**
 * Playful kid-friendly solo bot for Tic Tac Toe:
 * Wins when obvious, blocks most threats, otherwise picks a fun open tile so kids can win too!
 */
export const pickBotTTTMove = (board, botMark = "O") => {
  if (!Array.isArray(board)) return null;
  const open = board
    .map((val, idx) => (val ? null : idx))
    .filter((idx) => idx !== null);
  if (open.length === 0) return null;

  const humanMark = botMark === "O" ? "X" : "O";

  // 1. Take immediate win if available
  for (const idx of open) {
    const copy = [...board];
    copy[idx] = botMark;
    if (getTTTWinner(copy) === botMark) return idx;
  }

  // 2. Block immediate human win ~75% of the time (challenging yet beatable for young kids!)
  if (Math.random() < 0.75) {
    for (const idx of open) {
      const copy = [...board];
      copy[idx] = humanMark;
      if (getTTTWinner(copy) === humanMark) return idx;
    }
  }

  // 3. Prefer center occasionally or pick random open square
  if (open.includes(4) && Math.random() < 0.5) return 4;
  return open[Math.floor(Math.random() * open.length)];
};

export const getRaceCharacterForSlot = (players, slot) => {
  if (!players || !slot) return null;
  const chars = players.characters || {};
  if (chars[slot]) return chars[slot];
  const legacyKey = players[slot];
  if (legacyKey && chars[legacyKey]) return chars[legacyKey];
  return null;
};

export const getRacerObject = (emojiOrId) => {
  if (!emojiOrId) return null;
  return (
    RACE_RACERS.find((r) => r.emoji === emojiOrId || r.id === emojiOrId) ||
    RACE_RACERS[0]
  );
};

export const getRacePositionForSlot = (raceTap, players, slot) => {
  if (!raceTap || !slot) return 0;
  const positions = raceTap.racePositions || {};
  if (typeof positions[slot] === "number") return positions[slot];
  const legacyKey = players?.[slot];
  if (legacyKey && typeof positions[legacyKey] === "number") {
    return positions[legacyKey];
  }
  return 0;
};

export const getRaceWinnerLabel = (raceTap, players) => {
  const winner = raceTap?.winner;
  if (!winner) return null;
  if (winner === "bot") return "Turbo Bot Wins!";
  if (winner === "player1" || (players?.player1 && winner === players.player1)) {
    return "Player 1 Wins!";
  }
  if (winner === "player2" || (players?.player2 && winner === players.player2)) {
    return "Player 2 Wins!";
  }
  return "Winner!";
};

export const getPeekabooWinnerLabel = (hideReveal, players) => {
  if (!hideReveal?.gameWon) return null;
  if (
    hideReveal.winnerSlot === "player1" ||
    (hideReveal.winnerUid && players?.player1 && hideReveal.winnerUid === players.player1)
  ) {
    return "Player 1 found it!";
  }
  if (
    hideReveal.winnerSlot === "player2" ||
    (hideReveal.winnerUid && players?.player2 && hideReveal.winnerUid === players.player2)
  ) {
    return "Player 2 found it!";
  }
  return "We found it!";
};

export const buildSillyStoryText = (storyGame) => {
  if (!storyGame || storyGame.phase !== "reveal") return "";

  const heroObj = HERO_OPTIONS.find(
    (h) => h.emoji === storyGame.heroSelection || h.id === storyGame.heroSelection
  );
  const settingObj = SETTING_OPTIONS.find(
    (s) => s.emoji === storyGame.settingSelection || s.id === storyGame.settingSelection
  );
  const conflictObj = CONFLICT_OPTIONS.find(
    (c) => c.emoji === storyGame.conflictSelection || c.id === storyGame.conflictSelection
  );

  const base = `Once upon a time, a silly ${heroObj?.label || "Hero"} discovered a grand gateway. Instantly, our character zoomed ${settingObj?.text || "somewhere wild"}. Suddenly, ${conflictObj?.text || "everything turned topsy-turvy!"}`;

  const twist =
    typeof storyGame.twistIdx === "number" && SILLY_SURPRISE_TWISTS[storyGame.twistIdx]
      ? ` ${SILLY_SURPRISE_TWISTS[storyGame.twistIdx]}`
      : "";

  return `${base}${twist}`;
};

export const getStoryTimeState = (roomData) => {
  const rawIdx = roomData?.storyTime?.storyIdx ?? roomData?.storyIdx ?? 0;
  const storyIdx = rawIdx >= 0 && rawIdx < STORIES.length ? rawIdx : 0;
  const storyObj = STORIES[storyIdx] || STORIES[0];
  const pages = storyObj.pages || [];
  const rawPage = roomData?.storyTime?.storyPage ?? roomData?.storyPage ?? 0;
  const storyPage = Math.max(0, Math.min(rawPage, Math.max(0, pages.length - 1)));
  const sparkles = roomData?.storyTime?.sparkles || 0;
  return { storyIdx, storyPage, story: pages, storyObj, sparkles };
};

/**
 * Compresses drawing stroke coordinates to 1-decimal percentage precision and drops
 * redundant closely spaced points to keep Firestore room documents compact and fast.
 */
export const simplifyStrokePoints = (points, minDist = 0.45) => {
  if (!Array.isArray(points) || points.length === 0) return [];
  const round1 = (n) => Math.round(n * 10) / 10;
  const out = [{ x: round1(points[0].x), y: round1(points[0].y) }];

  for (let i = 1; i < points.length; i += 1) {
    const prev = out[out.length - 1];
    const rx = round1(points[i].x);
    const ry = round1(points[i].y);
    const dx = rx - prev.x;
    const dy = ry - prev.y;
    if (i === points.length - 1 || dx * dx + dy * dy >= minDist * minDist) {
      out.push({ x: rx, y: ry });
    }
  }

  if (out.length === 1) {
    out.push({ x: round1(out[0].x + 0.1), y: round1(out[0].y + 0.1) });
  }
  return out;
};
