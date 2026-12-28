/**
 * Phase 2 Proposal Contracts (Documentation & Type Design Only).
 *
 * NOT wired into runtime editing during Phase 1.1.
 * Mirrors the real playable story graph contracts in `public/canon/contracts.d.ts`
 * (source: `spiralviral/WET-PAINT` `src/types/game.ts` @ 6e6939d96ad472bacea271a410ad1911a017be3b).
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
 * from the Story Bible. Full playable nodes live across the three files below.
 */
export const PLAYABLE_STORY_SOURCE_FILES = [
  {
    path: 'src/data/story.ts',
    scope: 'Opening nodes & Chapter 1 core graph',
    indexedInPhase1Manifest: true,
  },
  {
    path: 'src/data/chapter1Extended.ts',
    scope: 'Extended Chapter 1 scenes and inspections',
    indexedInPhase1Manifest: false,
  },
  {
    path: 'src/data/chapters2to5.ts',
    scope: 'Playable scenes across Chapters 2–5 and ending routing',
    indexedInPhase1Manifest: false,
  },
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
