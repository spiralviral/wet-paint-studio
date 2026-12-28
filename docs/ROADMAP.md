# Wet Paint Studio — Implementation Roadmap

## Milestone status

| Phase | Status | Summary |
| :--- | :--- | :--- |
| **Phase 1** | Complete | Local-first Studio shell, Canon Browser, manual Game Pack exchange, IndexedDB workspace and isolated v1 creative previews. |
| **Phase 1.1** | Complete | Full SHA-256 manifest structure, strict import validation, destination and field allowlists, provenance preservation, backup import hardening, and reproducible verification suite. |
| **Phase 1.2** | Implemented · verification pending | Re-pinned to active WET-PAINT commit `2ee01cd31d761134db39d4f8653f1a9519feb72d`; refreshed Story Bible and WORLD_CANON; rebuilt the structured canon snapshot; added a 28-file source manifest and read-only playable-story source bundle; aligned story contracts; made operation approval opt-in; blocked stale workspace exchange and cross-commit backup restores; preserved old data during reset. |
| **Phase 2** | Proposed · not started | Parse and index the playable StoryNode graph from the pinned source bundle; design a scene/choice editor with flag validation and ending reachability checks. |
| **Phase 3** | Deferred | Rebuild Map Studio and Encounter Builder around actual WET-PAINT encounter and location data, then define runtime-ready exports and acceptance checks. |
| **Future / optional** | Frozen previews | Dice Lab, Rulebook Press, Wiki Graph, 3D Miniature, Pixel Card, Name Forge. |

## Phase 1.2 source pin

- Repository: `spiralviral/WET-PAINT`
- Branch: `work/gpt-visual-audio`
- Commit: `2ee01cd31d761134db39d4f8653f1a9519feb72d`
- Game version: `2`
- Manifest: `public/canon/source-hashes.json` (28 entries, full SHA-256 digests).

The Studio exports pinned copies of Story Bible 3.3, WORLD_CANON, the Phase 0 asset manifest, and the Phase 0 integration contract. The 28-file manifest covers those source documents plus game types, current mechanic and canon data sources, chapter graph modules, betrayal/reaction sources, ending nodes, and alignment/journal data.

`public/canon/playable-story-source.json` carries nine source files as a read-only, commit-pinned reference bundle for ChatGPT. It does not execute inside Studio, feed the legacy preview tools, or create a scene editor.

## Manual production exchange

```text
WET-PAINT active branch (read-only)
        |
        +--> Story Bible 3.3 + WORLD_CANON
        |
        +--> 28-file SHA-256 source manifest
        |
        +--> 9-file playable story source bundle
        |
        v
Wet Paint Studio Game Pack
        |
        v
ChatGPT proposal JSON
        |
        v
Studio validation + side-by-side diff
        |
        v
Human explicitly selects approved operations
        |
        v
Backup + reviewed destination-mapped report
        |
        v
Manual application on a separate WET-PAINT branch
```

## Safety rules

- WET-PAINT remains strictly read-only from Studio.
- Game Pack operations start unchecked and require explicit selection.
- Imports must match the exact pinned commit and game version; hash mismatches are shown as stale.
- Full backup restores must match the exact pinned game commit, game version, and all 28 source-file hashes.
- Old local workspaces cannot use the Canon Browser or Game Pack exchange. Export a full backup before **Reset to Pin**; the reset retains the old canon and drafts in a stale, export-only snapshot.
- Studio never pushes directly to game `main`, and it does not merge branches.
- No provider SDK, API key, server backend, cloud persistence, or runtime network dependency is required.

## Remaining verification gate

The Phase 1.2 source changes are committed to `work/gpt-phase1-2-canon-sync`. The following must pass before the milestone is called verified:

```bash
npm test
npm run lint
npm run build
```

No test, typecheck, production build, or browser QA has yet been executed against this branch in this session.
