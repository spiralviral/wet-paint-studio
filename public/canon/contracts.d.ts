export type ScreenId = 'TITLE' | 'NEW_GAME' | 'STORY' | 'COMBAT' | 'GRID_COMBAT' | 'CARD_DUEL' | 'SUMMARY';

export type TraitKey = 'law' | 'good' | 'honesty' | 'mercy' | 'greed' | 'self';
export type SkillKey = 'eye' | 'mouth' | 'hands' | 'legs';
export type TimeOfDay = 'Morning' | 'Afternoon' | 'Night';
export type PartyMode = 'two' | 'three' | 'rotating';
export type ReplayModeId = 'standard' | 'second_draft' | 'plain_speech' | 'dry_month' | 'todays_rain';
export type CompanionStatus = 'active' | 'warned' | 'left' | 'betrayed';

export interface PendingWarningScene {
  companionId: string;
  kind: 'leave' | 'betray';
  title: string;
  line: string;
  secretHint: string;
  trust: number;
  reason: string;
  promiseLabel: string;
  dismissLabel: string;
}

export interface CompanionComment {
  companionId: string;
  name: string;
  text: string;
  tone: 'approve' | 'warn' | 'clash';
}

export interface CityMoveEntry {
  id: number;
  day: number;
  timeOfDay: TimeOfDay;
  kind: 'visit' | 'night_moves';
  title: string;
  text: string;
  roll?: number;
  favorable?: boolean;
}

export interface NightReport {
  dayCompleted: number;
  moves: Array<{
    factionId: string;
    factionName: string;
    roll: number;
    favorable: boolean;
    text: string;
    effectLabel: string;
  }>;
  missedPlaces: string[];
}

export interface Traits {
  law: number;
  good: number;
  honesty: number;
  mercy: number;
  greed: number;
  self: number;
}

export interface Skills {
  eye: number;
  mouth: number;
  hands: number;
  legs: number;
}

export interface TrustMap {
  nira: number;
  kale: number;
  philo: number;
  latch: number;
  asha: number;
  biscuit: number;
}

export interface Flags {
  anu_called: boolean;
  room_photos: boolean;
  ledger_page: boolean;
  proof_order: boolean;
  register: 'missing' | 'whole' | 'damaged';
  room_confessed: boolean;
  brother_confessed: boolean;
  drink_confessed: boolean;
  mural_confessed: boolean;
  disappear_confessed: boolean;
  flat_receipt_found: boolean;
  flat_nails_checked: boolean;
  flat_message_seen: boolean;
  room_mud_seen: boolean;
  room_ledger_seen: boolean;
  room_stamp_seen: boolean;
  shirt_used_on_body: boolean;
  zoya_night_taken: boolean;
  [key: string]: boolean | string;
}

export type PocketKind = 'lie' | 'burden' | 'object' | 'clue';

export interface PocketItem {
  id: string;
  name: string;
  kind: PocketKind;
  description: string;
  droppable: boolean;
  slots: number;
  source?: string;
}

export interface ScarRecord {
  roll: number;
  name: string;
  costNow: string;
  leaves: string;
  handsDeltaNow?: number;
  handsDeltaPermanent?: number;
  legsDeltaChapter?: number;
  eyeDeltaPermanent?: number;
  composureMaxDelta?: number;
  selfDeltaPermanent?: number;
  waryStrangers?: boolean;
  philoDrinkersTrust?: boolean;
  missedClueNote?: boolean;
  hiddenLayerSeen?: boolean;
  activePenaltyLabel?: string;
}

export interface RngState {
  seedString: string;
  seedHash: number;
  state: number;
  rollCount: number;
}

export interface RollLogEntry {
  id: number;
  label: string;
  die: 'd20' | 'd6' | '2d6' | 'd4';
  rolls: number[];
  modifier?: number;
  modifierLabel?: string;
  target?: number;
  total: number;
  outcome: string;
  atScene: string;
}

export type PoliceRoute = 'stairs' | 'roof' | 'both';

export interface SeedVariations {
  zoyaParty: 'wedding' | 'wake' | 'film wrap';
  policeRoute: PoliceRoute;
  receiptDrink: string;
  receiptPartner: string;
}

export interface ChoiceEffect {
  traits?: Partial<Traits>;
  trust?: Partial<TrustMap>;
  debt?: number;
  witnesses?: number;
  composure?: number;
  flags?: Partial<Flags>;
  addItem?: PocketItem;
  removeItemId?: string;
}

export interface StoryChoice {
  id: string;
  label: string;
  detail: string;
  dangerNote: string;
  effectSummary: string;
  effects?: ChoiceEffect;
  nextNodeId?: string;
  startCombat?: boolean;
  requiresFlag?: keyof Flags;
  hideIfFlag?: keyof Flags;
  isInspect?: boolean;
  inspectText?: string;
  setFlagOnInspect?: keyof Flags;
  addItemOnInspect?: PocketItem;
}

