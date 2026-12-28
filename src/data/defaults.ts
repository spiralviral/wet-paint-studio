import type {
  BestiaryEntry,
  CharacterRecord,
  MapDocument,
  StudioWorkspace,
  SystemConfig,
  TerrainKind,
} from '../types/wetpaint';

export const DEFAULT_SYSTEM: SystemConfig = {
  gameTitle: 'WET PAINT',
  tagline: 'A painterly tabletop studio workbench for maps, odds, press-ready zines, figures, and living lore.',
  coreRoll: '2d6 + Stat',
  attributes: ['Stroke', 'Wash', 'Grit', 'Eye'],
  pools: [
    { name: 'Vital', base: 10, maxLabel: 'HP' },
    { name: 'Wet Ink', base: 6, maxLabel: 'Ink' },
  ],
  pigments: [
    { name: 'Ultramarine', hex: '#1D4ED8', domain: 'Depth, memory, warded glass' },
    { name: 'Cadmium', hex: '#C83E2B', domain: 'Heat, haste, ruptured seams' },
    { name: 'Ochre', hex: '#C28218', domain: 'Stone, weight, civic craft' },
    { name: 'Viridian', hex: '#1F6E52', domain: 'Growth, moss, slow ruin' },
    { name: 'Bone Black', hex: '#1E242B', domain: 'Shadow, outline, silence' },
    { name: 'Titanium', hex: '#CBD5E1', domain: 'Glare, erasure, blank canvas' },
  ],
  callings: [
    'Linewright',
    'Washbinder',
    'Palette Guard',
    'Gilder',
    'Scrubber',
    'Cartographer',
    'Kiln Keeper',
    'Ink Herald',
  ],
  factions: [
    'Guild of Cold Press',
    'The Drybrush Watch',
    'Ultramarine Choir',
    'Cadmium Freeholders',
    'Blank Margin Society',
  ],
  rulesNotes:
    'Edit these attributes, pigments, callings, and factions — or import a WET PAINT JSON ruleset from your repository — to retarget the Character Sheet, Encounters, Dice Lab, and Rulebook Press instantly.',
  sourceUrl: 'https://github.com/spiralviral/WET-PAINT',
};

function makeStarterDungeon(): MapDocument {
  const cols = 28;
  const rows = 18;
  const cells: TerrainKind[] = Array(cols * rows).fill('void');
  const setRect = (x0: number, y0: number, w: number, h: number, t: TerrainKind) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        if (x >= 0 && x < cols && y >= 0 && y < rows) cells[y * cols + x] = t;
      }
    }
  };

  // Entry gallery
  setRect(2, 6, 6, 6, 'floor');
  // West hallway
  setRect(8, 8, 3, 2, 'floor');
  // Central Pigment Atrium
  setRect(11, 4, 8, 10, 'stone');
  setRect(13, 6, 4, 6, 'wash_blue');
  // North alcove
  setRect(13, 1, 4, 3, 'floor');
  // South kiln room
  setRect(12, 14, 6, 3, 'wash_ochre');
  // East studio wing
  setRect(19, 8, 2, 2, 'floor');
  setRect(21, 5, 5, 8, 'floor');
  setRect(22, 10, 3, 2, 'wash_red');

  return {
    id: 'map_atrium',
    name: 'The Cobalt Atrium',
    cols,
    rows,
    mode: 'blueprint',
    gridScaleLabel: '1 sq = 5 ft',
    cells,
    stamps: [
      { id: 'st_1', x: 8, y: 8, kind: 'door', rotation: 0 },
      { id: 'st_2', x: 19, y: 8, kind: 'door', rotation: 0 },
      { id: 'st_3', x: 12, y: 5, kind: 'pillar', rotation: 0 },
      { id: 'st_4', x: 17, y: 5, kind: 'pillar', rotation: 0 },
      { id: 'st_5', x: 12, y: 12, kind: 'pillar', rotation: 0 },
      { id: 'st_6', x: 17, y: 12, kind: 'pillar', rotation: 0 },
      { id: 'st_7', x: 14, y: 1, kind: 'stairs', rotation: 0 },
      { id: 'st_8', x: 14, y: 8, kind: 'well', rotation: 0 },
      { id: 'st_9', x: 24, y: 6, kind: 'chest', rotation: 0 },
      { id: 'st_10', x: 4, y: 8, kind: 'altar', rotation: 0 },
    ],
    labels: [
      { id: 'lb_1', x: 5, y: 6.7, text: 'Drafting Entry', size: 'sm' },
      { id: 'lb_2', x: 15, y: 4.7, text: 'Cobalt Atrium', size: 'md' },
      { id: 'lb_3', x: 15, y: 15.5, text: 'Ochre Kiln', size: 'sm' },
      { id: 'lb_4', x: 23.5, y: 5.7, text: 'Master Vault', size: 'sm' },
    ],
    tokens: [
      { id: 'tk_1', x: 5, y: 9, label: 'M', color: '#1D4ED8' },
      { id: 'tk_2', x: 6, y: 9, label: 'S', color: '#1F6E52' },
      { id: 'tk_3', x: 16, y: 9, label: '1', color: '#C83E2B' },
      { id: 'tk_4', x: 22, y: 8, label: '2', color: '#1E242B' },
    ],
    layers: {
      grid: true,
      hatch: true,
      wash: true,
      stamps: true,
      labels: true,
      tokens: true,
    },
  };
}

