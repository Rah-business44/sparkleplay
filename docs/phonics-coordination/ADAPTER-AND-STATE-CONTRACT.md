# Amended adapter, state and persistence contract

**Proposed revision 2, based on the actual 8649681 shell.** This is a design artifact, not implemented integration code. It supersedes conflicting examples in Antigravity's PHONICS_INTEGRATION.md and the earlier handoff. Preserve the earlier educational and asset contracts where unchanged.

## Host component and ownership

```mermaid
flowchart TD
  SHELL[SparklePlayShell: existing auth / room / seats] --> WRAPPER[PhonicsAdventureGame React wrapper]
  PREFS[usePreferences + OS motion] --> WRAPPER
  WRAPPER --> FRAME[Versioned same-origin integration document]
  FRAME --> INTENT[Semantic intent + actor/session/turn IDs]
  INTENT --> ADAPTER[Phonics-only adapter using existing db and roomDocRef]
  ADAPTER --> ROOM[rooms roomId phonicsAdventure slice]
  ROOM --> WRAPPER
  WRAPPER --> STORE[Private learner store: schema-1 data + receipt ledger]
  WRAPPER --> FOCUS[Host audio focus/preferences]
  FRAME --> AUDIO[Original recorded queues and cue timing]
```

Add one explicit `PhonicsAdventureGame` render case in App.jsx using the actual standard props. The wrapper may import the existing `db` in the same way as other game modules; do not initialize Firebase again. It must never claim seats, sign in separately or own a new room listener/heartbeat merely to recreate existing host services.

| Wrapper input | Status at 8649681 | Required meaning |
| --- | --- | --- |
| `roomData`, `roomDocRef`, `roomDataRef` | Existing conventional props, not all passed to every game | Current snapshot/reference; transaction must reread current room rather than trust an old ref |
| `myPlayerSlot`, `bothPlayersJoined` | Existing | Slot/occupancy hints only; neither is a learner role or liveness guarantee |
| `onGoMenu` | Existing callback, passed selectively | Dispose/unmount renderer and return locally; leaving does not reset shared phonics session |
| `roomId`, `myPlayerId` | Shell already owns values but does not expose them as documented phonics props | Supply exact local stable identity; compare it to current seat metadata before enabling actions |
| authenticated member context | Shell already owns Firebase user | Wrapper can use trusted host auth state for authorization; never transmit auth tokens or credentials to the frame |
| `roomStatus` | **Missing** | confirmed/cached/pending/offline/error plus snapshot revision metadata; `roomLoaded` alone is insufficient |
| preferences | Existing `usePreferences` | Forward SFX, music, explicit teaching sound policy and effective motion; React context does not cross documents |

For `roomStatus`, minimally expose the existing subscription's metadata via `includeMetadataChanges: true`, `fromCache`, `hasPendingWrites`, and a current error/confirmation signal. A locally optimistic or cached snapshot must not grant assessed authority. Existing anonymous auth and seat resolution remain unchanged. If a future host refactor exposes the same information via context, the wrapper may consume it, but that context is not present in this commit.

## Renderer lifecycle and bridge

Serve an integration-only entrypoint under `/phonics/86e06b55e038304e39fc5a53/`. Preserve `assets/`, `css/`, `data/`, icons and JS relative hierarchy. The unchanged source is the reference, not the file to edit in place. The integration build must disable automatic standalone worker/manifest installation and replace full-page `?words=1` links with host navigation intents. Any scoped offline worker is a separate host-owned capability.

Future renderer methods/messages: `INIT`, `APPLY_CONFIRMED_STATE`, `SET_PREFERENCES`, `SET_STATUS`, `INTENT`, `LOCAL_AUDIO_RESULT`, `NAVIGATE`, `DISPOSE`. Each handshake carries contract version 2, exact content release, a mount nonce and current session/role epochs. Use an origin-validated MessageChannel or postMessage with exact `targetOrigin`, source-window check, strict payload allowlist and bounded data. The iframe receives only game context and safe checkpoint, not the full room, auth credentials or complete private profile. Do not mirror DOM clicks or send browser events.

`DISPOSE` stops both original audio engines, their active cues, rAF loops, timers, observers and global event listeners. A remount has a new nonce and cannot apply an old channel message. The wrapper/frame cooperate on responsive height with bounded size messages; avoid nested scroll traps, full-viewport overlays hiding the host header, and focus loss at transitions. Title the frame accessibly. Host dialogs and authored finales must coordinate focus rather than compete.

## Session and role semantics

Explicit mode: `solo`, `cooperative`, or `guided`. A seat joining/leaving does not change mode automatically. Two assigned seats do not prove both clients have mounted phonics. A START proposal selects a real adventure/word set; the partner acknowledges and enters the same module before cooperative progression begins. The global hub remains a local choice; use a clear invitation rather than forcing another active game to unmount.

