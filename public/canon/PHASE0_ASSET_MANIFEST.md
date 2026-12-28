# Phase 0 — Scene-to-Art, Portrait, Clue, Encounter & Audio Manifest

**Frozen code baseline:** `eef4a90e51e0dd2ba20d3a19b4bd5c8741eedc10`  
**Source branch:** `work/ch2-5-completion`  
**Canonical narrative:** `public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md`, 28 December 2026, Version 3.3.

This is the authoritative inventory for the visual/audio production effort. It records the exact node IDs, art IDs, visible setting references and presentation hooks in the frozen branch. Planned work is explicitly separated from currently implemented systems.

## 1. Verified baseline inventory

| Inventory | Frozen baseline |
| --- | ---: |
| Story nodes, including five ending scenes and the Lodger epilogue | 42 |
| Declared `ArtId` values | 19 |
| Distinct `ArtId` values used by story nodes | 18 |
| Declared but unused story `ArtId` | `police_roof` |
| Portrait identities (`PortraitWho`) | 6 |
| Existing clue-inset kinds | 4 |
| Bespoke location-art modules dispatched by `SceneArt` | 6 |
| Encounter presentations to preserve | 5 (one menu fight, two grid encounters, two card duels) |

The six bespoke location illustrations are Mistral Orchard, Saltline Underdrains, Nacre Clinic, Serein Cinema, Nacre Sluice Archive and Koru Bell Tower. `SceneArt` dispatches these through `LocationSceneArt`; all other current `ArtId` values use `LegacySceneArt`.

## 2. Complete story-node → current art manifest

The `ArtId` values are exact current `StoryNode.art` values. Reuse records existing behaviour; it is not an endorsement of that reuse as the finished art direction.

### Chapter 1 — Room 19 (7 nodes)

| Node ID | Location | Time | Current ArtId |
| --- | --- | --- | --- |
| `ch1_flat` | Milo’s flat | 7:00 AM | `flat_fan` |
| `ch1_room19` | 19 Orison Quay | 7:40 AM | `room19_inside` |
| `ch1_philos_bar` | The Lattice Room | 1:15 PM | `philos_bar` |
| `ch1_zoya_rooftop` | Terrace above Orison Quay | 11:20 PM | `zoya_rooftop` |
| `ch1_zoya_after` | Terrace landing | 12:40 AM | `zoya_silhouette` |
| `ch1_confession` | Orison Quay stair | 6:30 AM | `room19_door` |
| `ch1_interlude_nira` | Aoife’s desk · Rain on glass | 7:10 AM | `nira_interlude` |

### Chapter 2 — He Looked Fine / The Refuge (8 nodes)

| Node ID | Location | Time | Current ArtId |
| --- | --- | --- | --- |
| `ch2_station` | Veyra Quay Loop Line platform | 8:10 AM | `aftermath` |
| `ch2_pillai` | Night Pharmacy Arcade landing | 12:20 PM | `philos_bar` |
| `ch2_orchard_mushrooms` | Orchard behind the Ravelin Turbine Yards | 10:45 PM | `mistral_orchard` |
| `ch2_grid_chase` | Saltline Underdrains | 11:40 PM | `saltline_underdrains` |
| `ch2_refuge` | Dry cistern behind the Saltline Terraces | 12:30 AM | `room19_inside` |
| `ch2_refuge_requests` | Kestrel Cistern Refuge | 12:32 AM | `room19_inside` |
| `ch2_confession` | Footbridge over the flooded siding | 6:15 AM | `room19_door` |
| `ch2_interlude_philo` | The Lattice Room · Before opening | 7:00 AM | `philos_bar` |

### Chapter 3 — Ninety Days (7 nodes)

| Node ID | Location | Time | Current ArtId |
| --- | --- | --- | --- |
| `ch3_breakfast` | Aoife’s breakfast table | 8:30 AM | `flat_fan` |
| `ch3_clinic` | Nacre Civic Health Clinic · Second floor | 2:15 PM | `nacre_clinic` |
| `ch3_party_mdma` | Serein Cinema above the night pharmacy | 11:10 PM | `serein_cinema` |
| `ch3_nira_moment` | Serein Cinema landing | 12:05 AM | `zoya_silhouette` |
| `ch3_duel_choice` | Stairwell below the Serein Cinema | 12:40 AM | `title` |
| `ch3_confession` | Night Pharmacy awning · Dawn | 6:00 AM | `room19_door` |
| `ch3_interlude_better_milo` | Empty doorway | 6:15 AM | `lodger_seawall` |

### Chapter 4 — Underpainting (7 nodes)

