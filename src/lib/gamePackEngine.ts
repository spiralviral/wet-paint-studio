import {
  GAME_PACK_SCHEMA_VERSION,
  PINNED_COMMIT_DATE,
  PINNED_COMMIT_MESSAGE,
  PINNED_COMMIT_SHA,
  PINNED_GAME_VERSION,
  PINNED_REPO_NAME,
  PINNED_SOURCE_BRANCH,
  type CanonCollectionKey,
  type CanonManifest,
  type CanonRecord,
  type ChangeSetAnalysis,
  type FieldDiffEntry,
  type GamePack,
  type GamePackCanon,
  type ProposedChangeSet,
  type ProposedOperation,
  type ReviewedOperation,
  type SourceFileHash,
  type ValidationIssue,
} from '../types/studioCanon';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const FORBIDDEN_EXEC_FIELDS = new Set([
  'script',
  'eval',
  'code',
  'fn',
  'function',
  'handler',
  'html',
  'innerHTML',
  'dangerouslySetInnerHTML',
]);

export const SHA256_HEX_RE = /^[a-f0-9]{64}$/;
export const COMMIT_SHA_RE = /^[a-f0-9]{40}$/;
const RECORD_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;

const VALID_COLLECTIONS = new Set<CanonCollectionKey>([
  'rules',
  'traits',
  'skills',
  'scars',
  'itemsAndLies',
  'relics',
  'canvases',
  'rumours',
  'thirtiethClues',
  'companions',
  'characters',
  'cityLocations',
  'chapters',
  'encounters',
  'endings',
  'replayModes',
]);

export const COLLECTION_TO_DEFAULT_FILE: Record<CanonCollectionKey, string> = {
  rules: 'src/data/rules.ts',
  traits: 'src/data/rules.ts',
  skills: 'src/data/rules.ts',
  scars: 'src/data/itemsAndScars.ts',
  itemsAndLies: 'src/data/itemsAndScars.ts',
  relics: 'src/data/relics.ts',
  canvases: 'src/data/canvases.ts',
  rumours: 'src/data/rumours.ts',
  thirtiethClues: 'src/data/thirtiethName.ts',
  companions: 'src/data/companions.ts',
  characters: 'src/data/characters.ts',
  cityLocations: 'src/data/cityTime.ts',
  chapters: 'src/data/story.ts',
  encounters: 'src/data/encountersData.ts',
  endings: 'src/data/endings.ts',
  replayModes: 'src/data/replayModes.ts',
};

/**
 * Strict destination allowlist per collection.
 * Prevents arbitrary targetSourceFile paths or path traversal in imported ChangeSets.
 */
export const COLLECTION_ALLOWED_SOURCE_FILES: Record<CanonCollectionKey, readonly string[]> = {
  rules: ['src/data/rules.ts'],
  traits: ['src/data/rules.ts'],
  skills: ['src/data/rules.ts'],
  scars: ['src/data/itemsAndScars.ts'],
  itemsAndLies: ['src/data/itemsAndScars.ts'],
  relics: ['src/data/relics.ts'],
  canvases: ['src/data/canvases.ts'],
  rumours: ['src/data/rumours.ts'],
  thirtiethClues: ['src/data/thirtiethName.ts'],
  companions: ['src/data/companions.ts'],
  characters: ['src/data/characters.ts', 'public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md'],
  cityLocations: ['src/data/cityTime.ts'],
  chapters: ['public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md', 'src/data/story.ts'],
  encounters: ['src/data/encountersData.ts'],
  endings: ['src/data/endings.ts'],
  replayModes: ['src/data/replayModes.ts'],
};

/**
 * Strict field allowlist per canon collection.
 * Prevents unknown properties or _meta overrides from entering structured canon records.
 */
export const COLLECTION_ALLOWED_FIELDS: Record<CanonCollectionKey, readonly string[]> = {
  rules: [
    'gameTitle',
    'setting',
    'repo',
    'commitSha',
    'commitDate',
    'gameVersion',
    'refrain',
    'difficulty',
    'startingComposure',
    'maxPockets',
    'debtPerBurden',
    'startingTrust',
    'trustRange',
    'traitRange',
    'startingWitnesses',
    'gridSize',
    'gridMoveRange',
    'coverDefenseBonus',
    'cityRules',
    'writingRules',
    'factions',
    'cityTime',
    'moodRoll',
  ],
  traits: ['id', 'label', 'lowLabel', 'highLabel', 'min', 'max', 'start'],
  skills: ['id', 'label', 'startingBonus', 'note'],
  scars: [
    'id',
    'roll',
    'name',
    'costNow',
    'leaves',
    'handsDeltaNow',
    'handsDeltaPermanent',
    'legsDeltaChapter',
    'eyeDeltaPermanent',
    'composureMaxDelta',
    'selfDeltaPermanent',
    'waryStrangers',
    'philoDrinkersTrust',
    'missedClueNote',
    'hiddenLayerSeen',
    'activePenaltyLabel',
  ],
  itemsAndLies: ['id', 'name', 'kind', 'slots', 'droppable', 'source', 'description'],
  relics: ['id', 'name', 'does', 'rechargesWhen', 'useLabel', 'useText'],
  canvases: ['id', 'name', 'itemId', 'burdenPrefix', 'burdenName', 'slots', 'subject', 'does', 'seenRequirement', 'useLabel', 'paintLabel', 'useText', 'burdenText'],
  rumours: [
    'id',
    'title',
    'source',
    'startsTrue',
    'threshold',
    'gossip',
    'crookedTruth',
    'effectOnManifest',
    'burdenId',
    'burdenName',
    'confessLabel',
    'witnessDelta',
  ],
  thirtiethClues: ['id', 'title', 'whereFound', 'text'],
  companions: ['id', 'name', 'role', 'startingTrust', 'values', 'dislikes', 'sharedMoveName', 'personality', 'autonomousStyle'],
  characters: ['id', 'name', 'role', 'note', 'age', 'city'],
  cityLocations: ['id', 'name', 'shortRole', 'goodEffect', 'badEffect', 'dangerNote', 'timeFlavor', 'goodRollText', 'badRollText', 'goodEffectLabel', 'badEffectLabel'],
  chapters: ['id', 'number', 'title', 'lie', 'effect', 'night', 'mainFight'],
  encounters: [
    'id',
    'mode',
    'title',
    'subtitle',
    'location',
    'clockLabel',
    'summary',
    'sceneryTip',
    'gridSize',
    'moveRange',
    'coverBonus',
  ],
  endings: ['id', 'order', 'title', 'needs', 'lastImage', 'note'],
  replayModes: ['id', 'label', 'shortRule', 'detail'],
};

