# SparklePlay Modernization Plan

> **Status:** Completed, Physically Verified (13/13 two-device playtests passed), and Approved as the new SparklePlay baseline. Ready for Phase 4 (**Puppy's Phonics Adventure** integration handoff from Codex).
> **Approved Modernized Baseline:** Commit `8649681`
> - Git Tag: `baseline-modernized-v1` → `8649681`
> - Checkpoint Branch: `checkpoint/modernized-baseline` → `8649681`
>
> **Preserved Earlier Multiplayer Rollback Point:** Commit `2eb89f6`
> - Git Tag: `baseline-multiplayer-v1` → `2eb89f6`
> - Preservation Branch: `checkpoint/multiplayer-baseline` → `2eb89f6`
> - Tested PR Branch: `fix/sparkleplay-multiplayer` (PR #1) → `2eb89f6`
> - Production (`main`): Untouched (`37a90d3` live on `sparkleplay.vercel.app`)
>
> **Active Development Branch:** `feat/sparkleplay-modernization` (PR #2)

---

## 1. Vision & Creative Direction

Transform SparklePlay from a functional prototype of emoji-and-card mini-games into a **magical, storybook-quality children's co-play and learning world** — crafted for parents, grandparents, siblings, and kids playing together across phones, tablets, and computers.

### Core Aesthetic Pillars ("Storybook Meadow & Starlight Workshop")
- **Tactile Picture-Book Illustration Style:** Soft gouache / modern animated picture-book art (warm sunlit skies, rolling hills, floating clouds, cozy wooden signposts, glowing fireflies, friendly expressive animal mascots with big eyes and rounded silhouettes).
- **Alive Without Video:** Layered parallax/floating CSS & Canvas animations (drifting clouds, bobbing sparkles, breathing/blinking mascots, dust puffs, water ripples, confetti cannons, springy button squishes, animated win ribbons) — silky smooth at 60fps on mobile devices with zero heavy video downloads.
- **Typography & Tactile UI:** Rounded, highly legible kid-friendly display typography (`Fredoka` for playful titles/buttons + `Nunito` for readable story/UI copy, with rounded system fallbacks) and chunky "toy-like" 3D-beveled tactile buttons (`border-b-4` pressable depth, gentle spring bounce on tap, generous ≥ 56px hit targets).
- **Emotional Feedback & Rewards:** Every tap, move, turn, and win rewards children with synchronized micro-celebrations — particle bursts, hopping mascots, musical chimes, star badges, and upbeat celebration screens.
- **Calm, Accessible, Kid-Safe Defaults:**
  - Zero ads, zero tracking popups, zero paid services, zero external login barriers in production.
  - Global **Audio Controls** in the header (Sound Effects toggle, Background Music toggle, gentle default volume, optional Read-Aloud narration toggle in Story games).
  - Full **Reduced Motion** support (`prefers-reduced-motion: reduce` + an optional in-app "Calm Mode" toggle that disables continuous background motion and particle showers).
  - High-contrast text, clear turn banners, icon+label pairing (friendly for pre-readers), and responsive layouts tested across mobile portrait (`390×844`), tablet (`768×1024`), and desktop (`1280×800`).

---

## 2. Preserving the Multiplayer Bedrock & Firebase Efficiency

All eight verified multiplayer behaviors from commit `2eb89f6` are **non-negotiable invariants**:
1. Room creation (`?room=CODE`) & native/clipboard room sharing.
2. Independent player identities (`player1` / `player2`) across separate devices AND same-browser tabs.
3. Unified transactional seat assignment and reconnection (page refresh, close/reopen tab, 45s stale seat reclaim, 1-tap manual seat recovery).
4. Real-time state synchronization across all games.
5. No menu-entry resets on story games.
6. Automated verification via Jest unit tests + isolated Playwright 2-context E2E tests against local Firebase emulators (never touching live Firebase data or security rules).

### Strict Sync Boundary (Firebase Cost & Performance Rule)
- **Synchronized in Firestore (Low-Frequency Authoritative State ONLY):**
  - Room seats & 15s heartbeats (`players`),
  - Game turn state, board cells, character choices, race positions (throttled ~100ms while actively tapping), completed drawing strokes/stamps, story page/index, story builder selections, optional lightweight celebration/emote triggers (e.g., `{ type: "cheer", by: "player1", ts }` throttled to ≥ 1s).
- **Strictly Client-Local (NEVER synced frame-by-frame to Firestore):**
  - Background cloud/star/firefly animations, mascot idle bounce/blink/run cycles, confetti & sparkle particle physics, button spring animations, canvas hover/live-preview brush effects, background music loops, and local SFX playback.
- **Firestore Document Size Guardrails:**
  - Keep room documents well below Firestore's 1 MiB limit by simplifying/quantizing drawing stroke points (2-decimal percentage rounding + minimum point distance threshold) and capping stored strokes/stamps with graceful oldest-trim or clear prompts.

---

## 3. Peekaboo Removal & Historical Preservation

- **Remove from Active Menu:** Remove `hideReveal` ("Peekaboo Game") from `GAME_REGISTRY` so it no longer appears on the modernized Home/Game Hub screen.
- **Preserve Historical Source:**
  - Archive the complete Peekaboo view, logic, and constants in `src/legacy/PeekabooArchive.jsx` with a clear header comment referencing baseline commit `2eb89f6` and tag `baseline-multiplayer-v1`.
  - Retain passive backward-compatibility tolerance in room initialization so opening any older room document containing a `hideReveal` field never causes errors.

---

## 4. Game-by-Game Modernization Plan

### 4.1 Home Screen (Lobby) & Game Hub (Menu) — "SparklePlay World"
- **Lobby (Entry Screen):**
  - Replace the plain white screen with a full-bleed **illustrated magical sky & meadow welcome scene** (layered sunlit sky gradient, drifting illustrated clouds, twinkling stars, gently bouncing SparklePlay mascot/logo crest).
  - Add an optional friendly **"Join a Room"** 5-letter code input alongside the big tactile **"Start Playing"** button (so families on TV/tablet/phone can either tap a shared link OR type a short 5-letter room code!).
  - Include quick audio preference pill (Sound On/Off) right from entry.
- **Modernized Header Bar:**
  - Compact glassmorphic/storybook top bar showing:
    - Home/Hub button,
    - SparklePlay badge + Room code pill + live player avatars (`P1` / `P2` glowing connected dots),
    - Quick **Audio Settings** popover (SFX toggle, Music toggle, Calm/Reduced Motion toggle),
    - Enhanced **Share Room** button (Web Share API + clipboard copy + clear visual toast `"Room link copied!"`).
- **Game Hub (Active Games Selection):**
  - Animated meadow/storybook sky backdrop with soft floating sparkles.
  - Responsive 1-column (mobile) / 2-column (tablet & desktop) **illustrated game portal cards** — each card features custom artwork, a playful animated mascot thumbnail, a 1-line kid-friendly subtitle, and a gentle hover/tap spring bounce:
    1. **Race Tap** — *"Tap fast and zoom to the finish!"*
    2. **Tic Tac Toe** — *"Line up three magical pals!"*
    3. **Drawing Pad** — *"Paint, stamp, and sparkle together!"*
    4. **Story Time** — *"Read cozy illustrated adventures!"*
    5. **Silly Story Builder** — *"Mix wacky heroes and surprises!"*
  - A subtle, non-intrusive **"Coming Soon"** teaser card slot (toggleable in config) illustrating the modular slot prepared for **Puppy's Phonics Adventure** without implementing the game yet.

---

### 4.2 Race Tap — "Meadow Dash Championship"
- **Visual & Environment Upgrade:**
  - Replace the plain white capsule tracks with a vibrant **illustrated multi-lane countryside race track**: sunny sky with drifting clouds, cheering crowd/trees along the top edge, lush grass lanes with distance markers (25%, 50%, 75%), and a bold checkered **Finish Gate** with waving flags!
  - **Expanded Original Cartoon Racers (Transparent-Background Illustrated Sprites):**
    - Upgrade from 2 emojis (`🐰`, `🐢`) to **4–6 original cartoon animal racers** (e.g., **Hoppy Bunny**, **Turbo Turtle**, **Dash Fox**, **Bouncy Panda** — preserving Bunny & Turtle as the iconic first two choices!).
    - Players can still independently pick or switch any racer before `Start Race` (no auto-assignment!).
- **Gameplay & Animation Upgrade:**
  - **Animated `3… 2… 1… GO!` Countdown** when `Start Race` is tapped (local visual + audio countdown synchronized cleanly via a single `raceTap.startAt` timestamp or instant start).
  - **Dynamic Racer Motion:** Characters bob/hop faster as the player taps, tilt forward when sprinting, leave **puffs of grass/sparkle dust particles** behind them, and show a live mini progress bar + speed burst glow on rapid taps!
  - **Tactile Mega-Tap Pad:** Big chunky glowing green/gold pad with ripple rings and floating `+1` / star pops on every tap (fully multi-touch/rapid-tap friendly with zero accidental zoom on mobile).
  - **Celebration & Rewards:** Winner crosses the checkered ribbon → animated confetti shower, jumping winner mascot holding a gleaming illustrated trophy, celebratory fanfare chime, and round win counter (`P1 Wins` / `P2 Wins` in the current room session) plus `Race Again`.

---

### 4.3 Tic Tac Toe — "Enchanted Garden Grid"
- **Visual & Environment Upgrade:**
  - Transform the flat purple grid into a **cozy enchanted treehouse / garden stone board** with soft pastel meadow atmosphere, rounded wooden/stone tile frames, and glowing hover/active highlights.
  - **Playful Custom Token Themes (Backward-Compatible with `"X"` / `"O"`):**
    - Keep authoritative Firestore board values strictly `"X"` and `"O"` (100% compatible with existing tests and logic), while rendering adorable illustrated tokens paired with clear `X`/`O` badges so kids get charm AND unmistakable clarity — e.g., **Ruby Star / Red Fox (`X`)** vs **Sapphire Moon / Blue Owl (`O`)** (with an optional theme switcher or crisp classic X/O styling inside illustrated badges!).
- **Gameplay & Animation Upgrade:**
  - **Pop-in Placement Animation:** Newly placed marks bounce/pop into their tile with a tiny burst of colored stars and a playful wooden marimba pop sound.
  - **Animated Winning Line:** When 3-in-a-row occurs, draw a glowing animated rainbow/gold strike-through line across the exact 3 winning tiles (`getTTTWinLine(board)`), make the 3 winning tiles dance/pulse, launch confetti, and play a joyful victory chime!
  - **Session Scoreboard:** Clean pill scoreboard above the board (`X: 2 | Ties: 1 | O: 1`) tracked in `tictactoe.scores` without ever resetting seats on `New Game`.
  - **Clear Turn Cue:** Animated glowing turn pill (`Your Turn!` with pulsing icon vs `Waiting for Player 2…`) so young kids immediately know when it's their turn.

---

### 4.4 Drawing Pad — "Sparkle Art Studio"
- **Visual & Environment Upgrade:**
  - Replace the plain gray rectangle with a charming **wooden easel / sketchbook frame** on a cheerful sunlit craft table backdrop, preserving full-height `100dvh` scroll-locked mobile drawing with zero accidental page scroll.
- **Creative Tools Upgrade (Synced Efficiently):**
  - **Brush Types:**
    1. **Marker** (smooth crisp line),
    2. **Crayon / Pastel** (soft textured feel),
    3. **Magic Rainbow Sparkle Brush** (cycles rainbow hues + spawns local twinkling sparkle particles as you draw!).
  - **Brush Sizes:** 3 kid-friendly dot sizes (Small, Medium, Jumbo).
  - **Fun Illustrated Sticker Stamps:** Tap to place transparent-background cartoon stamps (⭐ Star, 🌈 Rainbow, 🦋 Butterfly, 🦖 Dino, 🚀 Rocket, 🌸 Flower, 💖 Heart, 👑 Crown) onto the shared canvas with a juicy pop animation! Stored cleanly in `drawingStamps` (tiny `{ id, stampId, x, y, scale }` objects).
  - **Coloring Page Backgrounds (Shared Optional Canvas Backdrop):** Switch between Blank Paper, Friendly Castle, Underwater Reef, and Outer Space line-art coloring templates (`drawingBackdrop` field in Firestore) so two players can color a scene together!
  - **Undo Last Stroke/Stamp** (removes only your own most recent stroke/stamp cleanly) + **Clear Canvas** with a quick 2-tap / friendly confirmation guard so kids don't accidentally wipe a masterpiece.
  - **Save Artwork Button:** Local one-tap download of the finished canvas as a PNG keepsake (`sparkleplay-art.png`).
- **Firestore Efficiency:**
  - Round coordinates to 1 decimal place and drop redundant near-identical points during capture (`minDist >= 0.4%`) so strokes stay tiny and smooth.

---

### 4.5 Story Time — "Interactive Picture Book"
- **Visual & Environment Upgrade:**
  - Replace emoji-on-colored-div pages with a **rich illustrated picture-book presentation**:
    - Custom illustrated scene artwork for each of the 8 beloved stories (hero cover/scene illustrations with subtle ambient parallax/floating effects like twinkling stars for *Astronaut Annie*, rising bubbles for *Mila the Mermaid*, floating petals for *Benny the Bunny*, drifting clouds for *The Dragon's Picnic*).
    - Crisp open-book card layout with rounded storybook framing, page dots/progress indicator, and warm readable typography (guaranteed WCAG AA contrast on both light and dark starry pages).
- **Gameplay & Interactive Upgrade:**
  - **Smooth Page-Turn Transitions:** Gentle slide/fade page transition + crisp paper-turn sound effect when either player turns the page.
  - **Interactive Page Sparkles:** Tapping the scene illustration triggers a delightful local sparkle/bounce/sound reaction (e.g., rocket whoosh, bunny hop, splash chime) so kids can interact with the illustration while reading together!
  - **Story Picker Drawer:** In addition to the **New Story** button, allow players to open a visual **Bookshelf Picker** (showing all 8 illustrated book covers!) to choose any specific story together — synced immediately to both players without breaking the no-menu-entry-reset rule!
  - **Optional Read-Aloud Narration:** Local toggle using Web Speech API (`window.speechSynthesis`, zero external API cost) with friendly slow/clear rate so kids can listen along or parents can read aloud themselves.

---

### 4.6 Silly Story Builder — "Wacky Story Theater"
- **Visual & Environment Upgrade:**
  - Transform the amber form screens into a **whimsical puppet-theater / story-stage experience** with scalloped stage curtains, warm spotlight glow, and custom illustrated character/vehicle/crisis cards!
  - Replace plain emojis on the 12 choice cards (4 Heroes, 4 Vehicles/Settings, 4 Crises) with **custom original cartoon illustrations** (keeping the beloved hilarious themes: Silly Poop, Fun Monkey, Baby T-Rex, Stinky Sock; Flying Bathtub, Alien Rocket, Giant Toilet, Space Pizza; Popcorn Volcano, Bubble Slime, Super Fart, Tickle Monster).
- **Gameplay & Animation Upgrade:**
  - **Animated Waiting Stage:** While waiting for the other player's secret pick, show an animated **bubbling Mystery Story Cauldron / peeking theater curtain** with floating `?` sparkles and playful animated mascot anticipation!
  - **Grand Theatrical Reveal:**
    - When Player 1 completes Phase 3, trigger a quick **curtain-open reveal animation** + fanfare + confetti!
    - Stage the 3 chosen illustrations together in an animated composite story scene (Hero bouncing inside/on the Setting while the Crisis erupts with particle effects — e.g., popping popcorn kernels, floating purple bubbles, musical notes!) above the big storybook caption.
    - Add a **Read Story Aloud** button (Web Speech API) and **Replay Silly Animation** button alongside **Build Another Story!**.
    - Preserve strict unified-seat phase enforcement and no menu-entry reset!

---

### 4.7 Preparing for Puppy's Phonics Adventure (Future Integration)
Without implementing Puppy's Phonics Adventure yet, establish a clean **Game Plugin Architecture** so it drops in cleanly in Phase 4:
1. **Standardized Game Module Contract (`src/games/registry.js`):**
   - Each game registers: `{ id, title, subtitle, category, theme, cardArt, createInitialState, roomSliceKey, Component }`.
2. **Shared Platform Services Passed via Context/Props (`GameShellContext`):**
   - Unified multiplayer state (`roomId`, `roomDocRef`, `roomData`, `myPlayerSlot`, `bothPlayersJoined`, `playersCount`).
   - Shared **Audio Engine** (`playSfx`, `speakWord`, `musicEnabled`, `sfxEnabled`) — phonics games will immediately benefit from clean sound playback & spoken-word helpers!
   - Shared **Celebration Overlay & Particle Engine** (`triggerConfetti`, `triggerStarBurst`, reusable `VictoryModal`).
   - Shared **Accessibility & Preferences Hook** (`reducedMotion`, `soundSettings`).
3. **Isolated Room State Slice:**
   - Room initialization backfills registered game slices generically from `GAME_REGISTRY`, so adding `phonicsAdventure` later requires zero edits to seat assignment, room sharing, or existing games.

---

## 5. Audio & Sound Design Plan

Replace fragile external hotlinked Mixkit URLs with a **100% self-contained, zero-latency Web Audio API Sound & Music Engine** (`src/audio/soundEngine.js`):

- **Procedural Kid-Friendly SFX Library (Zero External Dependencies, Instant Playback):**
  - `tap` / `pop`: Soft woody bubble pop (pitch-varied slightly on rapid Race Tap taps so it sounds musical, not repetitive!).
  - `click`: Gentle marimba/kalimba button click.
  - `placeX` / `placeO`: Distinct warm xylophone tones for X vs O in Tic Tac Toe.
  - `stamp` / `sparkle`: Shimmering ascending bell arpeggio for Drawing Pad stamps & Story Time interactive taps.
  - `pageTurn`: Soft filtered white-noise paper swoosh.
  - `countdown` / `raceGo`: Playful `beep-beep-beep-GO!` musical tones.
  - `win` / `fanfare`: Bright major-key harp + marimba victory jingle.
  - `sillyBoing`: Cartoon spring boing for Silly Story Builder reveals.
- **Optional Background Music & Ambient Audio:**
  - Soft, gentle procedural pentatonic music-box / kalimba loop (off or softly on after first user gesture, controlled independently via **Music On/Off** in the Audio popover so parents can mute music while keeping SFX!).
  - Optional cozy subtle per-game harmonic mood (upbeat playful pluck in Race Tap, dreamy lullaby chords in Story Time).
- **Audio Preferences Persistence:**
  - Saved per device in `localStorage` (`sfxEnabled`, `musicEnabled`, `readAloudEnabled`, `reducedMotion`), never written to Firestore.

---

## 6. Visual Asset Inventory & Generation Strategy

### Capabilities Available Natively in Our Environment
- **Custom Illustration Generation (`generate_image`):** We can directly generate cohesive, storybook-quality illustrations for backgrounds, game cards, storybook scenes, and original cartoon characters.
- **Transparent-Background Sprite Pipeline (Python `Pillow`):** Generate character/object/stamp illustrations on clean uniform chroma/white backgrounds, then automatically remove backgrounds, trim alpha bounds, resize, and optimize to lightweight WebP/PNG assets under `public/assets/` (fast loading on mobile!).
- **Animated Vector/Canvas/CSS Effects:** Clouds, stars, fireflies, confetti cannons, dust puffs, water ripples, animated win lines, and spring physics built directly in crisp CSS/SVG/Canvas.

### Asset List (Generated In-House via `generate_image` + Pillow Optimization)

| Group | Asset | Format & Target Size | Notes |
|---|---|---|---|
| **Brand & Hub** | SparklePlay meadow/sky hero backdrop | WebP/PNG (`1440×900`, ~120 KB) | Layered with animated CSS clouds & sparkles |
| **Brand & Hub** | SparklePlay mascot emblem (friendly star/puppy-adjacent sparkle buddy) | Transparent PNG (`512×512`) | Animated bounce on lobby & loading states |
| **Race Tap** | Countryside race track scenic backdrop (sky, hills, trees, finish arch) | WebP/PNG (`1280×720`) | Paired with grass lanes & checkered finish |
| **Race Tap** | 4 Original Cartoon Racers (Hoppy Bunny, Turbo Turtle, Dash Fox, Bouncy Panda) | Transparent PNGs (`256×256` each) | Animated hop/tilt + dust particles |
| **Race Tap** | Gleaming Golden Trophy illustration | Transparent PNG (`320×320`) | Celebration overlay |
| **Tic Tac Toe** | Enchanted Garden wooden/meadow backdrop + Ruby/Sapphire character tokens | Transparent PNGs (`256×256`) | Clear `X`/`O` visual pairing |
| **Drawing Pad** | 8 Transparent Cartoon Sticker Stamps (Star, Rainbow, Butterfly, Dino, Rocket, Flower, Heart, Crown) | Transparent PNGs (`192×192` each) | Crisp stamps on canvas |
| **Drawing Pad** | 3 Coloring Line-Art Templates (Castle, Ocean Reef, Space) | Clean SVG / transparent PNG | Optional shared coloring backdrops |
| **Story Time** | 8 Custom Storybook Cover / Scene Illustrations (one rich illustrated scene per story, animated with themed CSS particles!) | WebP/PNG (`960×640` each) | Keeps bundle lean while making every story feel like a real picture book |
| **Silly Story Builder** | 12 Custom Cartoon Cards (4 Heroes, 4 Settings, 4 Crises) + Mystery Cauldron | Transparent PNGs (`256×256` each) | Used on selection cards AND composited together on the final reveal stage |

### Optional Assets Better Suited for External Generation (Not Required for Launch)
- **Human Voiceover Recordings (MP3/OGG):** If you eventually want studio-quality human voice acting for Story Time or Puppy's Phonics Adventure phoneme pronunciation (beyond free browser `window.speechSynthesis`), external voice recording or TTS studio audio files can be dropped cleanly into `public/assets/audio/` later.
- **Skeletal Bone Animations (Rive / Lottie):** Optional for a future phase if you ever want full multi-limb rigged character animations; CSS/Canvas sprite motion + particle effects already achieve lively, charming motion at a fraction of bundle size.

---

## 7. Target Technical Architecture

Refactor the current single-file UI ([src/App.jsx](file:///home/antigravity/Rah-business44/sparkleplay/src/App.jsx)) into a clean, modular structure (keeping React 18 + CRA `react-scripts` + Firebase 10 — **no framework migration**):

```text
public/
  index.html                  # Adds Google Fonts (Fredoka, Nunito) + theme meta
  assets/
    backgrounds/              # Optimized WebP/PNG illustrated backdrops
    characters/               # Transparent PNG racers, tokens, mascots
    stamps/                   # Transparent PNG drawing stamps & coloring templates
    stories/                  # Story Time & Silly Story Builder illustrations
src/
  firebase.js                 # Existing Firebase init + emulator hook (unchanged prod config)
  multiplayer.js              # Existing unified seats, reconnection & game logic (preserved)
  multiplayer.test.js         # Expanded unit test suite
  audio/
    soundEngine.js            # Procedural Web Audio SFX + optional music + speech helper
  styles/
    animations.css            # Keyframe animations, tactile buttons, reduced-motion rules
  context/
    PreferencesContext.jsx    # Local audio, music, read-aloud, and reduced-motion preferences
  components/
    Header.jsx                # Modernized sticky header + Audio/Calm popover + Share toast
    SeatRecoveryBanner.jsx    # Preserved 1-tap reconnection recovery banner
    ParticleLayer.jsx         # Reusable client-local confetti, sparkles, dust & bubble particles
    VictoryModal.jsx          # Reusable animated celebration overlay
    LobbyView.jsx             # Modernized welcome screen + optional Join-by-Code input
    GameHubView.jsx           # Illustrated game selector (without Peekaboo)
  games/
    registry.js               # Plugin manifest for all active games + Puppy's Phonics prep
    content.js                # Stories, story builder options, racers, stamps, colors
    RaceTapGame.jsx           # Modernized Race Tap
    TicTacToeGame.jsx         # Modernized Tic Tac Toe
    DrawingPadGame.jsx        # Modernized Drawing Pad
    StoryTimeGame.jsx         # Modernized Story Time
    SillyStoryBuilderGame.jsx # Modernized Silly Story Builder
  legacy/
    PeekabooArchive.jsx       # Preserved historical Peekaboo source (inactive)
  App.jsx                     # Slim orchestrator: auth, room sync, seat heartbeat, view router
```

---

## 8. Parallelizable Workstreams (Multi-Agent Execution Map)

Once creative direction is approved, work can be cleanly split into **independent, non-conflicting workstreams**:

### Wave 1 — Foundation & Core Assets (Run in Parallel)
| Workstream | Owned Files | Conflicts? |
|---|---|---|
| **W1-A: Art Generation & Cutout Pipeline** | `public/assets/**`, `src/games/content.js` (asset paths) | None |
| **W1-B: Procedural Audio & Preferences Engine** | `src/audio/soundEngine.js`, `src/context/PreferencesContext.jsx` | None |
| **W1-C: Design System, Shared UI & Shell** | `public/index.html`, `src/styles/animations.css`, `src/components/Header.jsx`, `src/components/ParticleLayer.jsx`, `src/components/VictoryModal.jsx`, `src/components/SeatRecoveryBanner.jsx`, `src/legacy/PeekabooArchive.jsx` | None |

### Wave 2 — Shell Integration & Independent Game Upgrades (Run in Parallel after Wave 1 contracts land)
| Workstream | Owned Files | Conflicts? |
|---|---|---|
| **W2-A: Lobby, Game Hub & App Router** | `src/components/LobbyView.jsx`, `src/components/GameHubView.jsx`, `src/games/registry.js`, `src/App.jsx` | Owns router only |
| **W2-B: Race Tap Upgrade** | `src/games/RaceTapGame.jsx` | Isolated module |
| **W2-C: Tic Tac Toe Upgrade** | `src/games/TicTacToeGame.jsx` | Isolated module |
| **W2-D: Drawing Pad Upgrade** | `src/games/DrawingPadGame.jsx` | Isolated module |
| **W2-E: Story Time Upgrade** | `src/games/StoryTimeGame.jsx` | Isolated module |
| **W2-F: Silly Story Builder Upgrade** | `src/games/SillyStoryBuilderGame.jsx` | Isolated module |

### Wave 3 — Verification & Preview Delivery
1. Expand `src/multiplayer.test.js` unit tests for new pure helpers (win-line detection, stroke compression, story picker, registry contract, audio preferences).
2. Run `CI=true npm test -- --watchAll=false` and `CI=true npm run build` (strict zero-warning check).
3. Run the isolated 2-context Playwright E2E multiplayer suite against local Firebase emulators across **mobile (`390×844`)**, **tablet (`768×1024`)**, and **desktop (`1280×800`)**, verifying:
   - Peekaboo removed from active menu,
   - All 5 active games + reconnection + refresh + same-browser tabs + audio/reduced-motion controls,
   - Zero console errors, zero broken images, zero horizontal overflow.
4. Push `feat/sparkleplay-modernization` and open a dedicated preview PR (never merging to `main` or deploying to production without approval).

---

## 9. Rollback Path

If anything ever needs to be reverted to the verified two-device multiplayer baseline:
```bash
# Inspect or restore exact verified baseline commit (2eb89f6):
git checkout baseline-multiplayer-v1
# Or create a fresh branch from the checkpoint:
git checkout -b recovery/multiplayer-baseline checkpoint/multiplayer-baseline
```
Production (`main` / `37a90d3`) remains untouched throughout modernization.