function makePainterlyRegion(): MapDocument {
  const cols = 28;
  const rows = 18;
  const cells: TerrainKind[] = Array(cols * rows).fill('water');
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const dx = (x - 14) / 11;
      const dy = (y - 9) / 7;
      const wave = Math.sin(x * 0.55) * 0.14 + Math.cos(y * 0.7) * 0.12;
      const d = dx * dx + dy * dy + wave;
      if (d < 0.78) cells[y * cols + x] = 'grass';
      if (d < 0.36 && x > 10 && x < 19) cells[y * cols + x] = 'stone';
      if (y === 9 && x > 5 && x < 23) cells[y * cols + x] = 'road';
      if (x === 14 && y >= 5 && y <= 13) cells[y * cols + x] = 'road';
      if (d < 0.52 && x < 9) cells[y * cols + x] = 'wash_green';
      if (d < 0.62 && x > 18 && y < 9) cells[y * cols + x] = 'wash_ochre';
    }
  }
  return {
    id: 'map_basin',
    name: 'Cold-Press Archipelago',
    cols,
    rows,
    mode: 'painterly',
    gridScaleLabel: '1 hex = 2 mi',
    cells,
    stamps: [
      { id: 'ps_1', x: 9, y: 6, kind: 'tree', rotation: 0 },
      { id: 'ps_2', x: 8, y: 11, kind: 'tree', rotation: 0 },
      { id: 'ps_3', x: 10, y: 12, kind: 'tree', rotation: 0 },
      { id: 'ps_4', x: 14, y: 8, kind: 'ruin', rotation: 0 },
      { id: 'ps_5', x: 19, y: 7, kind: 'altar', rotation: 0 },
      { id: 'ps_6', x: 18, y: 12, kind: 'well', rotation: 0 },
    ],
    labels: [
      { id: 'pl_1', x: 14, y: 6.4, text: 'Sable Crossing', size: 'lg' },
      { id: 'pl_2', x: 8, y: 9.8, text: 'Viridian Fen', size: 'sm' },
      { id: 'pl_3', x: 20, y: 6.2, text: 'Ochre Quarry', size: 'sm' },
      { id: 'pl_4', x: 5, y: 3.5, text: 'Wash Sea', size: 'md' },
    ],
    tokens: [],
    layers: {
      grid: true,
      hatch: true,
      wash: true,
      stamps: true,
      labels: true,
      tokens: true,
    },
  };
}

