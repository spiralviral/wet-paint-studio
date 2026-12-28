export type StudioToolId =
  | 'overview'
  | 'maps'
  | 'dice'
  | 'encounters'
  | 'characters'
  | 'miniature'
  | 'pixel'
  | 'rulebook'
  | 'wiki'
  | 'names';

export interface PigmentInfo {
  name: string;
  hex: string;
  domain: string;
}

export interface SystemConfig {
  gameTitle: string;
  tagline: string;
  coreRoll: string;
  attributes: string[];
  pools: { name: string; base: number; maxLabel: string }[];
  pigments: PigmentInfo[];
  callings: string[];
  factions: string[];
  rulesNotes: string;
  sourceUrl: string;
}

export type MapMode = 'blueprint' | 'painterly';

export type TerrainKind =
  | 'void'
  | 'floor'
  | 'stone'
  | 'grass'
  | 'water'
  | 'wash_blue'
  | 'wash_ochre'
  | 'wash_red'
  | 'wash_green'
  | 'road';

export type StampKind =
  | 'door'
  | 'stairs'
  | 'pillar'
  | 'tree'
  | 'ruin'
  | 'altar'
  | 'chest'
  | 'well';

export interface MapStamp {
  id: string;
  x: number;
  y: number;
  kind: StampKind;
  rotation: number;
}

export interface MapLabel {
  id: string;
  x: number;
  y: number;
  text: string;
  size: 'sm' | 'md' | 'lg';
}

export interface MapToken {
  id: string;
  x: number;
  y: number;
  label: string;
  color: string;
}

export interface MapLayerState {
  grid: boolean;
  hatch: boolean;
  wash: boolean;
  stamps: boolean;
  labels: boolean;
  tokens: boolean;
}

export interface MapDocument {
  id: string;
  name: string;
  cols: number;
  rows: number;
  mode: MapMode;
  gridScaleLabel: string;
  cells: TerrainKind[];
  stamps: MapStamp[];
  labels: MapLabel[];
  tokens: MapToken[];
  layers: MapLayerState;
}

export interface CharacterRecord {
  id: string;
  name: string;
  calling: string;
  pigment: string;
  faction: string;
  level: number;
  stats: Record<string, number>;
  hp: number;
  maxHp: number;
  ink: number;
  maxInk: number;
  armor: number;
  traits: string[];
  equipment: string[];
  flaw: string;
  hook: string;
  notes: string;
  createdAt: string;
}

export interface BestiaryEntry {
  id: string;
  name: string;
  role: 'Skirmisher' | 'Brute' | 'Artillery' | 'Controller' | 'Swarm' | 'Boss';
  pigment: string;
  faction: string;
  threat: number;
  crLabel: string;
  hp: number;
  armor: number;
  attack: string;
  special: string;
  isCustom?: boolean;
}

export interface EncounterSlot {
  entryId: string;
  qty: number;
}

export interface RulebookDoc {
  id: string;
  title: string;
  subtitle: string;
  theme: 'archival' | 'zine' | 'blueprint';
  twoColumn: boolean;
  markdown: string;
  updatedAt: string;
}

export interface WikiNote {
  id: string;
  title: string;
  category: 'Location' | 'Character' | 'Faction' | 'Rule' | 'Artifact' | 'Session';
  tags: string[];
  content: string;
  updatedAt: string;
}

export interface TimelineEvent {
  id: string;
  era: string;
  dateLabel: string;
  title: string;
  summary: string;
  linkedNoteTitle?: string;
}

export type MiniArchetype = 'duelist' | 'painter' | 'warden' | 'scholar';
export type MiniHeadgear = 'none' | 'hood' | 'beret' | 'helm' | 'crown' | 'brimhat';
export type MiniWeapon = 'brushblade' | 'sword' | 'staff' | 'halberd' | 'hammer' | 'spear';
export type MiniOffhand = 'none' | 'shield' | 'palette' | 'lantern' | 'tome';
export type MiniBase = 'round' | 'cobble' | 'hex' | 'palette';
export type MiniPose = 'ready' | 'guard' | 'cast' | 'heroic';
export type MiniFinish = 'matte' | 'satin' | 'wet' | 'metallic' | 'drybrush';

export interface MiniConfig {
  name: string;
  archetype: MiniArchetype;
  headgear: MiniHeadgear;
  weapon: MiniWeapon;
  offhand: MiniOffhand;
  base: MiniBase;
  pose: MiniPose;
  finish: MiniFinish;
  hasCape: boolean;
  skinColor: string;
  armorColor: string;
  cloakColor: string;
  weaponColor: string;
  accentColor: string;
  baseColor: string;
}

export interface PixelConfig {
  name: string;
  subtitle: string;
  bodyStyle: 'human' | 'construct' | 'inkkin' | 'masked';
  hairStyle: 'short' | 'long' | 'bun' | 'hood' | 'beret' | 'helm';
  weaponStyle: 'brush' | 'sword' | 'staff' | 'hammer' | 'none';
  offhandStyle: 'palette' | 'shield' | 'lantern' | 'tome' | 'none';
  frameStyle: 'archival' | 'blueprint' | 'zine' | 'ink';
  skinColor: string;
  hairColor: string;
  armorColor: string;
  cloakColor: string;
  pigmentColor: string;
  statLine: string;
}

export interface StudioWorkspace {
  version: number;
  system: SystemConfig;
  maps: MapDocument[];
  activeMapId: string;
  characters: CharacterRecord[];
  activeCharacterId: string;
  bestiary: BestiaryEntry[];
  encounter: {
    partySize: number;
    partyTier: number;
    slots: EncounterSlot[];
  };
  rulebooks: RulebookDoc[];
  activeRulebookId: string;
  wikiNotes: WikiNote[];
  activeWikiNoteId: string;
  timeline: TimelineEvent[];
  mini: MiniConfig;
  pixel: PixelConfig;
  savedNames: string[];
  diceHistory: { id: string; expr: string; total: number; detail: string; at: string }[];
  diceScript: string;
}
