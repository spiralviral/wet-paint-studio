# Phase 0 — Shared Production Contract & Baseline Freeze

**Frozen code baseline:** `eef4a90e51e0dd2ba20d3a19b4bd5c8741eedc10`  
**Shared documentation branch:** `work/ch2-5-completion`  
**PR #1:** remains open, draft and unmerged.  
**Canonical narrative:** Story Bible Version 3.3.

This is the operating contract between Google AI Studio (gameplay/application) and GPT (visual/audio production). It authorizes parallel work only within the boundaries below. Phase 0 documentation does not authorize gameplay or canon changes.

## 1. Baseline and corrective action

### Frozen baseline

The gameplay/content baseline is exactly commit `eef4a90e51e0dd2ba20d3a19b4bd5c8741eedc10`. The Phase 0 documentation commits on `work/ch2-5-completion` are documentation-only; no `src/**` or runtime configuration files were changed.

The correct frozen-tree inventory is:
- 42 story nodes, including the five ending scenes and Lodger epilogue.
- 19 declared `ArtId` strings, 18 of which are used in those nodes.
- Six portrait identities.
- Four existing clue-inset kinds.
- Five encounter presentation packages to preserve: one Chapter 1 menu fight, two grid encounters and two card duels.

See `docs/PHASE0_ASSET_MANIFEST.md` for the node-by-node source inventory.

### Google AI Studio commit correction

The AI Studio snapshot was mistakenly committed to `main` as `a39e9536f6978bcbb71b620368cb31d622dc8fcd`. It was based on parent `5ad436885b0822e0fd0bae42a8277f08e47fec68`, not the requested frozen branch. Its source tree and story data were from a different project state. The commit included mismatched Phase 0 claims and runtime edits to `App.tsx`, game engines and types.

That commit has been reversed by a new, history-preserving revert commit `067299da7e7c63d773b032fa77f6b6cfb0889c43` on `main`. No force push or history rewrite was used. `main` is restored to the content tree at the original parent; the Phase 0 work continues on `work/ch2-5-completion` from the frozen baseline.

Do not reintroduce the AI Studio `presentationBridge`, `betrayalLogic`, encounter type changes, story node edits or incorrect manifest. They must be re-evaluated against the frozen branch if a later phase genuinely needs them.

### Canon reconciliation

The canonical file in the frozen branch is `public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md`, Version 3.3. `docs/WORLD_CANON.md` governs setting names and visible character identities.

Examples of legacy code IDs that must not be mistaken for visible names:
- `nira` is Aoife Mensah.
- `more` is Rafael Zhang.
- `jadhav` is Samir Petrov.

Never display internal identifiers as canonical names. The AI Studio draft manifest's “Nira Sawant”, “Registrar Prakash Sable”, Dr. Anu / Asha / Kabir mapping and other older names are not authority over Story Bible 3.3. Do not rename any story data as part of visual work.

## 2. Branch and integration policy

The shared branch `work/ch2-5-completion` holds the frozen source tree plus Phase 0 documentation-only commits. Create both independent agent branches from its current Phase 0 documentation head:

- `work/aistudio-gameplay` — Google AI Studio.
- `work/gpt-visual-audio` — GPT.

The source files on both agent branches must initially be byte-for-byte identical to baseline `eef4a90e`; only the shared Phase 0 documents are additional.

Integration direction is agent branch → `work/ch2-5-completion`, after review, tests and conflict resolution. Neither agent commits directly to `main`. Do not merge PR #1, close it, mark it ready, force-push, reset or rewrite its history without separate explicit instruction. Keep PR #1 draft and unmerged.

Each phase should have its own reviewable commit and verification evidence. New source files must remain at or below 500 lines. Existing oversized files must not be expanded casually; extract focused modules first.

## 3. Ownership matrix

### Google AI Studio — gameplay and application owner

AI Studio owns:
- `src/App.tsx`: game state, screen routing, node/encounter transitions, calling presentation APIs and mounting presentation components.
- `src/data/**`: StoryNode definitions, choices, chapter data, character/companion data, encounter data, ending data and gameplay content.
- `src/game/**` for gameplay: game rules, story/combat engines, grid/card duel rules, seeded Director, game RNG, progression, save/load, migrations, fixtures and gameplay logic.
- `src/types/game.ts`: authoritative game-state types, StoryNode types and `ArtId` union.
- Functional behaviour of `ChapterSelectModal.tsx`, `TutorialModal.tsx` and `SaveLoadModal.tsx`.
- Gameplay behaviour and interaction logic in combat/story UI components.
- Gameplay tests, browser smoke tests, Chapter Select fixtures and release evidence.

AI Studio owns all edits that affect game rules, flags, save shape, RNG advancement, node routing, character identity, choice availability and endings.

### GPT — visual, weather, typography and audio owner