export const DEFAULT_BESTIARY: BestiaryEntry[] = [
  {
    id: 'b_drip_imp',
    name: 'Cadmium Drip',
    role: 'Swarm',
    pigment: 'Cadmium',
    faction: 'Wild Pigment',
    threat: 1,
    crLabel: '1/4',
    hp: 6,
    armor: 1,
    attack: 'Blister Splash (1d4 burn)',
    special: 'Leaves slick crimson tracks; splits when struck with water.',
  },
  {
    id: 'b_contour_hound',
    name: 'Contour Hound',
    role: 'Skirmisher',
    pigment: 'Bone Black',
    faction: 'The Drybrush Watch',
    threat: 2,
    crLabel: '1/2',
    hp: 11,
    armor: 2,
    attack: 'Ink Bite (1d6+1)',
    special: 'Ignores dim light while hugging inked walls.',
  },
  {
    id: 'b_wash_wisp',
    name: 'Ultramarine Seep',
    role: 'Controller',
    pigment: 'Ultramarine',
    faction: 'Ultramarine Choir',
    threat: 2,
    crLabel: '1/2',
    hp: 9,
    armor: 0,
    attack: 'Blur Pulse (1d4 chill)',
    special: 'Target repeats their last movement or loses 1 Wet Ink.',
  },
  {
    id: 'b_ochre_sentinel',
    name: 'Ochre Sentinel',
    role: 'Brute',
    pigment: 'Ochre',
    faction: 'Guild of Cold Press',
    threat: 4,
    crLabel: '1',
    hp: 24,
    armor: 3,
    attack: 'Palette Ram (1d8+2)',
    special: 'Resists slicing strikes; cracks on blunt impact.',
  },
  {
    id: 'b_turpentine_sniper',
    name: 'Solvent Archer',
    role: 'Artillery',
    pigment: 'Titanium',
    faction: 'Blank Margin Society',
    threat: 3,
    crLabel: '1',
    hp: 12,
    armor: 1,
    attack: 'Thinner Bolt (1d8)',
    special: 'Strips one active pigment boon on a roll of 6.',
  },
  {
    id: 'b_moss_draper',
    name: 'Viridian Draper',
    role: 'Controller',
    pigment: 'Viridian',
    faction: 'Wild Pigment',
    threat: 4,
    crLabel: '2',
    hp: 20,
    armor: 1,
    attack: 'Canopy Lash (1d6+2)',
    special: 'Entangles one square in creeping gouache vines.',
  },
  {
    id: 'b_primer_golem',
    name: 'Gesso Colossus',
    role: 'Brute',
    pigment: 'Titanium',
    faction: 'Blank Margin Society',
    threat: 8,
    crLabel: '4',
    hp: 46,
    armor: 4,
    attack: 'Chalk Slam (2d6+3)',
    special: 'Hardens when struck by fire; absorbs 2 Ink per round nearby.',
  },
  {
    id: 'b_quill_duelist',
    name: 'Nib Duelist',
    role: 'Skirmisher',
    pigment: 'Bone Black',
    faction: 'The Drybrush Watch',
    threat: 5,
    crLabel: '2',
    hp: 22,
    armor: 2,
    attack: 'Crosshatch Riposte (1d8+2)',
    special: 'Counters the first missed melee strike each turn.',
  },
  {
    id: 'b_kiln_warden',
    name: 'Kiln Furnace-Keeper',
    role: 'Artillery',
    pigment: 'Cadmium',
    faction: 'Cadmium Freeholders',
    threat: 7,
    crLabel: '3',
    hp: 30,
    armor: 2,
    attack: 'Slag Spray (2d6 cone)',
    special: 'Bakes wet terrain into brittle stone ridges.',
  },
  {
    id: 'b_grand_varnish',
    name: 'The Lacquer Sovereign',
    role: 'Boss',
    pigment: 'Ultramarine',
    faction: 'Ultramarine Choir',
    threat: 12,
    crLabel: '6',
    hp: 78,
    armor: 4,
    attack: 'Glaze Judgment (2d8+3)',
    special: 'Every second round, seals one room square in clear amber gloss.',
  },
];