const REQUIRED_FIELDS_ON_ADD: Partial<Record<CanonCollectionKey, readonly string[]>> = {
  traits: ['label', 'min', 'max', 'start'],
  skills: ['label', 'startingBonus'],
  scars: ['roll', 'name', 'costNow', 'leaves'],
  itemsAndLies: ['name', 'kind'],
  relics: ['name', 'does'],
  canvases: ['name', 'slots', 'subject', 'does'],
  rumours: ['title', 'gossip'],
  thirtiethClues: ['title', 'text'],
  companions: ['name', 'role', 'startingTrust'],
  characters: ['name', 'role'],
  cityLocations: ['name', 'shortRole'],
  chapters: ['number', 'title', 'lie'],
  encounters: ['mode', 'title', 'summary'],
  endings: ['order', 'title', 'needs'],
  replayModes: ['label', 'shortRule'],
};

const RULES_STRING_ARRAY_FIELDS = new Set(['cityRules', 'writingRules', 'factions']);
const RULES_OBJECT_FIELDS = new Set(['difficulty', 'trustRange', 'traitRange', 'cityTime']);

export function containsForbiddenKey(obj: unknown, depth = 0): string | null {
  if (depth > 16 || obj === null || typeof obj !== 'object') return null;
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const hit = containsForbiddenKey(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const key of Object.keys(obj as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) return key;
    const hit = containsForbiddenKey((obj as Record<string, unknown>)[key], depth + 1);
    if (hit) return hit;
  }
  return null;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function isSafeSourcePath(p: string): boolean {
  if (!p || p.startsWith('/') || p.includes('\\') || p.includes('..') || p.includes('\0')) {
    return false;
  }
  return true;
}

function isValidJsonPrimitiveOrNested(v: unknown, depth = 0): boolean {
  if (depth > 4) return false;
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return true;
  if (typeof v === 'number') return Number.isFinite(v);
  if (Array.isArray(v)) return v.every((item) => isValidJsonPrimitiveOrNested(item, depth + 1));
  if (isPlainObject(v)) {
    return Object.entries(v).every(
      ([k, val]) => !FORBIDDEN_KEYS.has(k) && isValidJsonPrimitiveOrNested(val, depth + 1)
    );
  }
  return false;
}

function stableEquals(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => stableEquals(v, b[i]));
  }
  const ak = Object.keys(a as Record<string, unknown>).sort();
  const bk = Object.keys(b as Record<string, unknown>).sort();
  if (ak.length !== bk.length) return false;
  return ak.every(
    (k, i) =>
      k === bk[i] &&
      stableEquals(
        (a as Record<string, unknown>)[k],
        (b as Record<string, unknown>)[k]
      )
  );
}

export function computeFieldDiffs(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null
): FieldDiffEntry[] {
  const b = before || {};
  const a = after || {};
  const keys = Array.from(new Set([...Object.keys(b), ...Object.keys(a)]))
    .filter((k) => k !== '_meta')
    .sort();
  const diffs: FieldDiffEntry[] = [];
  for (const field of keys) {
    const hasB = Object.prototype.hasOwnProperty.call(b, field);
    const hasA = Object.prototype.hasOwnProperty.call(a, field);
    if (!hasB && hasA) {
      diffs.push({ field, changeType: 'added', before: undefined, after: a[field] });
    } else if (hasB && !hasA) {
      diffs.push({ field, changeType: 'removed', before: b[field], after: undefined });
    } else if (!stableEquals(b[field], a[field])) {
      diffs.push({ field, changeType: 'changed', before: b[field], after: a[field] });
    }
  }
  return diffs;
}