GPT owns:
- `src/components/SceneArt.tsx`, `LegacySceneArt.tsx`, `DitherCanvas.tsx`, `Portraits.tsx`, and `src/components/sceneArt/**`.
- Visual presentation in new modules under `src/components/visual/**`.
- `src/components/AudioMixerModal.tsx` for mixer presentation and controls over the audio API.
- `src/game/sound.ts` and new focused audio modules under `src/game/audio/**`.
- `src/game/nightBleed.ts` and renderer-facing colour-bleed treatment; any change to bleed IDs or game triggers requires AI Studio coordination.
- New `src/game/sceneProfiles.ts` (planned) and related presentation-only scene profile data.
- `src/index.css` for art direction, print textures, typography, panel composition, weather layers, keyframes and presentation motion.
- Original illustration, portrait, clue and encounter artwork; visual/audio regression tests.

GPT does not edit `src/App.tsx`, `src/data/**`, `src/types/game.ts`, gameplay engines, ending evaluators, save logic or the game RNG. GPT proposes new art keys and API requirements; AI Studio applies approved game-data/type wiring.

### Shared — agree before editing

- `src/components/StoryView.tsx`, `CombatView.tsx`, `GridCombatView.tsx`, `CardDuelView.tsx`, `SummaryView.tsx`, `TitleScreen.tsx`, and `SideLedgerModal.tsx`.
- Any cross-agent TypeScript interface used on both sides.
- Changes that affect both responsive layout and gameplay interaction.
- README and shared production documentation.

Default integration rule: the owner of behaviour edits the integration point; the other agent supplies a component/API and reviews the diff. Do not have both agents edit the same shared file concurrently.

## 4. Visual interface contract

### Existing scene-art API — preserve

Current `SceneArt` props:
```ts
interface SceneArtProps {
  art: ArtId;
  bleed?: NightBleedId;
  bleedIntensity?: number;
  className?: string;
  label?: string;
}
```

`StoryView` passes `node.art`, the current bleed and bleed intensity. Existing StoryNode IDs and the `ArtId` union remain authoritative in AI Studio-owned files. GPT can replace or extend rendering while retaining compatibility with existing props.

If further scene context is required, add only optional, read-only props through a coordinated contract. Never infer story facts from the illustration or use a presentation layer to mutate game state.

### Existing portrait API — preserve

Current `Portrait` accepts:
- `who: PortraitWho`
- `expression?: AnyExpression`
- `size?: 'sm' | 'md' | 'lg'`
- `bleed?: NightBleedId`
- `bleedIntensity?: number`
- `label?: string`

Existing IDs: `milo`, `nira`, `more`, `jadhav`, `biscuit`, `better_milo`. New portrait IDs and scene appearances are proposed by GPT and registered by AI Studio in character/game data only after the mapping is agreed.

### Existing clue inset API — preserve

Current `ClueInsetPanel` supports `receipt`, `nails`, `mud` and `stamp`. Additional kinds must map to evidence that already exists in the game. GPT owns the artwork; AI Studio controls which evidence is present and where the inset appears.

### Read-only visual context — agreed shape for later implementation

The application may provide a read-only context object to visual components when needed. This is an interface contract, not an instruction to add a new runtime bridge during Phase 0:

```ts
interface ScenePresentationContext {
  nodeId: string;
  chapter: number;
  location: string;
  clockLabel: string;
  timeOfDay: 'Morning' | 'Afternoon' | 'Night';
  visualSeedKey: string;
  reducedMotion: boolean;
}
```

- Construct from existing `GameState` and `StoryNode` values in AI Studio-owned application code.
- The visual seed is a pure hash derived from the saved game seed plus stable node identity. It must not call or advance the game RNG.
- Visual components receive it read-only. They may use their own deterministic visual substreams.
- Any encounter-specific presentation context must similarly be a read-only projection of the existing combat state.
- The interface can be revised jointly before implementation; no agent may expand it unilaterally.

## 5. Audio interface contract

### Existing API — preserve compatibility

Existing music moods: `jazz | investigation | magic | dread`.

Existing volume channels: `master | jazz | drone | rain | footsteps | dice | hits`.

Preserve:
- `ensureStarted()`, `subscribe()`, `muted`, `volumes`, `mood`, `isStarted`.
- `setSceneMood(mood, fadeSeconds)`, `setVolume(channel, value)`, `resetVolumes()`.
- `click()`, `dice()`, `hit()`, `scar()`, `footsteps()`, `magic()`, `success()`, `save()`.

Maintain local mute and volume persistence under the existing `wet_paint_audio_v1` key. Preserve first-gesture AudioContext unlocking and the existing mixer behaviour.

### Planned scene-aware extension — Phase 4 implementation

GPT may propose and implement the presentation-side audio API while preserving every existing method. The target capabilities are:

