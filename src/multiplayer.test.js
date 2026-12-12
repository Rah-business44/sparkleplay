import {
  getOrCreatePlayerId,
  touchLocalTabHeartbeat,
  clearLocalTabHeartbeat,
  getSavedSessionView,
  saveSessionView,
  getMyPlayerSlot,
  resolveSeatClaim,
  getTTTMarkForSlot,
  getTTTWinner,
  getTTTWinDetails,
  pickBotTTTMove,
  getRaceCharacterForSlot,
  getRacePositionForSlot,
  getRaceWinnerLabel,
  getPeekabooWinnerLabel,
  buildSillyStoryText,
  getStoryTimeState,
  createStoryTimeRound,
  createInitialRoomState,
  simplifyStrokePoints,
  SEAT_STALE_MS
} from "./multiplayer";
import {
  GAME_REGISTRY,
  STORIES,
  RACE_RACERS,
  RACE_TRACKS,
  TTT_THEMES,
  HERO_OPTIONS,
  SETTING_OPTIONS,
  CONFLICT_OPTIONS
} from "./games";

const createMemoryStorage = () => {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
};

describe("Unified Player Identity & Session Persistence", () => {
  test("preserves exact playerId across page refresh in same tab", () => {
    const session = createMemoryStorage();
    const local = createMemoryStorage();

    const first = getOrCreatePlayerId("ROOM1", {
      sessionStorageRef: session,
      localStorageRef: local,
      now: 1000
    });
    const refreshed = getOrCreatePlayerId("ROOM1", {
      sessionStorageRef: session,
      localStorageRef: local,
      now: 2000
    });

    expect(first).toBeTruthy();
    expect(refreshed).toBe(first);
  });

  test("assigns a distinct playerId to a second open tab in the same browser", () => {
    const tab1Session = createMemoryStorage();
    const tab2Session = createMemoryStorage();
    const sharedLocal = createMemoryStorage();

    const p1 = getOrCreatePlayerId("ROOM1", {
      sessionStorageRef: tab1Session,
      localStorageRef: sharedLocal,
      now: 1000
    });
    touchLocalTabHeartbeat(p1, { localStorageRef: sharedLocal, now: 2000 });

    const p2 = getOrCreatePlayerId("ROOM1", {
      sessionStorageRef: tab2Session,
      localStorageRef: sharedLocal,
      now: 3000
    });

    expect(p1).toBeTruthy();
    expect(p2).toBeTruthy();
    expect(p2).not.toBe(p1);
  });

  test("recovers saved playerId when tab was closed and reopened on same device", () => {
    const closedTabSession = createMemoryStorage();
    const reopenedTabSession = createMemoryStorage();
    const sharedLocal = createMemoryStorage();

    const p1 = getOrCreatePlayerId("ROOM1", {
      sessionStorageRef: closedTabSession,
      localStorageRef: sharedLocal,
      now: 1000
    });
    clearLocalTabHeartbeat(p1, { localStorageRef: sharedLocal });

    const recovered = getOrCreatePlayerId("ROOM1", {
      sessionStorageRef: reopenedTabSession,
      localStorageRef: sharedLocal,
      now: 5000
    });

    expect(recovered).toBe(p1);
  });

  test("persists valid game views and ignores removed hideReveal or invalid views", () => {
    const session = createMemoryStorage();
    expect(getSavedSessionView("ROOM1", { sessionStorageRef: session })).toBe("menu");

    saveSessionView("ROOM1", "tictactoe", { sessionStorageRef: session });
    expect(getSavedSessionView("ROOM1", { sessionStorageRef: session })).toBe("tictactoe");

    saveSessionView("ROOM1", "storyTime", { sessionStorageRef: session });
    expect(getSavedSessionView("ROOM1", { sessionStorageRef: session })).toBe("storyTime");

    saveSessionView("ROOM1", "storyBuilder", { sessionStorageRef: session });
    expect(getSavedSessionView("ROOM1", { sessionStorageRef: session })).toBe("storyBuilder");

    // Archived Peekaboo view should not be restored as an active game
    session.setItem("sparkleplay:v2:sessionView:ROOM2", "hideReveal");
    expect(getSavedSessionView("ROOM2", { sessionStorageRef: session })).toBe("menu");
  });
});

