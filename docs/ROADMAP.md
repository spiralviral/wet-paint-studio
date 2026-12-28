# Wet Paint Studio — Implementation Roadmap

## Milestone Status

| Phase | Status | Summary |
| :--- | :--- | :--- |
| **Phase 1** | Complete | Pinned read-only `spiralviral/WET-PAINT` snapshot (`6e6939d96ad472bacea271a410ad1911a017be3b`, Game v2), 12-category Canon Browser, AI Game Pack export/import, side-by-side diffs, IndexedDB persistence with automatic pre-apply backups and revision history, frozen v1 creative previews. |
| **Phase 1.1** | Complete | **Game Pack Integrity & Handoff Hardening:** single authoritative full 64-character SHA-256 manifest (`public/canon/source-hashes.json`), strict header/repo/gameVersion/commit/hash validation, collection-specific `targetSourceFile` allowlists, per-collection field allowlists, duplicate `add` rejection, `_meta` provenance preservation, hardened backup restoration with pre-import safety snapshots, story-node boundary documentation, dependency cleanup, `README.md`, and expanded reproducible verification (`npm test`). |
| **Phase 2** | Proposed (Not Started) | Re-pin read-only snapshot to include `src/data/chapter1Extended.ts` and `src/data/chapters2to5.ts`; build read/write authoring for playable `StoryNode`, `StoryLine`, `StoryChoice`, and `ChoiceEffect` graphs with flag and ending-reachability validation. |
| **Phase 3** | Deferred | Connect Map Studio and Encounter Builder directly to real WET-PAINT canon data (grid encounters, card duels, Kajal Bunder locations). |
| **Future / Optional** | Frozen Previews | Dice Lab, Rulebook Press, Wiki Graph, 3D Miniature (`three` kept solely for this frozen preview), Pixel Card, Name Forge. |

## Proposed Phase 2 Story Architecture (Reference Only)

Phase 1.1 documents the contract shape in `src/types/storyProposal.ts` without implementing any scene editor UI:

```text
spiralviral/WET-PAINT (Read-Only Source Files)
├── src/data/story.ts               (indexed in Phase 1 manifest)
├── src/data/chapter1Extended.ts    (to be indexed in Phase 2 re-pin)
└── src/data/chapters2to5.ts        (to be indexed in Phase 2 re-pin)
                │
                ▼
ProposedStoryNode
├── id, chapter, title, location, timeOfDay, clockLabel, art
├── lines: ProposedStoryLine[]
│   └── id, kind ('caption'|'narration'|'dialogue'|'message'), speaker?, text
├── choices: ProposedStoryChoice[]
│   ├── id, label, detail, dangerNote, effectSummary
│   ├── nextNodeId?, startCombat?, requiresFlag?, hideIfFlag?
│   ├── isInspect?, inspectText?, setFlagOnInspect?, addItemOnInspect?
│   └── effects?: ProposedChoiceEffect
│       └── traits?, trust?, debt?, witnesses?, composure?, flags?, addItem?, removeItemId?
└── _meta?: { sourceFile, sourceCommit, canonStatus }
```

## Boundaries

- `spiralviral/WET-PAINT` remains strictly read-only from this workbench.
- Wet Paint Studio never pushes directly to `main`; reviewed outputs are applied manually on a separate branch.
- Zero AI provider SDKs, API keys, or backend servers are required for the core Studio workflow.