- Set scene music mood and smooth transition.
- Set a weather/ambience intensity in the range 0–1, with a fade duration.
- Select location ambience layers (for example rail, pump, clinic ventilation, cistern drip, harbour wind or bell mechanism).
- Trigger typed one-shot scene-entry foley (for example train horn, shutter, coins, water movement, paper tear, teacup or bell strike).
- Trigger gameplay action SFX from actual game events, not visual animation timing.

The interface must enforce:
1. App/gameplay code owns event timing and tells the audio engine when a scene is entered or an action resolves.
2. A scene-entry foley cue fires once per scene-entry key, not on every React render.
3. Audio randomness is private to audio and must never read, mutate or advance gameplay RNG.
4. All synthesis and assets remain local/offline. No network calls, API keys, streamed music or downloaded runtime audio.
5. Reduced-motion/accessibility settings and mute/volume controls are respected.
6. The current `MusicMood` and volume-channel values remain backward compatible unless both agents approve a migration.

The shared audio profile shape for Phase 4 is:

```ts
type WeatherBedId =
  | 'none'
  | 'drizzle'
  | 'downpour'
  | 'gale'
  | 'interior_rain'
  | 'cistern_drip'
  | 'sunrise_air';

type AmbientLayerId =
  | 'city_traffic'
  | 'ceiling_fan'
  | 'rail_movement'
  | 'orchard_night'
  | 'sluice_water'
  | 'pump_machinery'
  | 'cistern_drip'
  | 'clinic_ventilation'
  | 'cinema_room'
  | 'harbour_wind'
  | 'archive_resonance'
  | 'gallery_room'
  | 'crowd'
  | 'bell_mechanism'
  | 'seawall_wind';

type SceneFoleyCue =
  | 'train_horn'
  | 'shutter'
  | 'coins'
  | 'frogs'
  | 'water_slosh'
  | 'pump_start'
  | 'clinic_door'
  | 'projector_start'
  | 'paper_tear'
  | 'teacup'
  | 'stamp'
  | 'bolt'
  | 'bell_toll'
  | 'rope_strain'
  | 'thunder';

interface SceneAudioProfile {
  mood: MusicMood;
  weather: { bed: WeatherBedId; intensity01: number };
  ambience: ReadonlyArray<{ id: AmbientLayerId; intensity01: number }>;
  entryFoley?: readonly SceneFoleyCue[];
}
```

Target public extension (all backward-compatible with the existing API):

```ts
sound.applySceneProfile(profile: SceneAudioProfile, sceneEntryKey: string): void;
sound.setWeatherIntensity(intensity01: number, fadeSeconds?: number): void;
sound.setAmbienceLayers(
  layers: ReadonlyArray<{ id: AmbientLayerId; intensity01: number }>,
  fadeSeconds?: number
): void;
sound.playSceneFoley(cue: SceneFoleyCue, eventKey: string): void;
```

`sceneEntryKey` and `eventKey` are stable event identifiers used to prevent duplicate cues when React effects re-run. AI Studio sends calls only on real scene entry / game-event resolution; GPT owns the audio implementation and its local persistence details.

These are agreed target interfaces, not code already present in the frozen baseline. Phase 0 does not claim scene-aware audio functionality is implemented.

## 6. Determinism, canon and quality rules

- Story Bible 3.3 and `docs/WORLD_CANON.md` are binding. No new plot facts, factions, motivations, names or places through artwork/audio.
- Preserve existing IDs, choice IDs, flags, encounter rules, saves, save migrations, replay modes and ending priority.
- Presentation must not mutate gameplay state or use the main gameplay RNG.
- Game-state determinism is mandatory; identical ambient noise samples are not. Audio and visual substreams are independent.
- Hard-edged black/white/red noir identity remains the base. Red remains a deliberate narrative accent, not a general decorative palette. Authored drug-night colour bleeds retain their existing meaning.
- No stock assets, remote fonts, external runtime resources, analytics, cloud saves, Gemini/API dependency or new npm dependency without explicit approval.
- Do not import the SyntaxStep 2 engine wholesale. Reimplement only selected local print techniques in WET-PAINT-owned modules.
- Every new source file is at most 500 lines. Refactor overlong files instead of extending them.

## 7. Ownership and sign-off checklist

- [x] Source baseline identified and frozen at `eef4a90e`.
- [x] Scene-to-art inventory corrected against the frozen branch.
- [x] Story Bible 3.3 and WORLD_CANON authority recorded.
- [x] Existing visual and audio entry points documented.
- [x] Gameplay / visual-audio / shared ownership boundaries defined.
- [x] Incorrect AI Studio commit to `main` reversed with a new non-force-pushed revert commit.
- [x] Both agent branches exist at the same Phase 0 documentation head.
- [ ] Both agents acknowledge the file boundaries and interface contract.

**Phase 0 status:** repository setup and branch isolation are complete. The source baseline is unchanged on both agent branches. Formal agent acknowledgement is the remaining sign-off item. The technical lead treats this contract as binding; work must not cross ownership boundaries.