export const DEFAULT_CHARACTERS: CharacterRecord[] = [
  {
    id: 'char_maren',
    name: 'Maren Quill',
    calling: 'Linewright',
    pigment: 'Ultramarine',
    faction: 'Guild of Cold Press',
    level: 2,
    stats: { Stroke: 3, Wash: 1, Grit: 0, Eye: 2 },
    hp: 14,
    maxHp: 14,
    ink: 7,
    maxInk: 7,
    armor: 2,
    traits: ['Steady Contour', 'Rapid Sketch Ward'],
    equipment: ['Iron-nib blade', 'Pocket wet palette', '3 vials cobalt ink', 'Chalk plumb line'],
    flaw: 'Refuses to cross an unfinished doorway without marking it.',
    hook: 'Carries a folded map whose rooms keep drying into new layouts.',
    notes: 'Paired with the Sable Crossing expedition.',
    createdAt: '2026-12-28',
  },
  {
    id: 'char_sable',
    name: 'Sable Tallow',
    calling: 'Washbinder',
    pigment: 'Viridian',
    faction: 'The Drybrush Watch',
    level: 2,
    stats: { Stroke: 0, Wash: 3, Grit: 2, Eye: 1 },
    hp: 16,
    maxHp: 16,
    ink: 8,
    maxInk: 8,
    armor: 1,
    traits: ['Damp Footwork', 'Glaze Mend'],
    equipment: ['Long sable brush', 'Brass lantern', 'Gum arabic flask', 'Canvas roll'],
    flaw: 'Hoards dried scraps of failed paintings.',
    hook: 'Owes a wet-ink debt to the Ultramarine Choir.',
    notes: 'Primary scout and field medic.',
    createdAt: '2026-12-28',
  },
];