export function buildManifest(
  canon: GamePackCanon,
  sourceFiles: SourceFileHash[],
  baseCommitSha: string = PINNED_COMMIT_SHA,
  gameVersion: number = PINNED_GAME_VERSION
): CanonManifest {
  return {
    schemaVersion: GAME_PACK_SCHEMA_VERSION,
    repo: PINNED_REPO_NAME,
    sourceBranch: PINNED_SOURCE_BRANCH,
    sourceCommitSha: baseCommitSha,
    sourceCommitDate: PINNED_COMMIT_DATE,
    sourceCommitMessage: PINNED_COMMIT_MESSAGE,
    gameVersion,
    exportedAt: new Date().toISOString(),
    files: sourceFiles,
    counts: {
      traits: canon.traits.length,
      skills: canon.skills.length,
      startingComposure: Number(canon.rules.startingComposure ?? 10),
      maxPockets: Number(canon.rules.maxPockets ?? 10),
      scars: canon.scars.length,
      startingTrust: Number(canon.rules.startingTrust ?? 4),
      startingWitnesses: Number(canon.rules.startingWitnesses ?? 29),
      chapters: canon.chapters.length,
      cityLocations: canon.cityLocations.length,
      relics: canon.relics.length,
      canvases: canon.canvases.length,
      rumours: canon.rumours.length,
      thirtiethClues: canon.thirtiethClues.length,
      companions: canon.companions.length,
      encounterModes: canon.encounters.length,
      endings: canon.endings.length,
      replayModes: canon.replayModes.length,
    },
  };
}

export function buildGamePack(
  canon: GamePackCanon,
  studioDrafts: GamePack['studioDrafts'],
  sourceFiles: SourceFileHash[],
  baseCommitSha: string = PINNED_COMMIT_SHA,
  gameVersion: number = PINNED_GAME_VERSION
): GamePack {
  return {
    schemaVersion: GAME_PACK_SCHEMA_VERSION,
    kind: 'wet_paint_game_pack',
    gameVersion,
    manifest: buildManifest(canon, sourceFiles, baseCommitSha, gameVersion),
    storyBibleFile: 'Wet_Paint_story_bible_3e81b42c.md',
    contractsFile: 'contracts.d.ts',
    canon: structuredClone(canon),
    studioDrafts: structuredClone(studioDrafts),
  };
}

export function buildChatGptPrompt(manifest: CanonManifest): string {
  const hashPreview = manifest.files
    .map((f) => `- ${f.path} (sha256:${f.sha256}, ${f.byteLength} bytes)`)
    .join('\n');

  return `# ChatGPT Authoring Prompt — WET-PAINT Game Pack Exchange

You are the design and technical authority for **${manifest.repo}** (set in Veyra Quay).
I have attached the exported Game Pack from **Wet Paint Studio**:
- \`wet-paint-game-pack.json\` (authoritative structured data, schemaVersion \`${manifest.schemaVersion}\`, gameVersion \`${manifest.gameVersion}\`)
- \`Wet_Paint_story_bible_3e81b42c.md\` (exact read-only Story Bible — never treat Markdown as a mutation patch)
- \`WORLD_CANON.md\` (governing world, naming, and setting rules; read-only)
- \`PHASE0_ASSET_MANIFEST.md\` (authoritative inventory of planned game art and asset requirements; read-only)
- \`PHASE0_INTEGRATION_CONTRACT.md\` (asset dimensions, formats, IDs, ownership, and runtime integration rules; read-only)
- \`playable-story-source.json\` (read-only, commit-pinned TypeScript source for playable chapters and endings; never import this as a mutation patch)
- \`manifest.json\` (pinned branch \`${manifest.sourceBranch}\`, commit \`${manifest.sourceCommitSha}\`, and full SHA-256 hashes)
- \`contracts.d.ts\` (TypeScript contracts from the same game commit)

## Hard Rules (Must Follow)
1. **Never invent a new clue, lie, or ending.** Work strictly within established canon unless I explicitly ask for provisional concepts.
2. Preserve the Story Bible voice: short, concrete sentences; jokes come from people and institutions; every character wants something right now.
3. Respect exact game numbers: 6 traits (\`-10..+10\`), 4 skills (\`eye, mouth, hands, legs\`), 10 starting Composure, 10 Pocket slots, d6 Scar table (6 scars), Trust \`0–10\`, 29 starting witnesses, 5 chapters, 5 City Locations, 4 Relics, 3 Canvases, 3 Encounter modes (\`menu, grid, cards\`), 5 Endings, and 5 Replay modes (including \`standard\`).
4. Do **not** output executable code, \`eval\`, or Markdown diffs as the import payload.
5. Return **ONLY** a valid JSON \`ProposedChangeSet\` block matching this exact contract so I can import, inspect field-level diffs, approve/reject individual operations, and apply safely inside Wet Paint Studio:

\`\`\`json
{
  "schemaVersion": "${manifest.schemaVersion}",
  "kind": "wet_paint_change_set",
  "baseRepo": "${manifest.repo}",
  "baseCommitSha": "${manifest.sourceCommitSha}",
  "baseGameVersion": ${manifest.gameVersion},
  "baseFileHashes": {
${manifest.files
  .slice(0, 4)
  .map((f) => `    "${f.path}": "${f.sha256}"`)
  .join(',\n')}
  },
  "author": "ChatGPT",
  "summary": "Brief description of the proposed canon revision",
  "operations": [
    {
      "opId": "op_001",
      "action": "modify",
      "collection": "cityLocations",
      "recordId": "tank_bunder",
      "targetSourceFile": "src/data/cityTime.ts",
      "reason": "Why this edit improves the scene or clarity",
      "after": {
        "id": "tank_bunder",
        "name": "Room 19 · Orison Quay",
        "shortRole": "Room 19 landing · Door lettering"
      }
    }
  ]
}
\`\`\`

## Pinned Source File Hashes
${hashPreview}

## Task
Review the structured Game Pack against the read-only Story Bible, WORLD_CANON, Phase 0 asset manifest, Phase 0 integration contract, and playable-story-source bundle. Use the source bundle to verify actual node IDs, choices, flags, effects, requirements, and ending routes. Never modify game source directly; propose only canon-field operations supported by the Studio allowlists. Check names and locations against WORLD_CANON. Return your proposed \`ProposedChangeSet\` JSON below (with clear \`reason\` strings per operation).
`;
}