| Node ID | Location | Time | Current ArtId |
| --- | --- | --- | --- |
| `ch4_safehouse` | Upper loft above the dry pump | 9:00 AM | `zoya_silhouette` |
| `ch4_sluice_archive` | Nacre Sluice Archive · Knee deep | 3:00 PM | `nacre_sluice_archive` |
| `ch4_records_lsd` | Aster Records Hall | 11:00 PM | `nira_interlude` |
| `ch4_mural_confession` | Gallery mural frame | 12:15 AM | `room19_door` |
| `ch4_brant_gallery` | Koru Bellhouse display gallery | 12:55 AM | `police_stairs` |
| `ch4_sable_offer` | Registrar’s veranda · Tea service | 5:45 AM | `lodger_seawall` |
| `ch4_interlude_sable` | Registrar’s desk · Rain on ledger | 6:10 AM | `nira_interlude` |

### Chapter 5 — Roll Call (7 nodes)

| Node ID | Location | Time | Current ArtId |
| --- | --- | --- | --- |
| `ch5_betrayals` | Koru Bellhouse steps · Before midnight | 11:40 PM | `title` |
| `ch5_stairs` | Koru Bellhouse stone stairway | 11:46 PM | `police_both` |
| `ch5_dmt_pillai` | Belfry ledge · With Bastian Nguyen | 11:51 PM | `zoya_rooftop` |
| `ch5_final_fights` | Koru Bell Tower gallery | 11:56 PM | `koru_bell_tower` |
| `ch5_last_confession` | Belfry rail | 11:59 PM | `room19_door` |
| `ch5_interlude_biscuit` | Koru Bellhouse bottom step · Midnight | 12:00 AM | `aftermath` |
| `ch5_choose_ending` | Koru Bellhouse roof · Midnight | 12:01 AM | `lodger_seawall` |

### Endings and Lodger epilogue (6 nodes)

| Node ID | Location | Time | Current ArtId |
| --- | --- | --- | --- |
| `end_names_read` | Koru Bellhouse steps · Dawn rain | 5:30 AM | `aftermath` |
| `end_official_truth` | Sessions court · Morning | 9:00 AM | `nira_interlude` |
| `end_broken_bell` | Over Veyra Quay · First light | 5:15 AM | `title` |
| `end_new_registrar` | Registrar’s desk · Rain outside | 8:00 AM | `philos_bar` |
| `end_better_man` | Aoife’s doorway · Reflected in wet glass | 7:30 AM | `zoya_silhouette` |
| `end_lodger_question` | Veyra Quay seawall · Sunrise | 6:20 AM | `lodger_seawall` |

## 3. Existing scene-art reuse to resolve

- `aftermath`: Chapter 2 station, Chapter 5 Biscuit interlude and Names Read ending.
- `philos_bar`: Chapter 1 Lattice Room, Chapter 2 Pillai landing and Mina interlude, and New Registrar ending.
- `room19_inside`: Chapter 1 Room 19 and both Chapter 2 refuge nodes.
- `room19_door`: confession scenes across Chapters 1–5.
- `nira_interlude`: Aoife’s Chapter 1 interlude, Chapter 4 Records Hall, Okoye’s interlude and Official Truth ending.
- `zoya_silhouette`: Chapter 1 terrace aftermath, Chapter 3 landing, Chapter 4 safehouse and Better Man ending.
- `lodger_seawall`: Better Milo interlude, Okoye offer, Chapter 5 ending-choice scene and Lodger epilogue.
- `zoya_rooftop`: Chapter 1 rooftop and Chapter 5 Behind the Bell.

**Chapter 1 protection:** preserve its existing authored visual identity unless a specific change is approved. Replacements for later chapters must not silently alter Chapter 1.

## 4. Planned full-bleed illustration target

The target is **23 full-bleed scene panels** for Chapters 2–5 and the endings: six substantial upgrades of existing location art and seventeen new compositions. This is a production target, not a claim that 23 panels currently exist.

| Chapter / set | Target panel | Node coverage | Planned work |
| --- | --- | --- | --- |
| Chapter 2 | Station platform | `ch2_station` | New |
| Chapter 2 | Pillai landing | `ch2_pillai` | New |
| Chapter 2 | Mistral Orchard | `ch2_orchard_mushrooms` | Upgrade existing |
| Chapter 2 | Saltline Underdrains | `ch2_grid_chase` | Upgrade existing |
| Chapter 2 | Refuge / cistern | `ch2_refuge`, `ch2_refuge_requests` | New |
| Chapter 3 | Breakfast table | `ch3_breakfast` | New |
| Chapter 3 | Nacre Clinic | `ch3_clinic` | Upgrade existing |
| Chapter 3 | Serein Cinema | `ch3_party_mdma`, `ch3_nira_moment` | Upgrade existing |
| Chapter 3 | Better Milo stairwell | `ch3_duel_choice` | New |
| Chapter 4 | Safehouse | `ch4_safehouse` | New |
| Chapter 4 | Nacre Sluice Archive | `ch4_sluice_archive` | Upgrade existing |
| Chapter 4 | Aster Records Hall | `ch4_records_lsd` | New |
| Chapter 4 | Mural gallery | `ch4_mural_confession` | New |
| Chapter 4 | Okoye veranda | `ch4_sable_offer`, `ch4_interlude_sable` | New |
| Chapter 5 | Roll Call steps | `ch5_betrayals`, `ch5_stairs` | New |
| Chapter 5 | Behind the Bell | `ch5_dmt_pillai` | New |
| Chapter 5 | Koru Bell Tower / belfry | `ch5_final_fights`, `ch5_last_confession` | Upgrade existing |
| Ending | Names Read | `end_names_read` | New |
| Ending | Official Truth | `end_official_truth` | New |
| Ending | Broken Bell | `end_broken_bell` | New |
| Ending | New Registrar | `end_new_registrar` | New |
| Ending | The Better Man | `end_better_man` | New |
| Epilogue | Lodger at sunrise | `end_lodger_question` | New |

