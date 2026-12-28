# Wet Paint Studio

**Wet Paint Studio** is a standalone, local-first authoring, inspection, validation, and packaging workbench for **`spiralviral/WET-PAINT`**.

It is designed around a strict manual exchange between the human creator and **ChatGPT** (acting as the project’s design and technical authority). Wet Paint Studio does **not** require Gemini, another AI API, an API key, OAuth, or a backend server, and it never modifies or pushes directly to the `WET-PAINT` game repository.

## Repository Isolation & Pinned Baseline

- **Source of truth:** `spiralviral/WET-PAINT` (read-only)
- **Pinned baseline commit:** `6e6939d96ad472bacea271a410ad1911a017be3b`
- **Pinned Game Version:** `2` (tracked separately from Game Pack `schemaVersion: "1.0.0"`)
- **Authoritative file manifest:** `public/canon/source-hashes.json` (15 files, full 64-character SHA-256 hex digests)

## Local Setup

Install dependencies and start the local development server:

```bash
bun install
bun run dev
```

(Or with npm: `npm install && npm run dev`.)

## Current Capabilities (Phase 1 & Phase 1.1)

- **Canon Browser (12 categories):** Searchable, status-filterable reference covering the verbatim Story Bible (`Wet_Paint_story_bible_3e81b42c.md`), chapter summaries, characters and companions, locations, core rules, traits & skills, Ten Pockets & scars, relics & canvases, city time & factions, rumours & Thirtieth Name clues, encounters & endings, and all 5 replay modes (including `standard`). Each record displays its source file, pinned commit SHA, and full 64-character SHA-256 hash.
- **AI Game Pack Exchange:**
  - Exports `wet-paint-game-pack.json`, the exact read-only Story Bible Markdown, `manifest.json` (with full SHA-256 digests), `contracts.d.ts`, and a generated ChatGPT authoring prompt.
  - Imports structured `ProposedChangeSet` JSON with strict validation, stale-revision detection (commit SHA + full 64-character file hashes), collection-specific `targetSourceFile` allowlists, per-collection field allowlists, duplicate `add` rejection, `_meta` provenance protection, mechanical range checks, canon guardrails against invented clues/lies/endings, side-by-side field-level diffs, and per-operation accept/reject controls.
- **Revision History & Backups:**
  - Local-first persistence via IndexedDB (`wet_paint_studio_db`) with `localStorage` fallback.
  - Automatic pre-apply snapshots before every accepted change set, one-click undo/restore, explicit full backup export/import with schema/repository/structural validation, and an automatic pre-import safety snapshot before replacing the workspace.

## Manual ChatGPT Workflow

### 1. Export a Game Pack
1. Open **Game Pack** → **1. Export for ChatGPT**.
2. Download all 5 files (`wet-paint-game-pack.json`, `Wet_Paint_story_bible_3e81b42c.md`, `manifest.json`, `contracts.d.ts`, and `chatgpt-authoring-prompt.md`).

### 2. How ChatGPT Should Work With the Export
- Attach the downloaded bundle to ChatGPT and paste the generated prompt.
- ChatGPT should treat `wet-paint-game-pack.json` as the structured source of truth and `Wet_Paint_story_bible_3e81b42c.md` as a read-only companion (never a mutation format).
- ChatGPT must follow the Story Bible writing rules—in particular, **never invent a new clue, lie, or ending**—and return **only** a valid JSON `ProposedChangeSet` (`kind: "wet_paint_change_set"`) matching the pinned `baseRepo`, `baseCommitSha`, `baseGameVersion`, `schemaVersion`, full 64-character `baseFileHashes`, allowed `targetSourceFile` values, and allowed collection fields.
- To update an existing record, use `action: "modify"` (duplicate `action: "add"` operations are rejected). Do not include `_meta`, unknown properties, or executable fields.

### 3. Import & Review Proposed Changes
1. Open **Game Pack** → **2. Import & Diff**.
2. Upload or paste the returned JSON. Raw Markdown, malformed JSON, unsafe keys, mismatched repos/game versions, invalid/truncated hashes, unknown fields, and unauthorized file paths are rejected before apply.
3. Inspect the Added/Modified/Deleted/Error/Warning summary, stale-revision banner (if triggered), and side-by-side field-level diffs.
4. Approve or reject individual operations, then click **Apply Approved Change(s)**. An automatic backup is created first.
5. Open **3. Reviewed Output** to download the updated Game Pack JSON and destination-mapped change report Markdown for manual review and application on a branch of `spiralviral/WET-PAINT`.

## Known Limitations & Story Data Boundary

The current `chapters` canon collection contains **5 chapter summaries only** from the Story Bible. It does **not** contain the complete playable story-node graph, which is spread across:

- `src/data/story.ts` (indexed in Phase 1 manifest)
- `src/data/chapter1Extended.ts` (not yet indexed in Phase 1 manifest)
- `src/data/chapters2to5.ts` (not yet indexed in Phase 1 manifest)

Do not treat chapter summary edits as safe edits to individual playable scenes or choices. Proposal-only TypeScript contracts mirroring `public/canon/contracts.d.ts` (`ProposedStoryNode`, `ProposedStoryLine`, `ProposedStoryChoice`, `ProposedChoiceEffect`) are documented in `src/types/storyProposal.ts` for Phase 2.

## Deferred Items

- **Phase 2 (Proposed):** Playable story-node indexing (re-pinned manifest including `chapter1Extended.ts` and `chapters2to5.ts`), scene/choice graph editor, and flag/ending consistency validation.
- **Phase 3 (Deferred):** Upgrading the game-tailored Map Studio and Encounter Builder to consume real canon data.
- **Frozen Studio-Only Previews:** Earlier v1 creative prototypes (Map Studio, Encounters, Dice Lab, Character Sheet, Rulebook Press, Wiki Graph, 3D Miniature, Pixel Card, Name Forge) remain isolated under *Deferred · Studio-Only Previews* and do not read from or mutate WET-PAINT canon.

## Verification

Run the reproducible verification suite, TypeScript typecheck, and production build:

```bash
npm test
npm run lint
npm run build
```

With Bun:

```bash
bun run test
bun run lint
bun run build
```

See [docs/ROADMAP.md](docs/ROADMAP.md) for current milestone status and the proposed Phase 2 architecture.