describe("Unified Seat Assignment & Reconnection Recovery", () => {
  test("assigns player1 and player2 deterministically and rejects active 3rd player", () => {
    const initial = createInitialRoomState().players;
    const now = 10000;

    const r1 = resolveSeatClaim(initial, "p_one", "uid_1", { now });
    expect(r1.assignedSlot).toBe("player1");
    expect(r1.changed).toBe(true);

    const r2 = resolveSeatClaim(r1.players, "p_two", "uid_2", { now: now + 500 });
    expect(r2.assignedSlot).toBe("player2");
    expect(r2.changed).toBe(true);

    const r1Again = resolveSeatClaim(r2.players, "p_one", "uid_1", { now: now + 1000 });
    expect(r1Again.assignedSlot).toBe("player1");
    expect(r1Again.changed).toBe(false);

    const r3 = resolveSeatClaim(r2.players, "p_three", "uid_3", { now: now + 2000 });
    expect(r3.assignedSlot).toBeNull();
    expect(r3.changed).toBe(false);
  });

  test("reclaims stalest inactive seat after SEAT_STALE_MS", () => {
    const now = 100000;
    const players = {
      player1: "p_old_1",
      player2: "p_active_2",
      seats: {
        player1: { id: "p_old_1", uid: "uid_1", lastSeen: now - SEAT_STALE_MS - 5000 },
        player2: { id: "p_active_2", uid: "uid_2", lastSeen: now - 2000 }
      },
      characters: { player1: "🐰", player2: "🐢" }
    };

    const recovered = resolveSeatClaim(players, "p_new_device", "uid_new", { now });
    expect(recovered.assignedSlot).toBe("player1");
    expect(recovered.players.player1).toBe("p_new_device");
    expect(recovered.players.player2).toBe("p_active_2");
    expect(recovered.players.characters.player1).toBe("🐰");
  });

  test("supports explicit manual seat recovery without clearing game data", () => {
    const now = 50000;
    const players = {
      player1: "p_1",
      player2: "p_2",
      seats: {
        player1: { id: "p_1", uid: "uid_1", lastSeen: now - 1000 },
        player2: { id: "p_2", uid: "uid_2", lastSeen: now - 1000 }
      },
      characters: { player1: "🐰", player2: "🐢" }
    };

    const forced = resolveSeatClaim(players, "p_reclaimed", "uid_3", {
      now,
      forceSlot: "player2"
    });
    expect(forced.assignedSlot).toBe("player2");
    expect(forced.players.player2).toBe("p_reclaimed");
    expect(forced.players.player1).toBe("p_1");
  });

  test("supports legacy Version A room seat fallback and upgrade", () => {
    const legacyPlayers = {
      player1: "legacy_uid_1",
      player2: "legacy_uid_2",
      characters: { legacy_uid_1: "🐰" }
    };

    expect(getMyPlayerSlot(legacyPlayers, "p_new_id", "legacy_uid_1")).toBe("player1");
    expect(getRaceCharacterForSlot(legacyPlayers, "player1")).toBe("🐰");

    const upgraded = resolveSeatClaim(legacyPlayers, "p_new_id", "legacy_uid_1", { now: 5000 });
    expect(upgraded.assignedSlot).toBe("player1");
    expect(upgraded.players.player1).toBe("p_new_id");
    expect(upgraded.players.seats.player1.id).toBe("p_new_id");
  });
});