Assign exactly one learner initially, by stable host player ID and a session-local learner binding. Either seat can be learner or partner. Persistent local profile IDs do not need to be exposed in the room. Recovered/reclaimed seats are revalidated against player ID, role epoch and profile ownership. A replacement participant becomes unbound/waiting until the role is explicitly reassigned; they do not inherit history or pending evidence. Adult demonstration and solo helper simulation are not child answers. Two-learner mode requires a future separate evidence/profile contract.

## Shared snapshot outline

The five-field example in PHONICS_INTEGRATION.md is a conceptual placeholder. The implementation needs at least:

| Field | Required content / constraints |
| --- | --- |
| `contractVersion`, `contentRelease` | `2` and verified phonics release; incompatible clients wait safely |
| `sessionId`, `epoch`, `revision` | New run/session; epoch changes on reset/role changes; revision advances once per accepted action |
| `status`, `mode` | lobby/playing/waiting/complete/closed; explicit mode |
| `members`, `roles` | Current stable player IDs, seat and role epoch; per-client module/audio readiness |
| `selection` | Agreed `garden/echo/sling/catch/firefly` or word route with actual selected five-word set/index; no invented level IDs |
| `curriculum` | Current session's learner-approved pool and selected words; never all private history |
| `stage`, `turn`, `opportunity` | Original sound/blend/picture/game/travel/finale stage, expected actor, attempt generation and target/support flags |
| `checkpoint` | Tagged authored checkpoint: route/bud/fork/landings, word pass/tile index, goal/object set, layout/seed/schedule or safe motor boundary |
| `dedup` | Bounded per-member client sequence high-water mark, last accepted event and receipt; reset only by new session epoch |
| `pendingEvidence` | Bounded unacknowledged learner receipts, retained until durable private application; no entire learner record |
| `celebration` | Stable milestone ID and kind, not decorative frame state |

Aim for a serialized phonics slice of at most **16 KiB** during ordinary play, as an engineering target to measure, not a claim about backend limits. Keep arrays bounded to current session/chapter, stable object IDs and necessary unacknowledged receipts. Do not store images, audio bytes, cursor paths, full event history, personal contact details or the child's learning journal. If the existing whole-room subscription becomes costly, Antigravity may later choose a host-managed subdocument; it remains part of the same platform and needs an explicit migration/permissions decision.

## Semantic actions, permission and deduplication

Every intent carries room/session/epoch, contract/release, local stable actor, role epoch, client incarnation/monotonic sequence, unique event ID, expected revision and current opportunity/object ID. The host derives current auth/member binding rather than accepting a claimed UID from the frame. One in-flight action per actor; a retry reuses its event ID and payload. Sequential high-water marks survive remount/reconnect within that session; a new unbound incarnation cannot bypass replay checks.

| Action | Actor and effect |
| --- | --- |
| `PROPOSE_SELECTION`, `ACCEPT_START` | Explicit selection/partner agreement; create one run without resetting on menu entry |
| `DEMONSTRATE` | Partner demonstration track; no child assessment consumption |
| `PREPARE` / `SCOUT` / `ASSIGN_OBJECT` | Partner's game-specific contribution from the matrix; current stable object/route only |
| `AUDIO_READY` | Learner device reports successful required recording for that opportunity; no recognition result |
| `REPLAY`, `HINT`, `REFERENCE` | Recorded replay/help/reference with existing support semantics; no attempt by themselves |
| `RESPOND` | Expected learner and current opportunity; authority computes independent/supported/incorrect, never accepts a client-supplied mastery delta |
| `MOTOR_ACTION` | Current assigned motor actor, legal object/route/turn; original mechanics supply/validate canonical outcome |
| `CELEBRATE`, `ADVANCE` | Accepted objective/finale milestone only; one completion, separate social and learner rewards |
| `PAUSE`, `RESUME`, `EXIT` | Safe lifecycle transitions; no stale queued actions on reconnect |

Run each accepted state change through an existing-platform Firestore transaction. Read the room, verify membership/current seat ID, session/revision/role/turn, validate bounded payload and game rules, then update only `phonicsAdventure`. Never run audio, local persistence or particles inside transaction callbacks: retries can execute them again. An already-accepted sequence returns the accepted result without scoring again; a stale sequence/epoch/turn is rejected harmlessly. Conflicting distinct-object actions reload/revalidate against the new revision before retrying, rather than blindly replaying gestures.

Correctness is derived from the preserved curriculum target and actual response. Wrong attempts consume one attempt generation and create a new retry generation retaining the challenge/support flags. Retransmission of the same wrong action does not add mistakes. Assistance that reveals the current answer is accepted and displayed through the same ordered state transition, preventing a delayed hint from being visually presented before its support flag is recorded.