export function createDefaultWorkspace(): StudioWorkspace {
  const maps = [makeStarterDungeon(), makePainterlyRegion()];
  return {
    version: 1,
    system: DEFAULT_SYSTEM,
    maps,
    activeMapId: maps[0].id,
    characters: DEFAULT_CHARACTERS,
    activeCharacterId: DEFAULT_CHARACTERS[0].id,
    bestiary: DEFAULT_BESTIARY,
    encounter: {
      partySize: 4,
      partyTier: 2,
      slots: [
        { entryId: 'b_contour_hound', qty: 2 },
        { entryId: 'b_wash_wisp', qty: 1 },
      ],
    },
    rulebooks: [
      {
        id: 'doc_quickstart',
        title: 'Wet Paint Field Primer',
        subtitle: 'Quick rules, pigment affinities & stat block format',
        theme: 'archival',
        twoColumn: true,
        updatedAt: '2026-12-28',
        markdown: `# Wet Paint Field Primer

Everything drawn in the studio stays wet until someone pays the cost to seal it. This primer collects the core check procedure, pigment affinities, and example rulebook blocks for printing as a table zine.

## Core Resolution

Whenever the outcome is risky or contested, roll **2d6 + Stat**. On a **10+** you land the stroke cleanly. On a **7–9** you succeed with a smudge, cost, or complication. On a **6 or lower** the paint runs and the Referee introduces a turn.

:::note
### Spending Wet Ink
Before rolling—or after seeing a 7–9—you may spend **1 Wet Ink** to add +1 to the result or leave a persistent mark in the fiction.
:::

## Pigment Affinities

| Pigment | Domain | Table Cue |
| :--- | :--- | :--- |
| Ultramarine | Depth & Wards | Calm glass, preserved memory |
| Cadmium | Heat & Haste | Ruptured seams, bright urgency |
| Ochre | Weight & Stone | Civic craft, load-bearing walls |
| Viridian | Growth & Ruin | Moss creep, slow reclamation |
| Bone Black | Outline & Shadow | Sharp silhouettes, silence |

:::technique
### Flood Wash
*Ultramarine · Cost: 2 Wet Ink · Range: Near*
You spill a translucent pool across one room or corridor. Enemies crossing it move slowly and take **-1** on contour strikes until the wash dries.
:::

:::statblock
### Ochre Sentinel
*Brute · Threat 4 · Guild of Cold Press*
**HP** 24  |  **Armor** 3  |  **Move** Near
**Palette Ram.** 1d8+2 blunt damage; knocks target back one square on a 6+.
**Fired Glaze.** Resists slicing strokes; brittle against hammer blows.
:::

:::item
### Drafting Compass of Sable
*Artifact · Uncommon · Cold-Press Reliquary*
Once per scene, trace a perfect circle on any flat surface. While you stay inside, attacks aimed at you from outside roll with disadvantage.
:::`,
      },
      {
        id: 'doc_zine_hooks',
        title: 'Studio Adventure Seeds',
        subtitle: 'Six one-shot premises for the Cobalt Atrium',
        theme: 'zine',
        twoColumn: false,
        updatedAt: '2026-12-28',
        markdown: `# Studio Adventure Seeds

Drop any of these hooks into a fresh evening one-shot using [[The Cobalt Atrium]] map and the Encounter Balancer.

1. **The Unfinished Margin** — A city district vanished into wet titanium white overnight. Recover the cartographer's plumb line before noon.
2. **Wet Floor Alarm** — Thieves broke into the [[Guild of Cold Press]], leaving vivid cadmium bootprints across every staircase.
3. **The Drybrush Strike** — The watchmen refuse to light the kiln lanterns until someone pays three vials of aged bone black.
4. **Reflected Choir** — Voices echo from the central well in the atrium, predicting the exact dice totals of whoever peers in.`,
      },
    ],
    activeRulebookId: 'doc_quickstart',
    wikiNotes: [
      {
        id: 'note_atrium',
        title: 'The Cobalt Atrium',
        category: 'Location',
        tags: ['dungeon', 'ultramarine', 'starter'],
        updatedAt: '2026-12-28',
        content: `A sunken gallery beneath [[Sable Crossing]] where the [[Ultramarine Choir]] keeps its oldest wet-pigment wells.

Connected rooms:
- Drafting Entry (west arch)
- Ochre Kiln (south heat chamber)
- Master Vault (east locked wing)

Rumors say the [[Lacquer Sovereign]] sleeps beneath the central cistern, guarded by roving [[Contour Hound]] packs.`,
      },
      {
        id: 'note_crossing',
        title: 'Sable Crossing',
        category: 'Location',
        tags: ['hub', 'town'],
        updatedAt: '2026-12-28',
        content: `The main studio-town of the Cold-Press Archipelago. Narrow stone bridges link the [[Guild of Cold Press]] drying lofts to the markets of the [[Cadmium Freeholders]].

Start most one-shots at the Bridgehead Press, where [[Maren Quill]] keeps spare survey maps.`,
      },
      {
        id: 'note_guild',
        title: 'Guild of Cold Press',
        category: 'Faction',
        tags: ['faction', 'paper', 'craft'],
        updatedAt: '2026-12-28',
        content: `Keepers of heavy cotton paper, archival ledgers, and architectural ink. They employ [[Maren Quill]] to survey unstable rooms beneath [[The Cobalt Atrium]].

Rivals: [[Blank Margin Society]].`,
      },
      {
        id: 'note_choir',
        title: 'Ultramarine Choir',
        category: 'Faction',
        tags: ['faction', 'ultramarine'],
        updatedAt: '2026-12-28',
        content: `A monastic order obsessed with wet preservation. They believe dry paint is death. Their relic leader is the [[Lacquer Sovereign]].`,
      },
      {
        id: 'note_blank',
        title: 'Blank Margin Society',
        category: 'Faction',
        tags: ['faction', 'titanium'],
        updatedAt: '2026-12-28',
        content: `Radical minimalists who trade in solvent bolts and titanium whitewash, seeking to erase overcrowded districts around [[Sable Crossing]].`,
      },
      {
        id: 'note_freeholders',
        title: 'Cadmium Freeholders',
        category: 'Faction',
        tags: ['faction', 'cadmium'],
        updatedAt: '2026-12-28',
        content: `Hot-tempered kiln artisans operating the docks of [[Sable Crossing]]. Their brightest pigments power emergency flares and foundry seals.`,
      },
      {
        id: 'note_maren',
        title: 'Maren Quill',
        category: 'Character',
        tags: ['pc', 'linewright'],
        updatedAt: '2026-12-28',
        content: `Field surveyor for the [[Guild of Cold Press]]. Carries a folding chart of [[The Cobalt Atrium]] that subtly updates whenever ink spills nearby.`,
      },
      {
        id: 'note_sovereign',
        title: 'Lacquer Sovereign',
        category: 'Artifact',
        tags: ['boss', 'ultramarine'],
        updatedAt: '2026-12-28',
        content: `An ancient varnished effigy worshipped by the [[Ultramarine Choir]]. Awakens if the central cistern of [[The Cobalt Atrium]] runs dry.`,
      },
      {
        id: 'note_hound',
        title: 'Contour Hound',
        category: 'Rule',
        tags: ['enemy', 'bone-black'],
        updatedAt: '2026-12-28',
        content: `Two-dimensional silhouette beasts peeled from careless sketches. Patrols [[The Cobalt Atrium]] in pairs.`,
      },
    ],
    activeWikiNoteId: 'note_atrium',
    timeline: [
      {
        id: 'tl_1',
        era: 'First Wash',
        dateLabel: 'Year 0',
        title: 'The Archival Spill',
        summary: 'The six prime pigments flooded the basin, carving the islands of the archipelago.',
        linkedNoteTitle: 'Sable Crossing',
      },
      {
        id: 'tl_2',
        era: 'Guild Age',
        dateLabel: 'Year 114',
        title: 'Atrium Sealed in Cobalt',
        summary: 'The Ultramarine Choir flooded the lower kiln halls to keep the Lacquer Sovereign damp.',
        linkedNoteTitle: 'The Cobalt Atrium',
      },
      {
        id: 'tl_3',
        era: 'Current Campaign',
        dateLabel: 'Session 01',
        title: 'The Folding Map Arrives',
        summary: 'Maren Quill brings a newly dried stairwell diagram to the Bridgehead Press.',
        linkedNoteTitle: 'Maren Quill',
      },
      {
        id: 'tl_4',
        era: 'Current Campaign',
        dateLabel: 'Session 02',
        title: 'Footprints on the East Arch',
        summary: 'Cadmium splashes mark a fresh breach leading toward the Master Vault.',
        linkedNoteTitle: 'Guild of Cold Press',
      },
    ],
    mini: {
      name: 'Maren Quill',
      archetype: 'painter',
      headgear: 'beret',
      weapon: 'brushblade',
      offhand: 'palette',
      base: 'round',
      pose: 'ready',
      finish: 'satin',
      hasCape: true,
      skinColor: '#d9b59a',
      armorColor: '#3b4a5e',
      cloakColor: '#1d4ed8',
      weaponColor: '#8d99a6',
      accentColor: '#c28218',
      baseColor: '#4b5563',
    },
    pixel: {
      name: 'Maren Quill',
      subtitle: 'Linewright · Ultramarine',
      bodyStyle: 'human',
      hairStyle: 'beret',
      weaponStyle: 'brush',
      offhandStyle: 'palette',
      frameStyle: 'archival',
      skinColor: '#e2c1a4',
      hairColor: '#2c3038',
      armorColor: '#3d4c5c',
      cloakColor: '#1d4ed8',
      pigmentColor: '#c28218',
      statLine: 'STRK +3 · WASH +1 · GRIT 0 · EYE +2',
    },
    savedNames: ['Maren Quill', 'Sable Tallow', 'The Cobalt Atrium', 'Varnish Gate'],
    diceScript: `output 2d6 + 2 named "Wet Paint Check"
output 2d6 + 3 named "With Wet Ink"
output 3d6kh2 + 2 named "Advantage Check"`,
    diceHistory: [
      { id: 'dh_1', expr: '2d6+2', total: 10, detail: '[5, 3] + 2', at: '12:04' },
      { id: 'dh_2', expr: '1d8+2', total: 7, detail: '[5] + 2', at: '12:05' },
    ],
  };
}