The six upgrades are the six current bespoke location panels: Mistral Orchard, Saltline Underdrains, Nacre Clinic, Serein Cinema, Nacre Sluice Archive and Koru Bell Tower.

## 5. Portrait production roster

**Existing identities (`PortraitWho`):**
- `milo` — Milo Okafor (5 expressions).
- `nira` — Aoife Mensah (4 expressions); `nira` is an internal legacy ID, not her visible name.
- `more` — Rafael Zhang (4 expressions).
- `jadhav` — Samir Petrov (4 expressions).
- `biscuit` — Biscuit (4 expressions).
- `better_milo` — Milo’s magical double (4 expressions).

**Planned new portrait series (eight, four expressions each):** Idris Mensah; Bastian Nguyen; Kofi Sokolov (Latch); Yuki Baptiste; Dr. Noor Oliveira; Lena Haddad; Marek Okoye; The Lodger. The Lodger is a separate identity from Bastian Nguyen; do not merge them. Target: 32 new expression drawings.

Stable character IDs and dialogue names remain AI Studio/game-data authority. GPT owns portrait illustration and rendering.

## 6. Clue inset and encounter packages

**Existing clue inset kinds accepted by `ClueInsetPanel`:** `receipt`, `nails`, `mud`, `stamp`. Current `StoryView` displays the receipt/nails pair on the opening flat and the mud/stamp pair on other ordinary story scenes.

**Planned:** ten additional evidence-specific clue illustrations. Before production, each proposed inset must be mapped to an existing clue/evidence item and its actual scene; do not create clues or evidence as an art requirement.

**Encounter presentation packages to produce (four):**
1. Chapter 2 Saltline Underdrains rescue: 8×8 flooded grid, waterline/tide, three residents, telegraphed pursuers and rescue actions.
2. Chapter 3 Better Milo card duel: the existing duel UI and authored double identity.
3. Chapter 4 Ndlovu / Brant gallery: 8×8 gallery, display cases, enemy roles, tells and evidence choices.
4. Chapter 5 Okoye card duel: the Order / Peace / Necessity / Grief exchange and existing duel rules.

Chapter 1's police menu fight is the fifth existing encounter presentation and must remain intact.

## 7. Audio and weather baseline

Current audio is generated locally through Web Audio; current music and effects do not depend on downloaded audio files.

| Existing interface | Frozen baseline |
| --- | --- |
| `MusicMood` | `jazz`, `investigation`, `magic`, `dread` |
| `VolumeChannel` | `master`, `jazz`, `drone`, `rain`, `footsteps`, `dice`, `hits` |
| Music controls | `ensureStarted()`, `setSceneMood(mood, fadeSeconds)` |
| Mixer controls | `subscribe()`, `muted`, `volumes`, `mood`, `isStarted`, `setVolume()`, `resetVolumes()` |
| SFX | `click()`, `dice()`, `hit()`, `scar()`, `footsteps()`, `magic()`, `success()`, `save()` |

Rain is a global continuous bed. `App.tsx` selects one broad mood based on bleed, screen, warning/combat state and a short list of story-node IDs.

**Not implemented in the frozen baseline:** scene-specific weather profiles, a typed scene-entry foley API, separate ambience layers per location, or a data-driven scene-to-audio profile. Those are production deliverables, not existing functionality.

Planned atmosphere families:
- Chapter 1: confined interiors, rain on glass, fan, distant traffic, stairwell and Lattice Room.
- Chapter 2: rail movement, storm orchard, sluice water, pumps and cistern.
- Chapter 3: breakfast room, clinic ventilation, cinema speakers and crowd.
- Chapter 4: harbour wind, submerged archive, paper handling, gallery and tea service.
- Chapter 5: crowd, bell mechanism, rope tension, wind, rain receding and dawn.

## 8. Source of truth and change control

- Plot, character identity, visible names and endings: Story Bible 3.3.
- Setting and canonical terminology: `docs/WORLD_CANON.md`.
- Current scene IDs and current art mapping: frozen chapter data listed above.
- Internal identifiers may remain historically named for save compatibility; user-facing labels must follow canon.
- GPT proposes new visual identifiers and supplies renderer assets; AI Studio applies approved keys to `src/types/game.ts` and story data.
- Visual/audio work cannot add plot facts, factions, motives, named people, evidence, or places.
