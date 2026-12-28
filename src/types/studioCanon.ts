export const GAME_PACK_SCHEMA_VERSION = '1.0.0' as const;
export const PINNED_REPO_NAME = 'spiralviral/WET-PAINT' as const;
export const PINNED_SOURCE_BRANCH = 'work/gpt-visual-audio' as const;
export const PINNED_COMMIT_SHA = '2ee01cd31d761134db39d4f8653f1a9519feb72d' as const;
export const PINNED_COMMIT_DATE = '2026-12-28T20:36:59Z' as const;
export const PINNED_COMMIT_MESSAGE = 'Add dramatic combat encounter design standard' as const;
export const PINNED_GAME_VERSION = 2 as const;

export type CanonStatus = 'established' | 'provisional' | 'studio_only';

export type CanonCollectionKey =
  | 'rules'
  | 'traits'
  | 'skills'
  | 'scars'
  | 'itemsAndLies'
  | 'relics'
  | 'canvases'
  | 'rumours'
  | 'thirtiethClues'
  | 'companions'
  | 'characters'
  | 'cityLocations'
  | 'chapters'
  | 'encounters'
  | 'endings'
  | 'replayModes';

export interface SourceFileHash {
  path: string;
  sha256: string;
  byteLength: number;
  domain: string;
}

export interface CanonManifestCounts {
  traits: number;
  skills: number;
  startingComposure: number;
  maxPockets: number;
  scars: number;
  startingTrust: number;
  startingWitnesses: number;
  chapters: number;
  cityLocations: number;
  relics: number;
  canvases: number;
  rumours: number;
  thirtiethClues: number;
  companions: number;
  encounterModes: number;
  endings: number;
  replayModes: number;
}

export interface CanonManifest {
  schemaVersion: string;
  repo: typeof PINNED_REPO_NAME;
  sourceBranch: string;
  sourceCommitSha: string;
  sourceCommitDate: string;
  sourceCommitMessage: string;
  gameVersion: number;
  exportedAt: string;
  files: SourceFileHash[];
  counts: CanonManifestCounts;
}

export interface CanonRecord {
  id: string;
  [key: string]: unknown;
  _meta?: {
    sourceFile: string;
    sourceCommit: string;
    canonStatus: CanonStatus;
  };
}

export interface GamePackCanon {
  rules: Record<string, unknown>;
  traits: CanonRecord[];
  skills: CanonRecord[];
  scars: CanonRecord[];
  itemsAndLies: CanonRecord[];
  relics: CanonRecord[];
  canvases: CanonRecord[];
  rumours: CanonRecord[];
  thirtiethClues: CanonRecord[];
  companions: CanonRecord[];
  characters: CanonRecord[];
  cityLocations: CanonRecord[];
  chapters: CanonRecord[];
  encounters: CanonRecord[];
  endings: CanonRecord[];
  replayModes: CanonRecord[];
}

export interface GamePack {
  schemaVersion: string;
  kind: 'wet_paint_game_pack';
  gameVersion: number;
  manifest: CanonManifest;
  storyBibleFile: 'Wet_Paint_story_bible_3e81b42c.md';
  contractsFile: 'contracts.d.ts';
  canon: GamePackCanon;
  studioDrafts: {
    note: string;
    items: CanonRecord[];
  };
}

export type ProposedAction = 'add' | 'modify' | 'delete';

export interface ProposedOperation {
  opId: string;
  action: ProposedAction;
  collection: CanonCollectionKey;
  recordId: string;
  targetSourceFile: string;
  reason: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  canonNote?: string;
}

export interface ProposedChangeSet {
  schemaVersion: string;
  kind: 'wet_paint_change_set';
  baseRepo: typeof PINNED_REPO_NAME;
  baseCommitSha: string;
  baseGameVersion: number;
  baseFileHashes?: Record<string, string>;
  author: string;
  summary: string;
  operations: ProposedOperation[];
}

export type IssueSeverity = 'error' | 'warning';

export interface ValidationIssue {
  severity: IssueSeverity;
  code: string;
  opId?: string;
  path?: string;
  message: string;
}

export interface FieldDiffEntry {
  field: string;
  changeType: 'added' | 'removed' | 'changed';
  before: unknown;
  after: unknown;
}

export interface ReviewedOperation {
  op: ProposedOperation;
  valid: boolean;
  issues: ValidationIssue[];
  currentRecord: Record<string, unknown> | null;
  diffs: FieldDiffEntry[];
  guardrailBlocked: boolean;
}

export interface ChangeSetAnalysis {
  parseOk: boolean;
  canApply: boolean;
  schemaCompatible: boolean;
  isStaleRevision: boolean;
  staleReasons: string[];
  globalIssues: ValidationIssue[];
  operations: ReviewedOperation[];
  counts: {
    added: number;
    modified: number;
    deleted: number;
    errors: number;
    warnings: number;
  };
  changeSet: ProposedChangeSet | null;
}

export interface RevisionEntry {
  id: string;
  createdAt: string;
  author: string;
  summary: string;
  baseCommitSha: string;
  backupId: string | null;
  appliedCount: number;
  addedCount: number;
  modifiedCount: number;
  deletedCount: number;
  appliedOps: ProposedOperation[];
}

export interface BackupRecord {
  id: string;
  createdAt: string;
  reason: string;
  commitSha: string;
  gameVersion: number;
  sourceFiles: SourceFileHash[];
  canon: GamePackCanon;
  studioDrafts: GamePack['studioDrafts'];
}

export interface StudioCanonState {
  baseCommitSha: string;
  gameVersion: number;
  canon: GamePackCanon;
  studioDrafts: GamePack['studioDrafts'];
  sourceFiles: SourceFileHash[];
  revisions: RevisionEntry[];
  backups: BackupRecord[];
  lastUpdatedAt: string;
}

export interface FullBackupArchive {
  archiveKind: 'wet_paint_studio_backup';
  schemaVersion: string;
  repo: typeof PINNED_REPO_NAME;
  exportedAt: string;
  state: StudioCanonState;
}