export type ArtId =
  | 'title'
  | 'flat_fan'
  | 'room19_door'
  | 'room19_inside'
  | 'police_stairs'
  | 'police_roof'
  | 'police_both'
  | 'aftermath'
  | 'philos_bar'
  | 'zoya_rooftop'
  | 'zoya_silhouette'
  | 'nira_interlude'
  | 'lodger_seawall'
  | 'ch2_station'
  | 'ch2_pillai'
  | 'ch2_orchard'
  | 'ch2_drains'
  | 'ch2_refuge'
  | 'ch3_breakfast'
  | 'ch3_clinic'
  | 'ch3_cinema'
  | 'ch3_duel'
  | 'ch4_safehouse'
  | 'ch4_sluice'
  | 'ch4_records'
  | 'ch4_mural'
  | 'ch4_gallery'
  | 'ch4_sable_veranda'
  | 'ch5_steps'
  | 'ch5_belfry'
  | 'ch5_bell_roll'
  | 'end_names_read'
  | 'end_official_truth'
  | 'end_broken_bell'
  | 'end_new_registrar'
  | 'end_better_man';

export interface StoryLine {
  id: string;
  kind: 'caption' | 'narration' | 'dialogue' | 'message';
  speaker?: string;
  text: string;
}

export interface StoryNode {
  id: string;
  chapter: number;
  title: string;
  location: string;
  timeOfDay: TimeOfDay;
  clockLabel: string;
  art: ArtId;
  lines: StoryLine[];
  choices: StoryChoice[];
}

export type EnemyStatus = 'active' | 'shaken' | 'fled' | 'stood_down' | 'defeated';

export interface EnemyState {
  id: 'more' | 'jadhav';
  name: string;
  role: string;
  hp: number;
  maxHp: number;
  nerve: number;
  maxNerve: number;
  damageMin: number;
  damageMax: number;
  status: EnemyStatus;
  weaknessRevealed: boolean;
  weaknessText: string;
  firstFallChecked: boolean;
  halfStrengthChecked: boolean;
  offBalance: boolean;
}

export type MoodLabel = 'Hostile' | 'Wary' | 'Curious' | 'Kind' | 'Helpful';

export interface MoodRoll {
  rolls: [number, number];
  reputationMod: number;
  total: number;
  mood: MoodLabel;
  summary: string;
}

export type CombatMenuCategory = 'root' | 'strike' | 'talk' | 'look' | 'item_scene' | 'run' | 'nira_rescue';

export type CombatOutcome =
  | 'talked_down'
  | 'escaped'
  | 'enemies_fled'
  | 'fought_through'
  | 'bargained'
  | 'nira_pulled_out';

export interface CompanionOrderFeedback {
  companionId: string;
  companionName: string;
  orderLabel: string;
  obeyed: boolean;
  sharedMove: boolean;
  reason: string;
  trustAtTime: number;
}

export interface CombatLogEntry {
  id: number;
  actor: 'milo' | 'nira' | 'companion' | 'enemy' | 'scene' | 'system';
  text: string;
  meta?: string;
}

export interface CombatState {
  encounterId: 'ch1_police_fight';
  round: number;
  turn: 'player' | 'nira' | 'enemy' | 'nira_rescue';
  menu: CombatMenuCategory;
  mood: MoodRoll;
  route: PoliceRoute;
  enemies: EnemyState[];
  usedSceneTricks: string[];
  usedItems: string[];
  doorBarricaded: boolean;
  neighboursAlerted: boolean;
  firstFallHappened: boolean;
  miloDowned: boolean;
  outcome: CombatOutcome | null;
  outcomeSummary: string;
  log: CombatLogEntry[];
  busy: boolean;
  nextEntryId: number;
  lastCompanionFeedback: CompanionOrderFeedback | null;
  shieldActive: boolean;
  bargainOffer: {
    active: boolean;
    enemyName: string;
    prompt: string;
    costText: string;
  } | null;
}

export interface GridUnitState {
  id: string;
  name: string;
  team: 'player' | 'companion' | 'enemy';
  companionId?: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  nerve: number;
  maxNerve: number;
  move: number;
  range: number;
  damageMin: number;
  damageMax: number;
  status: EnemyStatus;
  offBalance: boolean;
  firstFallChecked: boolean;
  halfStrengthChecked: boolean;
  inCover: boolean;
}

export interface GridResidentState {
  id: string;
  name: string;
  x: number;
  y: number;
  rescued: boolean;
  lost: boolean;
}

