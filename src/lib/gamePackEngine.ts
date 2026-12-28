import {
  GAME_PACK_SCHEMA_VERSION,
  PINNED_COMMIT_DATE,
  PINNED_COMMIT_SHA,
  PINNED_GAME_VERSION,
  PINNED_REPO_NAME,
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

function containsForbiddenKey(obj: unknown, depth = 0): string | null {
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
    sourceCommitSha: baseCommitSha,
    sourceCommitDate: PINNED_COMMIT_DATE,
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

You are the design and technical authority for **${manifest.repo}** (set in Kajal Bunder).
I have attached the exported Game Pack from **Wet Paint Studio**:
- \`wet-paint-game-pack.json\` (authoritative structured data, schemaVersion \`${manifest.schemaVersion}\`, gameVersion \`${manifest.gameVersion}\`)
- \`Wet_Paint_story_bible_3e81b42c.md\` (exact read-only companion Story Bible — do NOT treat Markdown as a mutation patch)
- \`manifest.json\` (pinned commit \`${manifest.sourceCommitSha}\` and file SHA-256 hashes)
- \`contracts.d.ts\` (TypeScript data contracts from the game repository)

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
        "name": "19 Tank Bunder",
        "shortRole": "Room 19 landing · Door lettering"
      }
    }
  ]
}
\`\`\`

## Pinned Source File Hashes
${hashPreview}

## Task
Review the attached Game Pack and Story Bible, verify consistency across chapters, clues, scars, and encounters, and return your proposed \`ProposedChangeSet\` JSON below (with clear \`reason\` strings per operation).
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
  pinnedCommitSha: string = PINNED_COMMIT_SHA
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

  if (cs.baseRepo && cs.baseRepo !== PINNED_REPO_NAME) {
    globalIssues.push({
      severity: 'error',
      code: 'WRONG_REPO',
      message: `Expected baseRepo "${PINNED_REPO_NAME}", got "${String(cs.baseRepo)}".`,
    });
  }

  if (cs.baseGameVersion !== undefined && cs.baseGameVersion !== PINNED_GAME_VERSION) {
    globalIssues.push({
      severity: 'warning',
      code: 'GAME_VERSION_MISMATCH',
      message: `Imported baseGameVersion (${String(cs.baseGameVersion)}) differs from pinned gameVersion (${PINNED_GAME_VERSION}).`,
    });
  }

  // Stale revision detection
  const staleReasons: string[] = [];
  if (typeof cs.baseCommitSha !== 'string' || !cs.baseCommitSha.trim()) {
    staleReasons.push('Missing baseCommitSha — baseline revision cannot be verified.');
  } else if (cs.baseCommitSha !== pinnedCommitSha) {
    staleReasons.push(
      `Commit mismatch: change set targets ${cs.baseCommitSha.slice(0, 12)}, Studio baseline is ${pinnedCommitSha.slice(0, 12)}.`
    );
  }

  const hashMap = new Map(sourceFiles.map((f) => [f.path, f.sha256]));
  if (cs.baseFileHashes && typeof cs.baseFileHashes === 'object') {
    for (const [path, providedHash] of Object.entries(cs.baseFileHashes)) {
      const expected = hashMap.get(path);
      if (expected && expected !== providedHash) {
        staleReasons.push(`Stale file hash for ${path}: expected ${expected}, got ${providedHash}.`);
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

    if (!op || typeof op !== 'object') {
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

    if (!op.opId || typeof op.opId !== 'string') {
      issues.push({ severity: 'error', code: 'MISSING_OP_ID', message: 'Operation missing string opId.' });
    } else if (seenOpIds.has(op.opId)) {
      issues.push({ severity: 'error', code: 'DUPLICATE_OP_ID', opId: op.opId, message: `Duplicate opId "${op.opId}".` });
    } else {
      seenOpIds.add(op.opId);
    }

    if (!op.action || !['add', 'modify', 'delete'].includes(op.action)) {
      issues.push({ severity: 'error', code: 'INVALID_ACTION', opId: op.opId, message: `Invalid action "${String(op.action)}".` });
    }

    if (!op.collection || !VALID_COLLECTIONS.has(op.collection)) {
      issues.push({
        severity: 'error',
        code: 'INVALID_COLLECTION',
        opId: op.opId,
        message: `Unknown collection "${String(op.collection)}".`,
      });
    }

    if (!op.recordId || typeof op.recordId !== 'string') {
      issues.push({ severity: 'error', code: 'MISSING_RECORD_ID', opId: op.opId, message: 'Missing recordId.' });
    }

    const collection = op.collection as CanonCollectionKey;
    const current =
      VALID_COLLECTIONS.has(collection) && typeof op.recordId === 'string'
        ? getCurrentRecord(currentCanon, collection, op.recordId)
        : null;

    // Validate operation semantics & numeric canon bounds
    if (op.action === 'add' && current) {
      issues.push({
        severity: 'warning',
        code: 'ADD_EXISTS',
        opId: op.opId,
        message: `Record "${op.recordId}" already exists in ${op.collection}; applying will replace it.`,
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

    if ((op.action === 'add' || op.action === 'modify') && (!op.after || typeof op.after !== 'object')) {
      issues.push({
        severity: 'error',
        code: 'MISSING_AFTER',
        opId: op.opId,
        message: `Action "${op.action}" requires an "after" object payload.`,
      });
    }

    // Mechanical range guards
    if (op.after && typeof op.after === 'object') {
      const a = op.after as Record<string, unknown>;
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
      if (typeof a.script === 'string' || typeof a.eval === 'string') {
        issues.push({
          severity: 'error',
          code: 'NO_EXEC_CODE',
          opId: op.opId,
          message: 'Executable script/eval fields are forbidden in imported packs.',
        });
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

    const beforeForDiff =
      op.action === 'add'
        ? null
        : current;
    const afterForDiff =
      op.action === 'delete'
        ? null
        : op.action === 'modify' && op.after && current
        ? { ...current, ...op.after }
        : (op.after as Record<string, unknown> | null) || null;

    const diffs = computeFieldDiffs(beforeForDiff, afterForDiff);

    if (op.action === 'add') added++;
    else if (op.action === 'modify') modified++;
    else if (op.action === 'delete') deleted++;

    const normalizedOp: ProposedOperation = {
      opId: op.opId || 'invalid',
      action: (op.action as ProposedOperation['action']) || 'modify',
      collection,
      recordId: op.recordId || 'unknown',
      targetSourceFile:
        typeof op.targetSourceFile === 'string' && op.targetSourceFile.trim()
          ? op.targetSourceFile
          : COLLECTION_TO_DEFAULT_FILE[collection] || 'src/data/rules.ts',
      reason: typeof op.reason === 'string' ? op.reason : '',
      before: beforeForDiff,
      after: op.after || null,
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
    if (op.collection === 'rules') {
      if (op.action === 'modify' && op.after) {
        next.rules = { ...next.rules, ...op.after };
      }
      continue;
    }

    const list = next[op.collection];
    const idx = list.findIndex((r) => r.id === op.recordId);

    if (op.action === 'delete') {
      if (idx >= 0) list.splice(idx, 1);
      continue;
    }

    if (op.action === 'add' && op.after) {
      const created: CanonRecord = {
        ...structuredClone(op.after),
        id: op.recordId,
        _meta: {
          sourceFile: op.targetSourceFile || COLLECTION_TO_DEFAULT_FILE[op.collection],
          sourceCommit: commitSha,
          canonStatus: 'provisional',
        },
      };
      if (idx >= 0) list[idx] = created;
      else list.push(created);
      continue;
    }

    if (op.action === 'modify' && op.after) {
      if (idx >= 0) {
        const existing = list[idx];
        list[idx] = {
          ...existing,
          ...structuredClone(op.after),
          id: existing.id,
          _meta: existing._meta || {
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
