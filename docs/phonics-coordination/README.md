# Puppy's Phonics Adventure — coordinated architecture handoff

Reviewed SparklePlay runtime **8649681bbab382b04e81b41448f61c883dafb821** and the later docs-only update **179e4918aa1f1e76bd0c69900f799c07dd897eaf**. Phonics source release is **86e06b55e038304e39fc5a53**: **30 adventures, 181 original recordings**.

This branch contains a documentation-only coordination companion, not production integration. All existing runtime source remains at the reviewed baseline. The only root configuration addition is a Vercel Git guard for this exact handoff branch. Do not merge this branch or cherry-pick that guard into production. No PR or deployment is requested.

Read [the compatibility report](COORDINATION-REPORT.md), [amended host/state/audio/storage contract](ADAPTER-AND-STATE-CONTRACT.md), [all-30-game participation matrix](GAME-MULTIPLAYER-MATRIX.md), [ordered implementation instructions](ANTIGRAVITY-IMPLEMENTATION.md), and [validation/transfer guide](VALIDATION-AND-TRANSFER.md). [Review types](contracts/host-adapter-v2.d.ts), [actual source catalog](reference/ADVENTURE-INVENTORY.md), and reference inventories/evidence accompany them.

**Full source/media transfer:** obtain the single **Puppys-Phonics-SparklePlay-Coordinated-Handoff-v2.zip** delivered in the owner's Codex chat. It is self-contained and includes the verified original source, all audio/illustrations, prior QA, pinned SparklePlay source and these current documents. This companion excludes large binary media and does not pretend the assets already exist in SparklePlay. In the full ZIP, original source is at `baseline-handoff/source/phonics/` and root documents supersede the retained earlier architecture notes. No manual per-file search or copy is needed.

Start future implementation on a separately approved integration branch from `baseline-modernized-v1`. Use the actual App.jsx route/props and existing room transactions, retain the original recording/cue engines, bind learner roles separately from seats, and keep private child evidence separate from shared goals. Do not begin by replacing the old application or streaming animation frames.
