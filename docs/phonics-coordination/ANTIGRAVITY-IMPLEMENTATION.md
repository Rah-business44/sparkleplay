# Implementation instructions for Antigravity

This document authorizes no production change by itself. The owner requested architecture coordination only. Implement later on a separate integration branch after the coordination contract has been accepted; do not modify the protected baselines or deploy from this handoff.

## Baselines and source

- Host runtime: `baseline-modernized-v1` / `checkpoint/modernized-baseline`, commit `8649681bbab382b04e81b41448f61c883dafb821`.
- Earlier multiplayer rollback: `baseline-multiplayer-v1`, commit `2eb89f680f9431f5880e15a68c3e4a0feca6c295`.
- A later documentation-only modernization commit, `179e4918aa1f1e76bd0c69900f799c07dd897eaf`, clarifies 13/13 reported physical tests and explicitly permits the original phonics player wired to preferences. No runtime source changed in that commit. Use its readiness clarification without treating the one-shot helper as a replacement for recording cues.
- Phonics: `baseline-handoff/source/phonics/`, release `86e06b55e038304e39fc5a53`; all 406 site files and 181 recordings are included in the full package, with SHA-256 inventories.

Use the current root coordination documents first. Earlier architecture documents are retained as evidence and reference; do not follow their hypothetical registry/context names where superseded here. Do not import every historical JS file as a React module: some shipped legacy implementations are deliberately not loaded.

## Step 1 — resolve and record the implementation contract

Adopt one assessed learner per session, explicit learner/partner roles, existing host seats/auth, existing-room phonics-only transactions, schema-1 private learner data, original recording engines and a versioned renderer boundary. Record the chosen security/trust policy for motor outcomes, audio master control semantics, private receipt atomicity and whether embedded offline play is in scope. These are implementation decisions for the architecture owner, not missing user assets.

Keep role recovery separate from seat reclamation. A new seat occupant cannot claim the old learner profile. Both assigned seats are not a connection/readiness signal. Preserve waiting and explicit mode selection; do not automatically grant an adult child credit or convert a shared session into solo after a network event.

## Step 2 — add only the actual host seams

| File / module | Future change | Preserve |
| --- | --- | --- |
| `src/games.js` | Add metadata entry `phonicsAdventure`, `roomSliceKey: 'phonicsAdventure'`; remove its Coming Soon teaser | Other game IDs/metadata and `VALID_GAME_VIEWS` derivation |
| `src/App.jsx` | Import/render `PhonicsAdventureGame`; pass current standard props plus stable identity, room ID and confirmed snapshot status; expose metadata/error state from existing subscription | Existing auth initialization, share URLs, seat-claim algorithm, local tab and Firestore heartbeats, other game routes |
| `src/multiplayer.js` or phonics-specific factory module | Add idempotent phonics slice factory and use it only when absent; account for old rooms in the shell's existing backfill | Existing seat resolution and all unrelated slices; no reset on entering the hub/game |
| `src/games/PhonicsAdventureGame.jsx` | Own renderer lifecycle, original-engine bridge, local status, intents, preferences and private learner adapter | Source lesson sequence and authored gameplay |
| phonics transition module | Pure action validation/reduction plus existing Firestore transaction wrapper, current epochs/roles/dedup and evidence receipts | No second Firebase app, auth/room manager, heartbeat or general replacement backend |
| `src/context/PreferencesContext.jsx` / audio-focus facade | Share effective Calm/OS motion and sound policy; provide teaching focus/stop behavior without replacing original queues | User's latest SFX/music choices; no auto-enabled music or generic phonics speech |
| integration-only static source/entrypoint | Preserve asset hierarchy; inject scoped lifecycle/nav/storage hooks; disable automatic standalone worker install | Immutable reference source and original standalone PWA |

Adding one registry row is insufficient: App routes and current room initialization are explicit. A metadata-only `roomSliceKey` does not cause generic backfill in this commit.

## Step 3 — extract the minimum renderer hooks

Retain `MiniGames.mount`/disposal and the V7 mechanics callback seams. Extract action intent and serializable accepted-state application separately from effects and learning updates. Add deterministic layout capture and current object IDs. `WonderV7.state` is a diagnostic getter, not a public setter or multiplayer controller. Do not derive remote actions by clicking matching DOM elements or copying the entire mutable closure object.

An integration-only document under `/phonics/<release>/` should retain the original relative file tree. Replace query-route links with navigation intents, scope top-level initialization to mount/dispose, bridge preferences and profile storage before LearningMemory initializes, and remove automatic PWA ownership from that entrypoint. Keep the original files in the reference release untouched. A later scoped React/DOM renderer is optional after the lifecycle boundary is proven.

## Step 4 — implement the protocol before adding all mechanics