export function buildReviewedChangeReport(
  changeSet: ProposedChangeSet,
  appliedOps: ProposedOperation[]
): string {
  const lines = [
    `# WET-PAINT Reviewed Change Report`,
    ``,
    `- **Repository**: \`${changeSet.baseRepo}\``,
    `- **Base Commit SHA**: \`${changeSet.baseCommitSha}\``,
    `- **Game Version**: \`${changeSet.baseGameVersion}\``,
    `- **Schema Version**: \`${changeSet.schemaVersion}\``,
    `- **Author**: ${changeSet.author}`,
    `- **Summary**: ${changeSet.summary}`,
    `- **Approved Operations**: ${appliedOps.length}`,
    ``,
    `## Destination Mapping`,
    ``,
    `| Op ID | Action | Collection | Record ID | Target Source File | Reason |`,
    `| :--- | :--- | :--- | :--- | :--- | :--- |`,
    ...appliedOps.map(
      (op) =>
        `| \`${op.opId}\` | ${op.action} | \`${op.collection}\` | \`${op.recordId}\` | \`${op.targetSourceFile}\` | ${op.reason.replace(/\|/g, '/')} |`
    ),
    ``,
    `> Note: Wet Paint Studio does not push directly to GitHub \`main\`. Apply reviewed edits manually to the destination files above.`,
  ];
  return lines.join('\n');
}

function getCurrentRecord(
  canon: GamePackCanon,
  collection: CanonCollectionKey,
  recordId: string
): Record<string, unknown> | null {
  if (collection === 'rules') return canon.rules;
  const arr = canon[collection];
  const hit = arr.find((r) => r.id === recordId);
  return hit ? (structuredClone(hit) as Record<string, unknown>) : null;
}

function parseSemverMajor(v: string): number | null {
  const m = String(v).trim().match(/^(\d+)\.(\d+)\.(\d+)$/);
  return m ? parseInt(m[1], 10) : null;
}