describe("Modernized Game Logic & Registry Helpers", () => {
  test("removes Peekaboo from active registry while keeping 5 upgraded games", () => {
    const ids = GAME_REGISTRY.map((g) => g.id);
    expect(ids).not.toContain("hideReveal");
    expect(ids).toEqual([
      "raceTap",
      "tictactoe",
      "drawing",
      "storyTime",
      "storyBuilder"
    ]);
    expect(RACE_RACERS.length).toBeGreaterThanOrEqual(6);
    expect(RACE_TRACKS.length).toBe(3);
    expect(TTT_THEMES.length).toBe(3);
  });

  test("maps Tic Tac Toe marks, computes winning line, and picks valid solo bot moves", () => {
    expect(getTTTMarkForSlot("player1")).toBe("X");
    expect(getTTTMarkForSlot("player2")).toBe("O");
    expect(getTTTMarkForSlot(null)).toBeNull();

    expect(getTTTWinner(["X", "X", "X", null, "O", "O", null, null, null])).toBe("X");
    expect(getTTTWinDetails(["O", null, "X", "X", "O", null, "X", null, "O"])).toEqual({
      winner: "O",
      line: [0, 4, 8]
    });
    expect(getTTTWinner(["X", "O", "X", "X", "O", "O", "O", "X", "X"])).toBe("Draw");

    // Bot takes immediate winning square
    const botWinMove = pickBotTTTMove(["O", "O", null, "X", "X", null, null, null, null], "O");
    expect(botWinMove).toBe(2);
  });

  test("resolves Race Tap characters, positions, and winners by unified slot", () => {
    const players = {
      player1: "p1",
      player2: "p2",
      characters: { player1: "🐰", player2: "🐢" }
    };
    const raceTap = {
      racePositions: { player1: 42, player2: 100 },
      winner: "player2",
      started: true
    };

    expect(getRaceCharacterForSlot(players, "player1")).toBe("🐰");
    expect(getRaceCharacterForSlot(players, "player2")).toBe("🐢");
    expect(getRacePositionForSlot(raceTap, players, "player1")).toBe(42);
    expect(getRacePositionForSlot(raceTap, players, "player2")).toBe(100);
    expect(getRaceWinnerLabel(raceTap, players)).toBe("Player 2 Wins!");
  });

  test("preserves all 12 original Silly Story Builder options plus new additions & surprise twist", () => {
    expect(HERO_OPTIONS.map((h) => h.emoji)).toEqual(
      expect.arrayContaining(["💩", "🦧", "🦖", "🧦"])
    );
    expect(SETTING_OPTIONS.map((s) => s.emoji)).toEqual(
      expect.arrayContaining(["🛀", "🛸", "🚽", "🍕"])
    );
    expect(CONFLICT_OPTIONS.map((c) => c.emoji)).toEqual(
      expect.arrayContaining(["🌋", "🪐", "💨", "🕺"])
    );

    const story = buildSillyStoryText({
      phase: "reveal",
      heroSelection: "🦖",
      settingSelection: "🍕",
      conflictSelection: "🌋",
      twistIdx: 0
    });
    expect(story).toContain("Baby T-Rex");
    expect(story).toContain("giant flying pepperoni pizza");
    expect(story).toContain("hot, buttery popcorn");
    expect(story).toContain("giggling ducks");
  });

  test("Story Time chooses a different story when excluding current index and clamps pages", () => {
    for (let i = 0; i < STORIES.length; i += 1) {
      const next = createStoryTimeRound(i);
      expect(next.storyIdx).not.toBe(i);
      expect(next.storyPage).toBe(0);
    }

    const clamped = getStoryTimeState({ storyTime: { storyIdx: 0, storyPage: 99 } });
    expect(clamped.storyPage).toBe(STORIES[0].pages.length - 1);
  });

  test("compresses drawing stroke points cleanly for lean Firestore storage", () => {
    const dense = [
      { x: 10.1234, y: 20.5678 },
      { x: 10.15, y: 20.58 },
      { x: 10.18, y: 20.59 },
      { x: 15.678, y: 28.912 }
    ];
    const simplified = simplifyStrokePoints(dense);
    expect(simplified.length).toBe(2);
    expect(simplified[0]).toEqual({ x: 10.1, y: 20.6 });
    expect(simplified[1]).toEqual({ x: 15.7, y: 28.9 });
  });

  test("preserves archived Peekaboo winner helper for historical compatibility", () => {
    const players = { player1: "p1", player2: "p2" };
    expect(
      getPeekabooWinnerLabel({ gameWon: true, winnerSlot: "player1" }, players)
    ).toBe("Player 1 found it!");
  });
});