Firestore client transactions protect consistency, not authorization on their own. No deployed rules were available. At minimum the host's enforcement must bind writes to authenticated members and current roles, epochs, allowed fields and bounded transitions. A client-declared `independent=true` is never sufficient. For a tamper-resistant outcome guarantee beyond trusted-family client play, a trusted host transition service or equivalently enforceable rules is required; do not silently claim client-side validators provide server authority. This package does not create that service or alter rules.

## Motion and original mechanics

Use a single current motor actor per shot, wave, moving object or jump, with partner preparation/scouting and explicit handoff at safe boundaries. This keeps the existing touch mechanics responsive and gives the partner a different active contribution. For truly simultaneous independent object ownership, each object has a unique accepted owner/result. A shared object cannot be driven by two unrelated rAF loops.

Materialize random layout/target/object IDs at the accepted stage start. Use the same extracted original rule functions for canonical launch/catch/hazard outcomes, with an agreed paused logical time/schedule. Do not invent a second physics model, trust arbitrary score increments, or copy Race Tap's progress-throttling pattern into mastery. If deterministic motion extraction is deferred, the first phase must explicitly delegate one bounded motor interval and validate its object/phase result under the chosen trust policy. That is an implementation limitation to test, not a claim of full distributed physics equivalence.

Decorative blinks, parallax, particles and celebration frames stay local. Pauses, hidden tabs, remote waiting and audio unlock time do not inflate learning active time. Preserve motor error versus phonics error distinctions; River water timing and non-assessed travel do not create wrong-letter evidence.

## Audio contract

The original teaching queues own recordings and visual cues. `playAudioUrl` at 8649681 is unsuitable for instructional playback because it returns no start/completion/error/stop handle. Do not call it in parallel with the original teaching engines. The normal host `playSound` may provide shell effects, ducked during teaching. Generic `speakText` remains for host stories, never required phonics instruction.

Required local API behavior, whether supplied by the preserved engines plus a facade or a later enhanced host service: unlock from a real gesture, successful start, actual duration/current playback clock, ordered cues, completion/failure, token cancellation, stop-on-mute/dispose and a bounded decoded-buffer cache. A voice clip failure shows retry and leaves the learner gate unready. Each device reports its own readiness; late peers replay current instruction without re-scoring. Exact inter-device audio timing is unnecessary; within-device highlight timing must follow the recording.

Initial preference policy can respect the documented SFX master as the current all-sound gate, but its UI must explain that disabling it also pauses instructional audio. An optional distinct phonics/teaching-sound control may be added later; do not silently equate `readAloudEnabled` (off by default for stories) with disabling all phonics. Any master mute stops the current original source and invalidates its ready gate. Restoring sound requires unlock/replay. An audio-focus lease temporarily pauses/ducks host music and overlapping speech, then restores only the latest preference after the lease ends. No override of a user mute and no automatic teaching TTS.

Keep filenames: for example `/phonics/86e06b55e038304e39fc5a53/assets/audio/phonemes/sh.mp3`, not `phoneme_sh.mp3`. Preserve `ks` for X, short-vowel mappings and three cumulative blend stages. Ten foundation WAVs remain distinct from the 171 MP3s. Chapter-specific Cave narration is not invented where none exists.

## Private learning storage and receipts

Keep schema-1 core, matched-revision details and safety snapshots, adaptive per-sound history and five-word rotation. The proposed `sparkleplay:phonics:progress:v1` may be a pointer/envelope namespace, not a simplified replacement learner schema. The current source is hardcoded to `puppy-learning` and specific journal keys; profile-scoped storage is a **future integration-only extraction**, not an already supported option.

The integration storage facade should namespace physical IndexedDB/localStorage by a private local profile, while preserving logical schema and export format. Parent tools control profile selection and explicit import, with a preview and safety backup. Do not namespace history by room ID or transient seat, and do not send persistent local profile IDs/history to the partner. A same-origin frame is containment, not protection from other trusted scripts on that origin.

Apply only learner-bound accepted evidence receipts. A receipt's identity includes session/epoch/opportunity/attempt; private application and its dedup marker must be atomic. The current `LearningMemory.answer()` plus an unrelated localStorage marker is not atomic. Implement an integration-only transaction covering the schema-1 core/details and receipt records in the same profile database, with startup reconciliation. This changes the integration storage facade, not the standalone schema/database. Keep pending accepted receipts bounded and retain them until durable learner acknowledgement. If authoritative local receipt storage is unavailable, show a clear pending/unsaved state or offer explicit uncredited practice; do not claim persistent independent credit succeeded. The original standalone journal fallback remains unchanged.

For Netlify→SparklePlay migration, browser origins isolate records. Use the existing parent export/import format; no automatic cross-origin reads, overwrite or hidden profile merge. Offline independent practice gets a new local session and never uploads queued gestures into the old shared session. Full host offline caching is not implemented at this commit; preserve the working standalone PWA and separately scope embedded offline readiness.