export interface GridCombatState {
  encounterId: 'test_grid_gallery';
  variant?: 'gallery' | 'drain_chase' | 'brant_gallery';
  waterRow?: number;
  residents?: GridResidentState[];
  evidenceCount?: number;
  brantArrested?: boolean;
  actionsLeft?: number;
  round: number;
  turn: 'player' | 'enemy' | 'rescue';
  units: GridUnitState[];
  selectedUnitId: string;
  hasMoved: boolean;
  hasActed: boolean;
  usedScenery: string[];
  firstFallHappened: boolean;
  breakerCut: boolean;
  miloDowned: boolean;
  shieldActive: boolean;
  mood: MoodRoll;
  bargainOffer: {
    active: boolean;
    enemyName: string;
    prompt: string;
    costText: string;
  } | null;
  lastCompanionFeedback: CompanionOrderFeedback | null;
  outcome: CombatOutcome | null;
  log: CombatLogEntry[];
  nextEntryId: number;
}

export interface CardDuelState {
  encounterId: 'test_card_better_milo';
  opponentId?: 'better_milo' | 'sable';
  sableHolds?: number;
  proofBonusReady?: boolean;
  round: number;
  turn: 'player' | 'enemy' | 'rescue';
  playerResolve: number;
  maxPlayerResolve: number;
  enemyResolve: number;
  maxEnemyResolve: number;
  enemyName: string;
  silenceActive: boolean;
  sceneryUsed: boolean;
  ashamedUsedIndices: number[];
  lieCountAgainstDouble: number;
  lastEnemyCard: {
    label: string;
    text: string;
    damage: number;
    healed: boolean;
  } | null;
  lastPlayerCard: string | null;
  miloDowned: boolean;
  shieldActive: boolean;
  bargainOffer: {
    active: boolean;
    enemyName: string;
    prompt: string;
    costText: string;
  } | null;
  lastCompanionFeedback: CompanionOrderFeedback | null;
  outcome: CombatOutcome | null;
  log: CombatLogEntry[];
  nextEntryId: number;
}

export interface GameState {
  version: number;
  screen: ScreenId;
  seed: string;
  rng: RngState;
  chapter: number;
  chapterTitle: string;
  day: number;
  timeOfDay: TimeOfDay;
  clockLabel: string;
  location: string;
  variations: SeedVariations;
  traits: Traits;
  skills: Skills;
  skillPenalties: Partial<Skills>;
  composure: number;
  maxComposure: number;
  debt: number;
  witnesses: number;
  trust: TrustMap;
  party: string[];
  partyMode: PartyMode;
  companionStatus: Record<string, CompanionStatus>;
  companionWarned: Record<string, boolean>;
  liesCountToPhilo: number;
  pendingWarning: PendingWarningScene | null;
  recentComments: CompanionComment[];
  objectionNote: string | null;
  majorChoicesMade: number;
  visitedLocationsToday?: string[];
  cityMovesLog?: CityMoveEntry[];
  cityDaySlotsUsed?: number;
  lastNightReport?: NightReport | null;
  relicCharges?: Record<string, boolean>;
  relicLog?: Array<{ id: number; relicId: string; title: string; text: string }>;
  canvasLog?: Array<{ id: number; canvasId: string; title: string; text: string }>;
  rumourCounts?: Record<string, number>;
  rumourTrueFlags?: Record<string, boolean>;
  rumourConfessed?: Record<string, boolean>;
  rumourLog?: Array<{ id: number; rumourId: string; title: string; text: string }>;
  thirtiethClues?: Record<string, boolean>;
  replayMode?: ReplayModeId;
  secondDraftLie?: string | null;
  nightsTaken: string[];
  flags: Flags;
  pockets: PocketItem[];
  maxPockets: number;
  scars: ScarRecord[];
  currentNodeId: string;
  seenLineCount: number;
  inspectedChoiceIds: string[];
  lastReaction: {
    title: string;
    text: string;
    effectLine?: string;
  } | null;
  combat: CombatState | null;
  gridCombat?: GridCombatState | null;
  cardDuel?: CardDuelState | null;
  lastOutcome?: CombatOutcome | null;
  rollLog: RollLogEntry[];
  latestRoll: RollLogEntry | null;
  nextRollId: number;
  summaryNote: string;
  savedAt?: string;
  playSteps: number;
}

export interface SaveSlotSummary {
  slot: 1 | 2 | 3;
  exists: boolean;
  savedAt?: string;
  seed?: string;
  chapter?: number;
  location?: string;
  timeOfDay?: TimeOfDay;
  screen?: ScreenId;
  composure?: number;
  maxComposure?: number;
  witnesses?: number;
  pocketsUsed?: number;
  maxPockets?: number;
  scarsCount?: number;
  outcome?: CombatOutcome | null;
}

export interface SaveSlotRecord {
  slot: 1 | 2 | 3;
  savedAt: string;
  state: GameState;
}
