/**
 * Phase 2 Proposal Contracts (Documentation & Type Design Only).
 *
 * NOT wired into runtime editing during Phase 1.2.
 * Mirrors the real playable story graph contracts in `public/canon/contracts.d.ts`
 * (source: `spiralviral/WET-PAINT` `src/types/game.ts` @ 2ee01cd31d761134db39d4f8653f1a9519feb72d).
 */

import type {
  ArtId,
  Flags,
  PocketItem,
  TimeOfDay,
  Traits,
  TrustMap,
} from '../../public/canon/contracts.d.ts';

/**
 * Playable story data sources in `spiralviral/WET-PAINT`.
 * Note: The Phase 1 `chapters` canon collection contains ONLY the 5 chapter summaries
 * from the Story Bible. Full playable nodes and ending routes are distributed across the ten pinned source files listed below.
 */
export const PLAYABLE_STORY_SOURCE_FILES = [
  { path: 'src/data/story.ts', scope: 'Opening nodes and Chapter 1 entry graph', indexedInPhase1Manifest: true },
  { path: 'src/data/chapter1Extended.ts', scope: 'Extended Chapter 1 scenes and inspections', indexedInPhase1Manifest: true },
  { path: 'src/data/chapters2to5.ts', scope: 'Chapter 2–5 graph aggregation', indexedInPhase1Manifest: true },
  { path: 'src/data/chapter2Nodes.ts', scope: 'Playable Chapter 2 nodes', indexedInPhase1Manifest: true },
  { path: 'src/data/chapter3Nodes.ts', scope: 'Playable Chapter 3 nodes', indexedInPhase1Manifest: true },
  { path: 'src/data/chapter4Nodes.ts', scope: 'Playable Chapter 4 nodes', indexedInPhase1Manifest: true },
  { path: 'src/data/chapter5Nodes.ts', scope: 'Playable Chapter 5 nodes', indexedInPhase1Manifest: true },
  { path: 'src/data/chapter5Betrayals.ts', scope: 'Chapter 5 betrayal branches', indexedInPhase1Manifest: true },
  { path: 'src/data/chapterReactions.ts', scope: 'Choice reaction copy', indexedInPhase1Manifest: true },
  { path: 'src/data/endingNodes.ts', scope: 'Playable ending and Lodger question nodes', indexedInPhase1Manifest: true },
] as const;

export interface ProposedChoiceEffect {
  traits?: Partial<Traits>;
  trust?: Partial<TrustMap>;
  debt?: number;
  witnesses?: number;
  composure?: number;
  flags?: Partial<Flags>;
  addItem?: PocketItem;
  removeItemId?: string;
}

export interface ProposedStoryChoice {
  id: string;
  label: string;
  detail: string;
  dangerNote: string;
  effectSummary: string;
  effects?: ProposedChoiceEffect;
  nextNodeId?: string;
  startCombat?: boolean;
  requiresFlag?: keyof Flags;
  requiresFlags?: (keyof Flags)[];
  requiresPartyMember?: string;
  hideIfFlag?: keyof Flags;
  isInspect?: boolean;
  inspectText?: string;
  setFlagOnInspect?: keyof Flags;
  addItemOnInspect?: PocketItem;
}

export interface ProposedStoryLine {
  id: string;
  kind: 'caption' | 'narration' | 'dialogue' | 'message';
  speaker?: string;
  text: string;
}

export interface ProposedStoryNode {
  id: string;
  chapter: number;
  title: string;
  location: string;
  timeOfDay: TimeOfDay;
  clockLabel: string;
  art: ArtId;
  lines: ProposedStoryLine[];
  choices: ProposedStoryChoice[];
  /** Provenance attached when indexed in Phase 2 */
  _meta?: {
    sourceFile: (typeof PLAYABLE_STORY_SOURCE_FILES)[number]['path'];
    sourceCommit: string;
    canonStatus: 'established' | 'provisional';
  };
}
