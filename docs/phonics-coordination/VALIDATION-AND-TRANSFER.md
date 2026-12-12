# Validation, transfer and evidence limits

## Checks completed for this coordination

- Retrieved the full 52-file SparklePlay runtime/source/assets tree at `8649681bbab382b04e81b41448f61c883dafb821` and verified downloaded bytes against Git blob IDs. Pinned evidence is independent of a moving branch.
- Resolved the annotated `baseline-multiplayer-v1` tag to `2eb89f680f9431f5880e15a68c3e4a0feca6c295`. Compared seven seat/identity helpers with that repaired source: five have identical function text, and the two remaining differences are comments/whitespace. This is a source comparison, not a proof of deployed security or physical connectivity.
- Executed eight read-only module/contract characterization probes against retrieved code: identity refresh, two seats/third participant, stale-seat occupancy, manual recovery, registry/initial-state absence of phonics, overlapping recording calls, non-stopping SFX mute and missing recording cancellation. The audio probe uses mock HTMLAudioElements; it verifies API limitations, not browser latency or recording quality.
- Detected documentation-only branch advance to `179e4918aa1f1e76bd0c69900f799c07dd897eaf` during review, read the three updated documents and confirmed no runtime files changed. It reports 13/13 physical tests and explicitly permits the original phonics player wired to SFX preferences. That aligns with the recording-engine recommendation; this report does not claim to have repeated those physical tests.
- Verified/copy-preserved all 617 files in the earlier handoff manifest, including all 406 phonics site files and all 181 recordings. The earlier ten passing browser suites, 181 recording decodes and 174 image decodes remain clearly labeled baseline evidence from the prior task.
- The package manifest/ZIP check verifies every included file, and the source-preservation check compares original inventory paths/bytes/hashes. No code changes justified reinstalling dependencies or rerunning the entire application's tests in this documentation task.

`evidence/contract-probes.json`, `compatibility-anchors.json`, `baseline-package-copy.json`, `preservation-check.json`, the pinned source/PR/tag receipts and later-documentation snapshot provide the machine-readable record. No personal learner history or browser profile is included. GitHub account email/auth response is not stored in the handoff.

## GitHub-accessible coordination companion

The intended documentation branch is **`codex/phonics-architecture-handoff-8649681`** in `Rah-business44/sparkleplay`, based directly on the reviewed runtime baseline. Its handoff directory is **`docs/phonics-coordination/README.md`**. The branch is an architecture/documentation companion; the full source/media payload is in the self-contained ZIP described below. No PR, merge, production game source change, modernization-branch update or deployment is part of this transfer.

Publication is recorded in `evidence/publication.json` after verification. A branch-specific `vercel.json` guard disables Git auto-deployments for this exact handoff branch only; other branches' contents/settings are unchanged. The branch is created directly at the final guarded commit, avoiding an intermediate unguarded branch ref. Vercel documents branch-based suppression via [`git.deploymentEnabled`](https://vercel.com/docs/project-configuration/git-configuration). The guard is transfer infrastructure, not a future production change to cherry-pick.

The companion includes the coordination documents, review contract types, all-30 catalog, audio/source inventories and selected evidence. It deliberately excludes credentials, personal history, runtime source edits and large binary media. A successful public branch readback and a before/after ref/deployment check are recorded; publication is not claimed until those checks succeed.

## One consolidated full-source transfer

Send or attach **`Puppys-Phonics-SparklePlay-Coordinated-Handoff-v2.zip`** to Antigravity as a single file. Extract once, read root `README.md`, and follow the current root documents. The ZIP contains:

- Complete unmodified phonics source, all illustrations and 181 recordings under `baseline-handoff/source/phonics/`.
- Original inventories, source provenance, prior QA, portable fixtures and original handoff documentation as historical context.
- Current compatibility report, 30-game matrix, amended adapter/state/education contract and ordered implementation plan.
- Complete pinned modernized SparklePlay reference snapshot, later documentation changes and validation evidence.
- A self-verification manifest and `tools/verify-package.py`.

No individual file copy, manual asset search or owner explanation is needed. This ZIP is also the single fallback if the GitHub companion is inaccessible. `PACKAGE-CHECKSUMS.json` beside it records the archive SHA-256; the internal `PACKAGE-MANIFEST.json` lists hashes of every included file except itself. After extraction run:

```text
python tools/verify-package.py
node tools/inspect-contracts.cjs
```

The mock contract probes operate entirely on the supplied snapshots and make no Firebase requests. The earlier full phonics baseline can be reproduced independently using `baseline-handoff/TESTING-PLAN.md`; it is intentionally separate from this coordination's source-only checks.

## Remaining implementation gates

| Gate | Required evidence before integration release |
| --- | --- |
| Real wrapper/renderer lifecycle | Repeated React mount/unmount, frame handshakes, navigation, no duplicate audio/listeners/worker takeover |
| Auth/member/role enforcement | Emulator tests using actual host rules/trusted authority; stale/forced seat recovery cannot inherit private progress |
| Shared protocol and physics | All 30 active-participation rows, duplicates/conflicts/old epochs, deterministic or explicitly delegated motor authority |
| Durable private learning | Original schema/adaptive progression preserved; atomic receipts and crash/reconnect tests; parent import safety |
| Audio and accessibility | Exact recorded cues, stop/error/unlock readiness, effective Calm/OS motion, physical mobile focus/zoom/touch tests |
| Host offline capability | Explicit scope and cache/update/quota acceptance; never infer shell offline readiness from standalone phonics caching |
| Live identity | Confirm the selected Netlify deploy and actual SparklePlay release mapping before a separately authorized release |

The prior phonics baselines and Antigravity's reported 13 physical tests do not validate a future combined application. No combined implementation exists in this package. These gates do not prevent the architecture handoff from being used now.
