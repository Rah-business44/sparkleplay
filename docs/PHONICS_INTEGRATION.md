# Puppy's Phonics Adventure — SparklePlay Integration Contract

> **Purpose:** Interface guide for incorporating Codex's **Puppy's Phonics Adventure** handoff package into SparklePlay without recreating phonics content, breaking existing voice recordings, or touching multiplayer core logic.
>
> **Integration Baseline & Readiness Status:**
> - **SparklePlay Approved Baseline:** `baseline-modernized-v1` (tag) / `checkpoint/modernized-baseline` (branch) → commit `8649681` (13/13 physical two-device playtests passed).
> - **Previous Rollback Checkpoint:** `baseline-multiplayer-v1` (tag) / `checkpoint/multiplayer-baseline` (branch) → commit `2eb89f6`.
> - **Awaiting Codex Handoff:** Ready to incorporate Codex's audited package (**30 adventures**, **181 preserved audio recordings**, **10 browser test suites**) on a dedicated integration branch off `baseline-modernized-v1` once the GitHub-accessible handoff is delivered.

---

## 1. Non-Destructive Integration Principles

1. **Preserve All 30 Adventures, 181 Phonics Recordings & Progression:** Do not replace recorded phonics audio clips or educational progression state. Mount existing phonics audio assets under `public/assets/phonics/audio/` (retaining Codex's exact filenames/manifest paths) and play them cleanly via SparklePlay's `soundEngine.playAudioUrl()` (or the phonics package's audio player wired to `usePreferences().sfxEnabled`) so global **Sound Effects** preferences are respected cleanly.
2. **Zero Changes to Seat Assignment or Room Sharing:** Multiplayer identity (`player1` / `player2`), shareable `?room=CODE` URLs, session refresh recovery, and heartbeat reconnection live entirely in [src/multiplayer.js](../src/multiplayer.js) and [src/App.jsx](../src/App.jsx). Phonics receives them via standard props.
3. **Isolated Room State Slice:** Any cooperative or shared phonics state belongs strictly under a dedicated top-level Firestore room slice (e.g., `roomData.phonicsAdventure`), while individual child progression/bookmarks stay in `localStorage` (or an explicit per-profile store) so Firestore documents remain lean and never overwrite other games.

---

## 2. Game Registry Registration (`src/games.js`)

Add a single entry to `GAME_REGISTRY` in [src/games.js](../src/games.js) and remove the placeholder from `UPCOMING_INTEGRATIONS`:

```js
{
  id: "phonicsAdventure",
  title: "Puppy's Phonics Adventure",
  subtitle: "Learn letter sounds and read along with Puppy!",
  badge: "Phonics Learning",
  roomSliceKey: "phonicsAdventure",
  bannerImg: "/assets/phonics/banner.webp",
  mascotImg: "/assets/phonics/puppy_mascot.png",
  accentGradient: "from-amber-400 to-orange-500",
  borderClass: "border-amber-300",
  pillClass: "bg-amber-100 text-amber-800"
}
```

`VALID_GAME_VIEWS` automatically derives from `GAME_REGISTRY`, so `sessionStorage` view restoration on page refresh works automatically once registered.

---

## 3. Component Contract (`src/games/PhonicsAdventureGame.jsx`)

Mount the integrated module inside `src/games/` and route `view === "phonicsAdventure"` in [src/App.jsx](../src/App.jsx).

### Standard Props Passed by `SparklePlayShell`

| Prop | Type | Description |
|---|---|---|
| `roomData` | `object` | Live Firestore room snapshot (`roomData.phonicsAdventure` holds shared session state) |
| `roomDocRef` | `DocumentReference \| null` | Firestore ref to `rooms/{roomId}` for atomic `runTransaction` / `updateDoc` calls |
| `roomDataRef` | `MutableRefObject<object>` | Always-fresh ref for async timers/callbacks |
| `myPlayerSlot` | `"player1" \| "player2" \| null` | Unified player seat (`player1` = host/parent/child 1, `player2` = co-player) |
| `bothPlayersJoined` | `boolean` | `true` when 2 players are seated; phonics should work seamlessly both **solo** (`false`) and **co-play** (`true`) |
| `onGoMenu` | `() => void` | Navigates cleanly back to the SparklePlay Game Hub |

### Recommended Firestore State Slice (`roomData.phonicsAdventure`)

Keep synced fields minimal and authoritative (do NOT sync frame-by-frame animations or audio playback ticks):

```js
export const createPhonicsRound = () => ({
  levelId: "level-1",
  lessonIndex: 0,
  activeWordId: null,
  starsEarned: 0,
  coPlayMode: "together" // "together" | "take_turns"
});
```

### Local Educational Progression Storage

Store persistent child progression locally per device under a dedicated namespace so it survives across different SparklePlay rooms:

```text
localStorage key: sparkleplay:phonics:progress:v1
```

---

## 4. Audio & Accessibility Hooks

### Playing Existing Phonics Recordings ([src/audio/soundEngine.js](../src/audio/soundEngine.js))

```js
import { soundEngine, playSound } from "../audio/soundEngine";

// Play an existing recorded phoneme/word audio file while respecting global SFX toggle:
soundEngine.playAudioUrl("/assets/phonics/audio/phoneme_sh.mp3", { volume: 0.9 });

// Trigger built-in celebratory SFX:
playSound("sparkle");
playSound("win");

// Optional fallback speech synthesis if a dynamic word lacks a recording:
soundEngine.speakText("sun", { rate: 0.85, pitch: 1.05 });
```

### Accessibility & Motion Preferences ([src/context/PreferencesContext.jsx](../src/context/PreferencesContext.jsx))

```js
import { usePreferences } from "../context/PreferencesContext";

const { sfxEnabled, musicEnabled, readAloudEnabled, calmMode } = usePreferences();
```

- When `calmMode === true` (or OS `prefers-reduced-motion: reduce`), disable continuous decorative animations and confetti showers.
- When playing phonics voice recordings, avoid auto-starting loud background music (SparklePlay already keeps background music **OFF** by default).

---

## 5. Shared UI Components Available for Reuse

- [src/components/VictoryModal.jsx](../src/components/VictoryModal.jsx) — Lesson/level completion trophy & star celebration modal.
- [src/components/ParticleLayer.jsx](../src/components/ParticleLayer.jsx) — `ConfettiShower`, `AmbientLayer`, `SparkleBursts`, `createBurst`.
- [src/styles/animations.css](../src/styles/animations.css) — Tactile `.sp-toy-btn`, `.sp-glass-card`, `.sp-animate-pop-in`, `.sp-animate-hop`, `.sp-animate-float`.

---

## 6. Integration Verification Checklist

When Codex's handoff package is merged onto a feature branch:
1. Verify `CI=true npm test -- --watchAll=false` passes (update the `GAME_REGISTRY` expectation in `src/multiplayer.test.js` to include `"phonicsAdventure"`).
2. Verify `CI=true npm run build` passes with zero warnings.
3. Verify solo play (`1/2`) AND 2-player co-play (`2/2`) + refresh recovery + mobile viewport (`390×844`, zero horizontal overflow) + phonics audio file loading (`HTTP 200`, non-zero duration) in Playwright.
