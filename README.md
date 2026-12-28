# Wet Paint Studio

**Wet Paint Studio** is a standalone, local-first authoring, inspection, validation, and packaging workbench for **`spiralviral/WET-PAINT`**.

It uses a manual exchange with ChatGPT as the design and technical authority. Studio does not require Gemini, another AI API, an API key, OAuth, a backend server, or direct write access to the game repository. It never pushes changes to WET-PAINT.

## Repository isolation & pinned source

- **Source repository:** `spiralviral/WET-PAINT` (read-only)
- **Pinned source branch:** `work/gpt-visual-audio`
- **Pinned commit:** `2ee01cd31d761134db39d4f8653f1a9519feb72d`
- **Pinned game version:** `2`
- **Manifest:** `public/canon/source-hashes.json` — 28 source files with full SHA-256 digests and byte lengths.
- **Governing canon:** Story Bible 3.3 and `WORLD_CANON.md`.

This is a point-in-time source snapshot. A future game commit requires a deliberate Studio re-pin; Studio does not silently follow a moving branch.

## Local setup

Install dependencies and start the local development server:

```bash
bun install
bun run dev
```

Or with npm:

```bash
npm install
npm run dev
```

## Current capabilities

### Canon Browser
Searchable, status-filterable reference for rules, traits and skills, scars, pockets, relics and canvases, rumours and Thirtieth Name clues, companions and characters, locations, chapter summaries, encounter formats, endings, and replay modes. Records retain source-file, commit, and hash provenance.

The structured `chapters` collection remains a five-chapter summary. It is not a parsed scene editor.

### Game Pack Exchange
Exports the structured Game Pack and read-only source references:

1. `wet-paint-game-pack.json` — structured canon and Studio-only drafts.
2. `Wet_Paint_story_bible_3e81b42c.md` — exact Story Bible 3.3.
3. `WORLD_CANON.md` — governing names, setting, and world rules.
4. `PHASE0_ASSET_MANIFEST.md` — authoritative list of planned game art and asset requirements.
5. `PHASE0_INTEGRATION_CONTRACT.md` — asset dimensions, formats, IDs, ownership, and runtime integration rules.
6. `wet-paint-playable-story-source.json` — commit-pinned source for playable story nodes, chapter branches, reactions, betrayals, and ending nodes.
7. `manifest.json` — source branch, commit and full SHA-256 file hashes.
8. `contracts.d.ts` — TypeScript contracts from the same game commit.
9. `chatgpt-authoring-prompt.md` — generated instructions for a safe manual handoff.

The playable-story bundle is reference material, not an importable mutation format. Studio does not yet provide a playable scene/choice graph editor.

Imports accept structured `ProposedChangeSet` JSON only. Validation includes repository/version/commit/hash checks, destination-path and field allowlists, ID checks, duplicate-add rejection, provenance protection, mechanical range checks, and canon guardrails. Each operation must be explicitly selected before it can be applied.

### Backups & revision history
Studio persists locally using IndexedDB with a localStorage fallback. Change sets create automatic pre-apply snapshots. Full backup archives are validated against the exact pinned commit, game version, and complete 28-file source manifest, and receive a pre-import safety snapshot. Cross-commit or source-manifest-mismatch restores are rejected.

A workspace saved against an older game pin is detected and blocked from Canon Browser and Game Pack operations. Export its full backup before using **Reset to Pin**; reset preserves the old canon and drafts as a backup, but that old snapshot cannot be restored over the new source pin.

## Manual ChatGPT workflow

1. In **Game Pack → Export for ChatGPT**, download all nine files listed above.
2. Attach the nine files and use the generated prompt.
3. Ask ChatGPT for only a valid JSON `ProposedChangeSet`. The structured Game Pack is the editable canon contract; Story Bible, WORLD_CANON, and playable source bundle are read-only references.
4. Import the JSON in **Game Pack → Import & Diff**.
5. Review every operation. Nothing is preselected. Explicitly select only changes you approve.
6. Apply selected operations. Studio creates a pre-apply backup and produces a destination-mapped report.
7. Review that report and apply the approved changes manually on a branch of `spiralviral/WET-PAINT`. Studio never writes to the game repository.

## Boundaries & limitations

- `spiralviral/WET-PAINT` is strictly read-only from Studio.
- Playable story source is bundled for inspection, but story-node indexing, graph editing, and flag/ending reachability validation are not implemented.
- Map Studio, Encounter Builder, Dice Lab, Character Sheet, Rulebook Press, Wiki Graph, 3D Miniature, Pixel Card, and Name Forge are isolated Studio-only previews. They are not yet accepted runtime asset production tools.
- No remote runtime assets, API providers, cloud saves, analytics, or direct game-repository writes are part of this workflow.

## Verification

Run the reproducible verification suite, TypeScript typecheck, and production build:

```bash
npm test
npm run lint
npm run build
```

Or with Bun:

```bash
bun run test
bun run lint
bun run build
```

These commands still need to be run against this Phase 1.2 branch before it is treated as verified. See [docs/ROADMAP.md](docs/ROADMAP.md) for status and the remaining verification gate.