export function validateAndDiffChangeSet(
  rawText: string,
  currentCanon: GamePackCanon,
  sourceFiles: SourceFileHash[],
  pinnedCommitSha: string = PINNED_COMMIT_SHA,
  pinnedGameVersion: number = PINNED_GAME_VERSION
): ChangeSetAnalysis {
  const emptyCounts = { added: 0, modified: 0, deleted: 0, errors: 0, warnings: 0 };

  // Refuse obvious raw Markdown mutation attempts
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      parseOk: false,
      canApply: false,
      schemaCompatible: false,
      isStaleRevision: false,
      staleReasons: [],
      globalIssues: [{ severity: 'error', code: 'EMPTY_INPUT', message: 'Paste or upload a ProposedChangeSet JSON file.' }],
      operations: [],
      counts: { ...emptyCounts, errors: 1 },
      changeSet: null,
    };
  }
  if (trimmed.startsWith('#') && !trimmed.startsWith('{')) {
    return {
      parseOk: false,
      canApply: false,
      schemaCompatible: false,
      isStaleRevision: false,
      staleReasons: [],
      globalIssues: [
        {
          severity: 'error',
          code: 'MARKDOWN_REJECTED',
          message:
            'Markdown is a read-only companion and cannot mutate structured game data. Import a ProposedChangeSet JSON file instead.',
        },
      ],
      operations: [],
      counts: { ...emptyCounts, errors: 1 },
      changeSet: null,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (e) {
    return {
      parseOk: false,
      canApply: false,
      schemaCompatible: false,
      isStaleRevision: false,
      staleReasons: [],
      globalIssues: [
        {
          severity: 'error',
          code: 'INVALID_JSON',
          message: e instanceof Error ? `Malformed JSON: ${e.message}` : 'Malformed JSON.',
        },
      ],
      operations: [],
      counts: { ...emptyCounts, errors: 1 },
      changeSet: null,
    };
  }

  const globalIssues: ValidationIssue[] = [];
  const forbidden = containsForbiddenKey(parsed);
  if (forbidden) {
    globalIssues.push({
      severity: 'error',
      code: 'FORBIDDEN_KEY',
      message: `Rejected unsafe key "${forbidden}" in imported JSON.`,
    });
    return {
      parseOk: false,
      canApply: false,
      schemaCompatible: false,
      isStaleRevision: false,
      staleReasons: [],
      globalIssues,
      operations: [],
      counts: { ...emptyCounts, errors: 1 },
      changeSet: null,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      parseOk: false,
      canApply: false,
      schemaCompatible: false,
      isStaleRevision: false,
      staleReasons: [],
      globalIssues: [{ severity: 'error', code: 'NOT_OBJECT', message: 'Root JSON value must be an object.' }],
      operations: [],
      counts: { ...emptyCounts, errors: 1 },
      changeSet: null,
    };
  }

  const cs = parsed as Partial<ProposedChangeSet>;

  if (cs.kind !== 'wet_paint_change_set') {
    globalIssues.push({
      severity: 'error',
      code: 'WRONG_KIND',
      message: `Expected kind "wet_paint_change_set", got "${String(cs.kind)}".`,
    });
  }

  const expectedMajor = parseSemverMajor(GAME_PACK_SCHEMA_VERSION);
  const actualMajor = typeof cs.schemaVersion === 'string' ? parseSemverMajor(cs.schemaVersion) : null;
  const schemaCompatible = actualMajor !== null && actualMajor === expectedMajor;
  if (!schemaCompatible) {
    globalIssues.push({
      severity: 'error',
      code: 'SCHEMA_INCOMPATIBLE',
      message: `Incompatible schemaVersion "${String(cs.schemaVersion)}". Expected major version ${expectedMajor}.x.x.`,
    });
  } else if (cs.schemaVersion !== GAME_PACK_SCHEMA_VERSION) {
    globalIssues.push({
      severity: 'warning',
      code: 'SCHEMA_MINOR_DIFF',
      message: `Minor schema version difference: imported "${cs.schemaVersion}" vs Studio "${GAME_PACK_SCHEMA_VERSION}".`,
    });
  }

  if (typeof cs.baseRepo !== 'string' || !cs.baseRepo.trim()) {
    globalIssues.push({
      severity: 'error',
      code: 'MISSING_REPO',
      message: `Missing required baseRepo. Expected "${PINNED_REPO_NAME}".`,
    });
  } else if (cs.baseRepo !== PINNED_REPO_NAME) {
    globalIssues.push({
      severity: 'error',
      code: 'WRONG_REPO',
      message: `Expected baseRepo "${PINNED_REPO_NAME}", got "${String(cs.baseRepo)}".`,
    });
  }

  if (typeof cs.baseGameVersion !== 'number' || !Number.isInteger(cs.baseGameVersion)) {
    globalIssues.push({
      severity: 'error',
      code: 'MISSING_GAME_VERSION',
      message: `Missing or non-integer baseGameVersion. Expected ${pinnedGameVersion}.`,
    });
  } else if (cs.baseGameVersion !== pinnedGameVersion) {
    globalIssues.push({
      severity: 'error',
      code: 'GAME_VERSION_MISMATCH',
      message: `Imported baseGameVersion (${String(cs.baseGameVersion)}) does not match pinned gameVersion (${pinnedGameVersion}).`,
    });
  }

  // Stale revision detection (strict commit SHA + full 64-char SHA-256 hashes)
  const staleReasons: string[] = [];
  if (typeof cs.baseCommitSha !== 'string' || !cs.baseCommitSha.trim()) {
    globalIssues.push({
      severity: 'error',
      code: 'MISSING_COMMIT_SHA',
      message: 'Missing required baseCommitSha — baseline revision cannot be verified.',
    });
    staleReasons.push('Missing baseCommitSha — baseline revision cannot be verified.');
  } else if (!COMMIT_SHA_RE.test(cs.baseCommitSha)) {
    globalIssues.push({
      severity: 'error',
      code: 'INVALID_COMMIT_SHA',
      message: `Invalid baseCommitSha "${cs.baseCommitSha}". Expected a full 40-character lowercase hex commit SHA.`,
    });
    staleReasons.push('Malformed baseCommitSha (must be 40-character lowercase hex).');
  } else if (cs.baseCommitSha !== pinnedCommitSha) {
    staleReasons.push(
      `Commit mismatch: change set targets ${cs.baseCommitSha}, Studio baseline is ${pinnedCommitSha}.`
    );
  }

  const hashMap = new Map(sourceFiles.map((f) => [f.path, f.sha256]));
  if (cs.baseFileHashes !== undefined) {
    if (!isPlainObject(cs.baseFileHashes)) {
      globalIssues.push({
        severity: 'error',
        code: 'INVALID_FILE_HASHES',
        message: 'baseFileHashes must be an object mapping repository paths to 64-character SHA-256 hashes.',
      });
    } else {
      for (const [path, providedHash] of Object.entries(cs.baseFileHashes)) {
        if (typeof providedHash !== 'string' || !SHA256_HEX_RE.test(providedHash)) {
          globalIssues.push({
            severity: 'error',
            code: 'INVALID_FILE_HASH',
            path,
            message: `Invalid SHA-256 hash for "${path}": got "${String(providedHash)}". Expected a full 64-character lowercase hex digest.`,
          });
          staleReasons.push(`Invalid or truncated SHA-256 hash for ${path}.`);
          continue;
        }
        const expected = hashMap.get(path);
        if (!expected) {
          globalIssues.push({
            severity: 'warning',
            code: 'UNKNOWN_MANIFEST_PATH',
            path,
            message: `File "${path}" in baseFileHashes is not present in the pinned source manifest.`,
          });
        } else if (expected !== providedHash) {
          staleReasons.push(
            `Stale file hash for ${path}: expected ${expected}, got ${providedHash}.`
          );
        }
      }
    }
  }

  const isStaleRevision = staleReasons.length > 0;
  if (isStaleRevision) {
    globalIssues.push({
      severity: 'warning',
      code: 'STALE_REVISION',
      message: staleReasons.join(' '),
    });
  }

  if (!Array.isArray(cs.operations)) {
    globalIssues.push({
      severity: 'error',
      code: 'MISSING_OPERATIONS',
      message: 'Change set must contain an "operations" array.',
    });
  }

  const seenOpIds = new Set<string>();
  const reviewed: ReviewedOperation[] = [];
  let added = 0;
  let modified = 0;
  let deleted = 0;

  for (const rawOp of Array.isArray(cs.operations) ? cs.operations : []) {
    const op = rawOp as Partial<ProposedOperation>;
    const issues: ValidationIssue[] = [];
    let guardrailBlocked = false;

    if (!isPlainObject(op)) {
      issues.push({ severity: 'error', code: 'BAD_OP', message: 'Operation entry must be an object.' });
      reviewed.push({
        op: rawOp as ProposedOperation,
        valid: false,
        issues,
        currentRecord: null,
        diffs: [],
        guardrailBlocked: false,
      });
      continue;
    }

    if (!op.opId || typeof op.opId !== 'string' || !op.opId.trim()) {
      issues.push({ severity: 'error', code: 'MISSING_OP_ID', message: 'Operation missing string opId.' });
    } else if (seenOpIds.has(op.opId)) {
      issues.push({ severity: 'error', code: 'DUPLICATE_OP_ID', opId: op.opId, message: `Duplicate opId "${op.opId}".` });
    } else {
      seenOpIds.add(op.opId);
    }

    if (!op.action || !['add', 'modify', 'delete'].includes(op.action)) {
      issues.push({ severity: 'error', code: 'INVALID_ACTION', opId: op.opId, message: `Invalid action "${String(op.action)}".` });
    }

    const hasValidCollection = !!op.collection && VALID_COLLECTIONS.has(op.collection);
    if (!hasValidCollection) {
      issues.push({
        severity: 'error',
        code: 'INVALID_COLLECTION',
        opId: op.opId,
        message: `Unknown collection "${String(op.collection)}".`,
      });
    }

    if (!op.recordId || typeof op.recordId !== 'string' || !RECORD_ID_RE.test(op.recordId)) {
      issues.push({
        severity: 'error',
        code: 'INVALID_RECORD_ID',
        opId: op.opId,
        message: `Invalid or missing recordId "${String(op.recordId)}". Use alphanumeric characters, hyphens, or underscores only.`,
      });
    }

    const collection = op.collection as CanonCollectionKey;

    // Strict destination mapping validation
    const allowedFiles = hasValidCollection ? COLLECTION_ALLOWED_SOURCE_FILES[collection] : [];
    if (typeof op.targetSourceFile !== 'string' || !op.targetSourceFile.trim()) {
      issues.push({
        severity: 'error',
        code: 'MISSING_TARGET_FILE',
        opId: op.opId,
        message: 'Operation must specify targetSourceFile matching the collection’s repository source file.',
      });
    } else if (!isSafeSourcePath(op.targetSourceFile)) {
      issues.push({
        severity: 'error',
        code: 'INVALID_TARGET_SOURCE_FILE',
        opId: op.opId,
        path: op.targetSourceFile,
        message: `Unsafe targetSourceFile path "${op.targetSourceFile}".`,
      });
    } else if (hasValidCollection && !allowedFiles.includes(op.targetSourceFile)) {
      issues.push({
        severity: 'error',
        code: 'INVALID_TARGET_SOURCE_FILE',
        opId: op.opId,
        path: op.targetSourceFile,
        message: `targetSourceFile "${op.targetSourceFile}" is not allowed for collection "${collection}". Allowed: ${allowedFiles.join(', ')}.`,
      });
    }

    const current =
      hasValidCollection && typeof op.recordId === 'string' && RECORD_ID_RE.test(op.recordId)
        ? getCurrentRecord(currentCanon, collection, op.recordId)
        : null;

    // Rules singleton protection
    if (hasValidCollection && collection === 'rules' && (op.action === 'add' || op.action === 'delete')) {
      issues.push({
        severity: 'error',
        code: 'RULES_SINGLETON_ACTION',
        opId: op.opId,
        message: `Collection "rules" is a singleton object and only supports action "modify".`,
      });
    }

    // Explicit rejection of duplicate additions
    if (op.action === 'add' && current && collection !== 'rules') {
      issues.push({
        severity: 'error',
        code: 'DUPLICATE_RECORD_ID',
        opId: op.opId,
        message: `Record "${op.recordId}" already exists in ${op.collection}. Duplicate additions are rejected — use action "modify" to update it.`,
      });
    }

    if ((op.action === 'modify' || op.action === 'delete') && !current && collection !== 'rules') {
      issues.push({
        severity: 'error',
        code: 'TARGET_NOT_FOUND',
        opId: op.opId,
        message: `Cannot ${op.action} missing record "${op.recordId}" in ${op.collection}.`,
      });
    }

    if ((op.action === 'add' || op.action === 'modify') && !isPlainObject(op.after)) {
      issues.push({
        severity: 'error',
        code: 'MISSING_AFTER',
        opId: op.opId,
        message: `Action "${op.action}" requires a plain object "after" payload.`,
      });
    }

    // Strict field allowlist, _meta protection, type validation & mechanical bounds
    if (isPlainObject(op.after) && hasValidCollection) {
      const a = op.after;
      const allowedFields = new Set(COLLECTION_ALLOWED_FIELDS[collection]);

      for (const [key, val] of Object.entries(a)) {
        if (key === '_meta') {
          issues.push({
            severity: 'error',
            code: 'META_OVERRIDE_FORBIDDEN',
            opId: op.opId,
            path: key,
            message: 'Imported records cannot override "_meta" provenance metadata.',
          });
          continue;
        }
        if (FORBIDDEN_EXEC_FIELDS.has(key)) {
          issues.push({
            severity: 'error',
            code: 'NO_EXEC_CODE',
            opId: op.opId,
            path: key,
            message: `Forbidden executable/markup field "${key}" in imported payload.`,
          });
          continue;
        }
        if (!allowedFields.has(key)) {
          issues.push({
            severity: 'error',
            code: 'UNKNOWN_FIELD',
            opId: op.opId,
            path: key,
            message: `Unknown property "${key}" is not allowed on collection "${collection}".`,
          });
          continue;
        }
        if (!isValidJsonPrimitiveOrNested(val)) {
          issues.push({
            severity: 'error',
            code: 'INVALID_FIELD_VALUE',
            opId: op.opId,
            path: key,
            message: `Field "${key}" contains an invalid or overly nested value.`,
          });
          continue;
        }
        if (collection === 'rules') {
          if (RULES_STRING_ARRAY_FIELDS.has(key)) {
            if (!Array.isArray(val) || !val.every((item) => typeof item === 'string')) {
              issues.push({
                severity: 'error',
                code: 'INVALID_FIELD_TYPE',
                opId: op.opId,
                path: key,
                message: `Rules field "${key}" must be an array of strings.`,
              });
            }
          } else if (RULES_OBJECT_FIELDS.has(key) && !isPlainObject(val)) {
            issues.push({
              severity: 'error',
              code: 'INVALID_FIELD_TYPE',
              opId: op.opId,
              path: key,
              message: `Rules field "${key}" must be an object.`,
            });
          }
        }
      }

      if (collection !== 'rules' && a.id !== undefined && a.id !== op.recordId) {
        issues.push({
          severity: 'error',
          code: 'RECORD_ID_MISMATCH',
          opId: op.opId,
          path: 'id',
          message: `Payload id "${String(a.id)}" does not match operation recordId "${op.recordId}".`,
        });
      }

      if (op.action === 'add') {
        const required = REQUIRED_FIELDS_ON_ADD[collection] || [];
        for (const reqField of required) {
          if (a[reqField] === undefined || a[reqField] === null || a[reqField] === '') {
            issues.push({
              severity: 'error',
              code: 'MISSING_REQUIRED_FIELD',
              opId: op.opId,
              path: reqField,
              message: `New record in "${collection}" is missing required field "${reqField}".`,
            });
          }
        }
      }

      if (collection === 'traits') {
        if (typeof a.min === 'number' && (a.min < -10 || a.min > 10)) {
          issues.push({ severity: 'error', code: 'TRAIT_RANGE', opId: op.opId, path: 'min', message: 'Trait min must remain within -10..+10.' });
        }
        if (typeof a.max === 'number' && (a.max < -10 || a.max > 10)) {
          issues.push({ severity: 'error', code: 'TRAIT_RANGE', opId: op.opId, path: 'max', message: 'Trait max must remain within -10..+10.' });
        }
        if (typeof a.start === 'number' && (a.start < -10 || a.start > 10)) {
          issues.push({ severity: 'error', code: 'TRAIT_RANGE', opId: op.opId, path: 'start', message: 'Trait start value must be within -10..+10.' });
        }
      }
      if (collection === 'companions' && typeof a.startingTrust === 'number') {
        if (a.startingTrust < 0 || a.startingTrust > 10) {
          issues.push({
            severity: 'error',
            code: 'TRUST_RANGE',
            opId: op.opId,
            path: 'startingTrust',
            message: 'Companion Trust must stay within 0..10.',
          });
        }
      }
      if (collection === 'rules') {
        if (a.repo !== undefined && a.repo !== PINNED_REPO_NAME) {
          issues.push({
            severity: 'error',
            code: 'WRONG_REPO',
            opId: op.opId,
            path: 'repo',
            message: `Cannot change rules.repo away from "${PINNED_REPO_NAME}".`,
          });
        }
        if (a.gameVersion !== undefined && a.gameVersion !== pinnedGameVersion) {
          issues.push({
            severity: 'error',
            code: 'GAME_VERSION_MISMATCH',
            opId: op.opId,
            path: 'gameVersion',
            message: `Cannot alter rules.gameVersion inside a ChangeSet targeting v${pinnedGameVersion}.`,
          });
        }
      }
    }

    // Story Bible Canon Guardrail: Never invent a new clue, lie, or ending.
    if (op.action === 'add' && !current) {
      const isNewEnding = collection === 'endings';
      const isNewThirtiethClue = collection === 'thirtiethClues';
      const isNewClueOrLie =
        collection === 'itemsAndLies' &&
        (op.after?.kind === 'lie' || op.after?.kind === 'clue');
      if (isNewEnding || isNewThirtiethClue || isNewClueOrLie) {
        guardrailBlocked = true;
        issues.push({
          severity: 'warning',
          code: 'CANON_GUARDRAIL',
          opId: op.opId,
          message:
            'Story Bible rule: "Never invent a new clue, lie or ending." Review carefully before approving.',
        });
      }
    }

    const beforeForDiff = op.action === 'add' ? null : current;
    const afterForDiff =
      op.action === 'delete'
        ? null
        : op.action === 'modify' && isPlainObject(op.after) && current
        ? { ...current, ...op.after }
        : isPlainObject(op.after)
        ? op.after
        : null;

    const diffs = computeFieldDiffs(beforeForDiff, afterForDiff);

    if (op.action === 'add') added++;
    else if (op.action === 'modify') modified++;
    else if (op.action === 'delete') deleted++;

    const normalizedOp: ProposedOperation = {
      opId: op.opId || 'invalid',
      action: (op.action as ProposedOperation['action']) || 'modify',
      collection,
      recordId: op.recordId || 'unknown',
      targetSourceFile: typeof op.targetSourceFile === 'string' ? op.targetSourceFile : '',
      reason: typeof op.reason === 'string' ? op.reason : '',
      before: beforeForDiff,
      after: isPlainObject(op.after) ? op.after : null,
      canonNote: op.canonNote,
    };

    reviewed.push({
      op: normalizedOp,
      valid: !issues.some((i) => i.severity === 'error'),
      issues,
      currentRecord: current,
      diffs,
      guardrailBlocked,
    });
  }

  const allIssues = [...globalIssues, ...reviewed.flatMap((r) => r.issues)];
  const errors = allIssues.filter((i) => i.severity === 'error').length;
  const warnings = allIssues.filter((i) => i.severity === 'warning').length;

  const hasFatalGlobal = globalIssues.some((i) => i.severity === 'error');
  return {
    parseOk: true,
    canApply: !hasFatalGlobal && reviewed.length > 0,
    schemaCompatible,
    isStaleRevision,
    staleReasons,
    globalIssues,
    operations: reviewed,
    counts: { added, modified, deleted, errors, warnings },
    changeSet: cs as ProposedChangeSet,
  };
}

export function applyAcceptedOperations(
  currentCanon: GamePackCanon,
  ops: ProposedOperation[],
  commitSha: string = PINNED_COMMIT_SHA
): GamePackCanon {
  const next = structuredClone(currentCanon);

  for (const op of ops) {
    if (!VALID_COLLECTIONS.has(op.collection)) continue;

    if (op.collection === 'rules') {
      if (op.action === 'modify' && op.after && isPlainObject(op.after)) {
        const allowed = new Set(COLLECTION_ALLOWED_FIELDS.rules);
        const safePatch: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(op.after)) {
          if (allowed.has(k) && k !== '_meta' && !FORBIDDEN_KEYS.has(k) && !FORBIDDEN_EXEC_FIELDS.has(k)) {
            safePatch[k] = structuredClone(v);
          }
        }
        next.rules = { ...next.rules, ...safePatch };
      }
      continue;
    }

    const allowed = new Set(COLLECTION_ALLOWED_FIELDS[op.collection]);
    const list = next[op.collection];
    const idx = list.findIndex((r) => r.id === op.recordId);

    if (op.action === 'delete') {
      if (idx >= 0) list.splice(idx, 1);
      continue;
    }

    if (op.action === 'add' && op.after && isPlainObject(op.after)) {
      // Never silently overwrite an existing record on add
      if (idx >= 0) continue;
      const safeBody: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(op.after)) {
        if (allowed.has(k) && k !== '_meta' && !FORBIDDEN_KEYS.has(k) && !FORBIDDEN_EXEC_FIELDS.has(k)) {
          safeBody[k] = structuredClone(v);
        }
      }
      const created: CanonRecord = {
        ...safeBody,
        id: op.recordId,
        _meta: {
          sourceFile: op.targetSourceFile || COLLECTION_TO_DEFAULT_FILE[op.collection],
          sourceCommit: commitSha,
          canonStatus: 'provisional',
        },
      };
      list.push(created);
      continue;
    }

    if (op.action === 'modify' && op.after && isPlainObject(op.after)) {
      if (idx >= 0) {
        const existing = list[idx];
        const safePatch: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(op.after)) {
          if (allowed.has(k) && k !== '_meta' && k !== 'id' && !FORBIDDEN_KEYS.has(k) && !FORBIDDEN_EXEC_FIELDS.has(k)) {
            safePatch[k] = structuredClone(v);
          }
        }
        list[idx] = {
          ...existing,
          ...safePatch,
          id: existing.id,
          // Always preserve existing canon provenance metadata on modify
          _meta: existing._meta
            ? structuredClone(existing._meta)
            : {
                sourceFile: op.targetSourceFile || COLLECTION_TO_DEFAULT_FILE[op.collection],
                sourceCommit: commitSha,
                canonStatus: 'established',
              },
        };
      }
    }
  }

  return next;
}