Create selection acceptance, role binding, successful learner audio-ready, response/hint ordering, revision/epoch checks, stable object ownership and bounded dedup. Use current transaction reads, never a stale `roomDataRef` alone. Apply sounds/effects/private persistence only after acceptance, outside retryable transaction callbacks. Reapply snapshots without emitting new learning attempts.

Implement durable learner evidence atomically with its dedup receipt. The original store cannot be extended with arbitrary protocol fields because its validator is strict. Keep schema-1 payload/export intact in an integration-only physical profile namespace and a compatible receipt journal/store. Test crash before/after private write and ACK. Retain unacknowledged evidence until safely applied; pause persistent assessment if reliable storage is unavailable rather than claiming it saved.

The host's actual Firestore rules and role enforcement must be reviewed/tested locally before accepting shared learner writes. If authoritative server-validated motor physics is required, coordinate a trusted transition endpoint within SparklePlay; do not add a competing phonics infrastructure. If trusted-family client authority is chosen initially, label and test its limits explicitly.

## Step 5 — pilot then cover all 30 games

Pilot Sound Garden and CAT through complete original solo, guided and co-op flows. Prove a distinct partner contribution and preserved learner attribution before expanding. Then implement all rows in [the matrix](GAME-MULTIPLAYER-MATRIX.md). Keep all word sound/blend/picture stages before mini-games, all Garden/Cave chapters/travel, original voice queues, corrections, scenes and interactive finales.

For Slingshot, Catch and River, one assigned motor actor owns a bounded shot/wave/jump. Capture layout/schedule and validate outcomes with the same extracted original rules. Do not synchronize motor rAF or accept raw score increments. Partner preparation/scouting keeps both active without requiring simultaneous control of Puppy. Simultaneous distinct objects need separate IDs/owners/results. Freeze network waiting outside the original active-time learning metric.

## Step 6 — performance, accessibility and offline acceptance

Load the module/scene and relevant recording set lazily; retain catalog/inventory so all 30 remain discoverable. Do not decode all 181 recordings or retain every high-resolution decoded scene at mount. Limit decoded audio cache growth and cancel fetches/sources on exit. The source site is about 51.95 MB; the word illustrations alone are about 24.4 MB compressed, so budget decoded memory on real devices. Preserve originals; optimized derivatives, if later approved, retain a manifest back to originals.

Effective reduced motion is Calm OR OS preference, forwarded across the frame and observed dynamically. Preserve keyboard and touch activation/dedup, reachable Listen/Help, focus order, labeled partner controls, accessible frame title and announcement of turn/waiting status. Test 390×844, landscape, tablet, zoom, host header/frame sizing and dialog focus. The current host viewport disables user scaling; address that host accessibility issue on the integration branch rather than copying it into phonics.

Host offline capability is absent from the retrieved implementation. Do not register the standalone worker at host root. Preserve standalone offline play and test explicit local practice/network loss. If embedded offline is required, add a separately reviewed scoped cache/offline-shell plan with hash/partial-download/update/quota checks and local font/CSS fallback; a cached iframe alone does not make the SparklePlay shell offline-ready.

## Step 7 — required verification before any release

1. Run the existing host `CI=true npm test -- --watchAll=false` and `CI=true npm run build`; update the expected active game list only for the intentional phonics addition.
2. Reproduce the preserved ten phonics baseline suites on a fixture; preserve all 406 file/media identities in the reference artifact and validate the integration copy's mapping.
3. For all 30 rows test solo, guided and co-op with learner in each seat, independent contexts, meaningful distinct participant actions and the same accepted checkpoint.
4. Use Firebase emulators/synthetic identities for membership/role rules, duplicated/stale/out-of-turn actions, transaction contention, scene selection, seat recovery, receipt crash windows and network loss. Never use live Firebase for these tests.
5. Test original recording timing with cancellation/mute/unlock/failure and cumulative blends; no TTS teaching fallback. Verify all 181 actual files load/decode. Keep movement/timing misses separate from phonics errors.
6. Test private profile, legacy export/import with safety backup, weak-sound adaptation, recognition across sessions, M/S→A→T progression and active-time accounting under remote waits.
7. Measure per-session slice size and Firestore read/write counts; no frame/cursor writes, duplicate subscriptions/heartbeats or full history. A ten-minute two-player session already has roughly 80 baseline heartbeat writes before phonics actions; budget semantic transactions and readiness separately.
8. Run physical iPhone/iPad Safari plus Android/desktop two-device tests, background/resume, slow network, installed/standalone offline behavior, frame focus and motion combinations. Report exact source/contract/deploy versions.

Do not merge or deploy as part of this coordination task. The documentation handoff branch's branch-specific Vercel guard, if supplied, exists only to suppress handoff preview deployments; do not cherry-pick that guard into production. Use explicit change review and a separately authorized release step later.
