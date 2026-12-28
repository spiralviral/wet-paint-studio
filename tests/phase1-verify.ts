import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { createPinnedCanonSnapshot, getPinnedFileHash, PINNED_SOURCE_FILES } from '../src/data/canonSnapshot.ts';
import {
  applyAcceptedOperations,
  buildChatGptPrompt,
  buildGamePack,
  buildReviewedChangeReport,
  COLLECTION_ALLOWED_FIELDS,
  SHA256_HEX_RE,
  validateAndDiffChangeSet,
} from '../src/lib/gamePackEngine.ts';
import {
  applyImportedBackupWithSafetySnapshot,
  buildBackupArchive,
  createInitialCanonState,
  parseBackupArchive,
} from '../src/lib/studioDb.ts';
import {
  GAME_PACK_SCHEMA_VERSION,
  PINNED_COMMIT_SHA,
  PINNED_GAME_VERSION,
  PINNED_REPO_NAME,
} from '../src/types/studioCanon.ts';

function test(name: string, fn: () => void) {
  fn();
  console.log(`PASS: ${name}`);
}

const baseCanon = createPinnedCanonSnapshot();
const rawManifest = JSON.parse(fs.readFileSync('public/canon/source-hashes.json', 'utf8')) as {
  repo: string;
  commitSha: string;
  gameVersion: number;
  sourceBranch: string;
  files: Array<{ path: string; sha256: string; byteLength: number; domain: string }>;
};
const cityTimeHash = getPinnedFileHash('src/data/cityTime.ts')!;
const rulesHash = getPinnedFileHash('src/data/rules.ts')!;

// 1. Canon integrity counts + single full 64-char SHA-256 manifest consistency
test('Canon counts and full 64-char SHA-256 manifest match pinned WET-PAINT repository', () => {
  assert.equal(baseCanon.traits.length, 6);
  assert.equal(baseCanon.skills.length, 4);
  assert.equal(baseCanon.rules.startingComposure, 10);
  assert.equal(baseCanon.rules.maxPockets, 10);
  assert.equal(baseCanon.scars.length, 6);
  assert.equal(baseCanon.rules.startingTrust, 4);
  assert.equal(baseCanon.rules.startingWitnesses, 29);
  assert.equal(baseCanon.chapters.length, 5);
  assert.equal(baseCanon.cityLocations.length, 5);
  assert.equal(baseCanon.relics.length, 4);
  assert.equal(baseCanon.canvases.length, 3);
  assert.equal(baseCanon.rumours.length, 4);
  assert.equal(baseCanon.thirtiethClues.length, 3);
  assert.equal(baseCanon.companions.length, 6);
  assert.equal(baseCanon.encounters.length, 3);
  assert.equal(baseCanon.endings.length, 5);
  assert.equal(baseCanon.replayModes.length, 5);
  assert.ok(baseCanon.replayModes.some((r) => r.id === 'standard'));
  assert.equal(baseCanon.characters.length, 16);
  assert.equal(baseCanon.characters.find((r) => r.id === 'milo')?.name, 'Milo Okafor');
  assert.equal(baseCanon.characters.find((r) => r.id === 'nira')?.name, 'Aoife Mensah');
  assert.equal(baseCanon.characters.find((r) => r.id === 'sable')?.name, 'Regional Registrar Marek Okoye');
  assert.equal(baseCanon.characters.find((r) => r.id === 'brant')?.name, 'Deputy Registrar Elias Ndlovu');
  assert.equal(baseCanon.cityLocations[0].name, 'Room 19 · Orison Quay');
  assert.equal(PINNED_GAME_VERSION, 2);

  // Single authoritative manifest verification
  assert.equal(rawManifest.repo, PINNED_REPO_NAME);
  assert.equal(rawManifest.commitSha, PINNED_COMMIT_SHA);
  assert.equal(rawManifest.gameVersion, PINNED_GAME_VERSION);
  assert.equal(rawManifest.sourceBranch, 'work/gpt-visual-audio');
  assert.ok(rawManifest.files.some((f) => f.path === 'docs/WORLD_CANON.md'));
  assert.ok(fs.existsSync('public/canon/PHASE0_ASSET_MANIFEST.md') && fs.existsSync('public/canon/PHASE0_INTEGRATION_CONTRACT.md'));
  assert.ok(rawManifest.files.some((f) => f.path === 'src/data/chapter5Nodes.ts'));
  assert.ok(rawManifest.files.some((f) => f.path === 'src/data/endingNodes.ts'));
  assert.equal(new Set(rawManifest.files.map((f) => f.path)).size, rawManifest.files.length);
  assert.equal(PINNED_SOURCE_FILES.length, rawManifest.files.length);
  assert.equal(PINNED_SOURCE_FILES.length, 28);
  for (let i = 0; i < rawManifest.files.length; i++) {
    assert.equal(PINNED_SOURCE_FILES[i].path, rawManifest.files[i].path);
    assert.equal(PINNED_SOURCE_FILES[i].sha256, rawManifest.files[i].sha256);
    assert.equal(PINNED_SOURCE_FILES[i].byteLength, rawManifest.files[i].byteLength);
    assert.match(PINNED_SOURCE_FILES[i].sha256, SHA256_HEX_RE);
  }
});

// 1a. Read-only playable source bundle is tied to the same exact commit
test('Playable story source bundle contains chapter and ending sources at the pinned commit', () => {
  const storyBundle = JSON.parse(fs.readFileSync('public/canon/playable-story-source.json', 'utf8')) as {
    sourceRepo: string;
    sourceBranch: string;
    sourceCommitSha: string;
    gameVersion: number;
    files: Array<{ path: string; content: string }>;
  };
  assert.equal(storyBundle.sourceRepo, PINNED_REPO_NAME);
  assert.equal(storyBundle.sourceBranch, 'work/gpt-visual-audio');
  assert.equal(storyBundle.sourceCommitSha, PINNED_COMMIT_SHA);
  assert.equal(storyBundle.gameVersion, PINNED_GAME_VERSION);
  assert.equal(storyBundle.files.length, 9);
  assert.ok(storyBundle.files.some((file) => file.path === 'src/data/chapter5Nodes.ts'));
  assert.ok(storyBundle.files.some((file) => file.path === 'src/data/endingNodes.ts'));
  assert.ok(storyBundle.files.every((file) => file.content.length > 0));
  for (const file of storyBundle.files) {
    const source = rawManifest.files.find((entry) => entry.path === file.path);
    assert.ok(source, `Missing manifest entry for ${file.path}`);
    assert.equal(createHash('sha256').update(file.content, 'utf8').digest('hex'), source.sha256);
    assert.equal(Buffer.byteLength(file.content, 'utf8'), source.byteLength);
  }
});

// 1b. Every pinned record field can pass the same allowlist used by ChangeSet imports
test('Pinned canon snapshot uses only collection fields accepted by the import validator', () => {
  for (const [collection, value] of Object.entries(baseCanon)) {
    const allowed = COLLECTION_ALLOWED_FIELDS[collection as keyof typeof COLLECTION_ALLOWED_FIELDS];
    if (!allowed) continue;
    const records = Array.isArray(value) ? value : [value];
    for (const record of records) {
      const unexpected = Object.keys(record as Record<string, unknown>)
        .filter((field) => field !== '_meta' && !allowed.includes(field));
      assert.deepEqual(unexpected, [], `${collection} contains fields outside its ChangeSet allowlist`);
    }
  }
});

// 2. Game Pack export & ChatGPT prompt emit full 64-char hashes
test('Game Pack export and ChatGPT prompt contain full SHA-256 digests and separate versions', () => {
  const pack = buildGamePack(baseCanon, { note: 'Studio-only', items: [] }, PINNED_SOURCE_FILES);
  assert.equal(pack.schemaVersion, GAME_PACK_SCHEMA_VERSION);
  assert.equal(pack.gameVersion, 2);
  assert.equal(pack.manifest.repo, PINNED_REPO_NAME);
  assert.equal(pack.manifest.sourceBranch, 'work/gpt-visual-audio');
  assert.equal(pack.manifest.sourceCommitSha, PINNED_COMMIT_SHA);
  assert.equal(pack.manifest.sourceCommitMessage, 'Add dramatic combat encounter design standard');
  assert.equal(pack.manifest.files.length, 28);
  assert.ok(pack.manifest.files.every((f) => SHA256_HEX_RE.test(f.sha256)));
  assert.equal(pack.manifest.counts.replayModes, 5);

  const prompt = buildChatGptPrompt(pack.manifest);
  assert.ok(prompt.includes('Never invent a new clue, lie, or ending'));
  assert.ok(prompt.includes('Veyra Quay'));
  assert.ok(prompt.includes('WORLD_CANON.md'));
  assert.ok(prompt.includes('playable-story-source.json'));
  assert.ok(prompt.includes('PHASE0_ASSET_MANIFEST.md') && prompt.includes('PHASE0_INTEGRATION_CONTRACT.md'));
  assert.ok(prompt.includes(PINNED_COMMIT_SHA));
  assert.ok(prompt.includes(cityTimeHash));
  assert.ok(prompt.includes(rulesHash));
});

// 3. Round-trip + exact partial diff + _meta preservation
test('Valid ProposedChangeSet produces exact diffs and preserves untouched records and _meta', () => {
  const originalMeta = structuredClone(
    baseCanon.cityLocations.find((x) => x.id === 'tank_bunder')?._meta
  );
  const payload = JSON.stringify({
    schemaVersion: '1.0.0',
    kind: 'wet_paint_change_set',
    baseRepo: PINNED_REPO_NAME,
    baseCommitSha: PINNED_COMMIT_SHA,
    baseGameVersion: 2,
    baseFileHashes: { 'src/data/cityTime.ts': cityTimeHash },
    author: 'ChatGPT',
    summary: 'Refine Tank Bunder description',
    operations: [
      {
        opId: 'op_1',
        action: 'modify',
        collection: 'cityLocations',
        recordId: 'tank_bunder',
        targetSourceFile: 'src/data/cityTime.ts',
        reason: 'Sharper concrete detail.',
        after: { shortRole: 'Room 19 landing · Wet door lettering' },
      },
    ],
  });
  const analysis = validateAndDiffChangeSet(payload, baseCanon, PINNED_SOURCE_FILES);
  assert.equal(analysis.parseOk, true);
  assert.equal(analysis.canApply, true);
  assert.equal(analysis.isStaleRevision, false);
  assert.equal(analysis.counts.modified, 1);
  assert.equal(analysis.counts.errors, 0);
  assert.equal(analysis.operations[0].valid, true);
  assert.equal(analysis.operations[0].diffs.length, 1);
  assert.equal(analysis.operations[0].diffs[0].field, 'shortRole');

  const updated = applyAcceptedOperations(baseCanon, [analysis.operations[0].op]);
  const modifiedRec = updated.cityLocations.find((x) => x.id === 'tank_bunder');
  assert.equal(modifiedRec?.shortRole, 'Room 19 landing · Wet door lettering');
  assert.deepEqual(modifiedRec?._meta, originalMeta);
  assert.deepEqual(updated.replayModes, baseCanon.replayModes);
  assert.deepEqual(updated.scars, baseCanon.scars);
  assert.deepEqual(updated.relics, baseCanon.relics);

  const report = buildReviewedChangeReport(analysis.changeSet!, [analysis.operations[0].op]);
  assert.ok(report.includes('src/data/cityTime.ts'));
});

// 4. Malformed JSON, raw Markdown, and prototype-pollution keys rejected
test('Malformed JSON, raw Markdown, and unsafe keys are rejected', () => {
  assert.equal(validateAndDiffChangeSet('{ broken json', baseCanon, PINNED_SOURCE_FILES).canApply, false);
  assert.equal(
    validateAndDiffChangeSet('# Story edit\nChange something', baseCanon, PINNED_SOURCE_FILES).globalIssues[0].code,
    'MARKDOWN_REJECTED'
  );
  const protoAttack = '{"kind":"wet_paint_change_set","schemaVersion":"1.0.0","__proto__":{"polluted":true}}';
  assert.equal(
    validateAndDiffChangeSet(protoAttack, baseCanon, PINNED_SOURCE_FILES).globalIssues[0].code,
    'FORBIDDEN_KEY'
  );
});

// 5. Header validation: repo, game version, schema version compatibility
test('Header enforces repo, gameVersion, and schemaVersion compatibility', () => {
  const missingRepoAndVer = JSON.stringify({
    schemaVersion: '1.0.0',
    kind: 'wet_paint_change_set',
    baseCommitSha: PINNED_COMMIT_SHA,
    operations: [],
  });
  const a0 = validateAndDiffChangeSet(missingRepoAndVer, baseCanon, PINNED_SOURCE_FILES);
  assert.equal(a0.canApply, false);
  assert.ok(a0.globalIssues.some((i) => i.code === 'MISSING_REPO'));
  assert.ok(a0.globalIssues.some((i) => i.code === 'MISSING_GAME_VERSION'));

  const wrongRepoAndVer = JSON.stringify({
    schemaVersion: '1.0.0',
    kind: 'wet_paint_change_set',
    baseRepo: 'other/REPO',
    baseGameVersion: 99,
    baseCommitSha: PINNED_COMMIT_SHA,
    operations: [],
  });
  const aWrong = validateAndDiffChangeSet(wrongRepoAndVer, baseCanon, PINNED_SOURCE_FILES);
  assert.equal(aWrong.canApply, false);
  assert.ok(aWrong.globalIssues.some((i) => i.code === 'WRONG_REPO'));
  assert.ok(aWrong.globalIssues.some((i) => i.code === 'GAME_VERSION_MISMATCH'));

  const majorBad = JSON.stringify({
    schemaVersion: '2.0.0',
    kind: 'wet_paint_change_set',
    baseRepo: PINNED_REPO_NAME,
    baseGameVersion: 2,
    baseCommitSha: PINNED_COMMIT_SHA,
    operations: [],
  });
  const a1 = validateAndDiffChangeSet(majorBad, baseCanon, PINNED_SOURCE_FILES);
  assert.equal(a1.schemaCompatible, false);
  assert.equal(a1.canApply, false);

  const minorDiff = JSON.stringify({
    schemaVersion: '1.1.0',
    kind: 'wet_paint_change_set',
    baseRepo: PINNED_REPO_NAME,
    baseGameVersion: 2,
    baseCommitSha: PINNED_COMMIT_SHA,
    operations: [
      {
        opId: 'op_m',
        action: 'modify',
        collection: 'cityLocations',
        recordId: 'tank_bunder',
        targetSourceFile: 'src/data/cityTime.ts',
        reason: 'Test minor',
        after: { shortRole: 'Updated' },
      },
    ],
  });
  const a2 = validateAndDiffChangeSet(minorDiff, baseCanon, PINNED_SOURCE_FILES);
  assert.equal(a2.schemaCompatible, true);
  assert.ok(a2.globalIssues.some((i) => i.code === 'SCHEMA_MINOR_DIFF'));
});

// 6. Stale revision detection (40-char commit SHA + full 64-char SHA-256 + reject truncated hashes)
test('Detects stale baseCommitSha, mismatched full SHA-256 hash, and rejects truncated prefixes', () => {
  const stale = JSON.stringify({
    schemaVersion: '1.0.0',
    kind: 'wet_paint_change_set',
    baseRepo: PINNED_REPO_NAME,
    baseGameVersion: 2,
    baseCommitSha: '0000000000000000000000000000000000000000',
    baseFileHashes: { 'src/data/rules.ts': 'a'.repeat(64) },
    operations: [],
  });
  const res = validateAndDiffChangeSet(stale, baseCanon, PINNED_SOURCE_FILES);
  assert.equal(res.isStaleRevision, true);
  assert.equal(res.staleReasons.length, 2);

  const truncated = JSON.stringify({
    schemaVersion: '1.0.0',
    kind: 'wet_paint_change_set',
    baseRepo: PINNED_REPO_NAME,
    baseGameVersion: 2,
    baseCommitSha: PINNED_COMMIT_SHA,
    baseFileHashes: { 'src/data/rules.ts': rulesHash.slice(0, 12) },
    operations: [],
  });
  const resTrunc = validateAndDiffChangeSet(truncated, baseCanon, PINNED_SOURCE_FILES);
  assert.equal(resTrunc.canApply, false);
  assert.equal(resTrunc.isStaleRevision, true);
  assert.ok(resTrunc.globalIssues.some((i) => i.code === 'INVALID_FILE_HASH'));
});

// 7. Strict op validation: destination allowlist, unknown fields, _meta override, duplicate add, exec code, rules guard, bounds
test('Rejects arbitrary targetSourceFile, unknown fields, _meta overrides, duplicate adds, and exec fields', () => {
  const adversarial = JSON.stringify({
    schemaVersion: '1.0.0',
    kind: 'wet_paint_change_set',
    baseRepo: PINNED_REPO_NAME,
    baseGameVersion: 2,
    baseCommitSha: PINNED_COMMIT_SHA,
    operations: [
      {
        opId: 'op_bad_dest',
        action: 'modify',
        collection: 'cityLocations',
        recordId: 'tank_bunder',
        targetSourceFile: '../evil.ts',
        reason: 'Path traversal',
        after: { shortRole: 'Nope' },
      },
      {
        opId: 'op_wrong_dest',
        action: 'modify',
        collection: 'cityLocations',
        recordId: 'tank_bunder',
        targetSourceFile: 'src/data/endings.ts',
        reason: 'Mismatched file',
        after: { shortRole: 'Nope' },
      },
      {
        opId: 'op_unknown_field',
        action: 'modify',
        collection: 'cityLocations',
        recordId: 'tank_bunder',
        targetSourceFile: 'src/data/cityTime.ts',
        reason: 'Unknown property',
        after: { shortRole: 'Ok', sneakyExtra: 'bad' },
      },
      {
        opId: 'op_meta_override',
        action: 'modify',
        collection: 'cityLocations',
        recordId: 'tank_bunder',
        targetSourceFile: 'src/data/cityTime.ts',
        reason: 'Spoof meta',
        after: { _meta: { canonStatus: 'provisional' } },
      },
      {
        opId: 'op_dup_add',
        action: 'add',
        collection: 'cityLocations',
        recordId: 'tank_bunder',
        targetSourceFile: 'src/data/cityTime.ts',
        reason: 'Duplicate add',
        after: { id: 'tank_bunder', name: 'Dup', shortRole: 'Dup' },
      },
      {
        opId: 'op_exec',
        action: 'modify',
        collection: 'cityLocations',
        recordId: 'tank_bunder',
        targetSourceFile: 'src/data/cityTime.ts',
        reason: 'Exec payload',
        after: { eval: 'alert(1)' },
      },
      {
        opId: 'op_rules_del',
        action: 'delete',
        collection: 'rules',
        recordId: 'rules',
        targetSourceFile: 'src/data/rules.ts',
        reason: 'Delete singleton',
      },
      {
        opId: 'op_bad_bounds',
        action: 'modify',
        collection: 'companions',
        recordId: 'nira',
        targetSourceFile: 'src/data/companions.ts',
        reason: 'Trust out of bounds',
        after: { startingTrust: 15 },
      },
    ],
  });
  const res = validateAndDiffChangeSet(adversarial, baseCanon, PINNED_SOURCE_FILES);
  assert.equal(res.operations.length, 8);
  assert.ok(res.operations.every((r) => !r.valid));
  assert.ok(res.operations[0].issues.some((i) => i.code === 'INVALID_TARGET_SOURCE_FILE'));
  assert.ok(res.operations[1].issues.some((i) => i.code === 'INVALID_TARGET_SOURCE_FILE'));
  assert.ok(res.operations[2].issues.some((i) => i.code === 'UNKNOWN_FIELD'));
  assert.ok(res.operations[3].issues.some((i) => i.code === 'META_OVERRIDE_FORBIDDEN'));
  assert.ok(res.operations[4].issues.some((i) => i.code === 'DUPLICATE_RECORD_ID'));
  assert.ok(res.operations[5].issues.some((i) => i.code === 'NO_EXEC_CODE'));
  assert.ok(res.operations[6].issues.some((i) => i.code === 'RULES_SINGLETON_ACTION'));
  assert.ok(res.operations[7].issues.some((i) => i.code === 'TRUST_RANGE'));
});

// 8. Canon guardrail flags invented clues, lies, and endings
test('Flags unauthorized invented lie/clue/ending operations', () => {
  const invented = JSON.stringify({
    schemaVersion: '1.0.0',
    kind: 'wet_paint_change_set',
    baseRepo: PINNED_REPO_NAME,
    baseGameVersion: 2,
    baseCommitSha: PINNED_COMMIT_SHA,
    operations: [
      {
        opId: 'op_bad_end',
        action: 'add',
        collection: 'endings',
        recordId: 'invented_ending',
        targetSourceFile: 'src/data/endings.ts',
        reason: 'Testing guardrail',
        after: { id: 'invented_ending', order: 6, title: 'Sixth Ending', needs: 'None' },
      },
      {
        opId: 'op_bad_lie',
        action: 'add',
        collection: 'itemsAndLies',
        recordId: 'lie_fake',
        targetSourceFile: 'src/data/itemsAndScars.ts',
        reason: 'Testing guardrail',
        after: { id: 'lie_fake', kind: 'lie', name: 'Invented Lie' },
      },
    ],
  });
  const res = validateAndDiffChangeSet(invented, baseCanon, PINNED_SOURCE_FILES);
  assert.equal(res.operations[0].valid, true);
  assert.equal(res.operations[1].valid, true);
  assert.equal(res.operations[0].guardrailBlocked, true);
  assert.equal(res.operations[1].guardrailBlocked, true);
  assert.equal(res.counts.added, 2);
});

// 9. Backup archive validation & pre-import safety snapshot
test('Backup archive validates repo/schema/structure and creates safety snapshot on restore', () => {
  const current = createInitialCanonState();
  const modifiedCanon = structuredClone(current.canon);
  modifiedCanon.cityLocations[0].shortRole = 'Active Workspace Version';
  current.canon = modifiedCanon;

  const archive = buildBackupArchive(createInitialCanonState());
  assert.equal(archive.repo, PINNED_REPO_NAME);
  const { archive: parsed, error } = parseBackupArchive(JSON.stringify(archive));
  assert.equal(error, null);
  assert.equal(parsed?.state.baseCommitSha, PINNED_COMMIT_SHA);
  assert.equal(parsed?.state.canon.replayModes.length, 5);
  assert.ok(parsed?.state.sourceFiles.every((f) => SHA256_HEX_RE.test(f.sha256)));

  const staleCommitArchive = structuredClone(archive);
  staleCommitArchive.state.baseCommitSha = '0000000000000000000000000000000000000000';
  assert.ok(parseBackupArchive(JSON.stringify(staleCommitArchive)).error?.includes('Stale backup baseline rejected'));

  const wrongGameVersionArchive = structuredClone(archive);
  wrongGameVersionArchive.state.gameVersion = 1;
  assert.ok(parseBackupArchive(JSON.stringify(wrongGameVersionArchive)).error?.includes('game version mismatch'));

  const wrongManifestArchive = structuredClone(archive);
  wrongManifestArchive.state.sourceFiles[0].sha256 = 'a'.repeat(64);
  assert.ok(parseBackupArchive(JSON.stringify(wrongManifestArchive)).error?.includes('source file manifest'));

  // Reject malformed, wrong repo, missing collection, and unsafe keys
  assert.ok(parseBackupArchive('{"bad":true}').error !== null);
  const wrongRepo = structuredClone(archive);
  (wrongRepo as unknown as Record<string, unknown>).repo = 'other/REPO';
  assert.ok(parseBackupArchive(JSON.stringify(wrongRepo)).error?.includes('repository mismatch'));

  const missingCol = structuredClone(archive) as unknown as { state: { canon: Record<string, unknown> } };
  delete missingCol.state.canon.endings;
  assert.ok(parseBackupArchive(JSON.stringify(missingCol)).error?.includes('endings'));

  assert.ok(
    parseBackupArchive('{"archiveKind":"wet_paint_studio_backup","schemaVersion":"1.0.0","__proto__":{"x":1}}').error?.includes('unsafe key')
  );

  // Restore creates pre-import safety snapshot preserving active workspace state
  const restored = applyImportedBackupWithSafetySnapshot(
    current,
    parsed!.state,
    'bk_safety_test',
    parsed!.exportedAt
  );
  assert.equal(restored.backups[0].id, 'bk_safety_test');
  assert.equal(
    restored.backups[0].canon.cityLocations[0].shortRole,
    'Active Workspace Version'
  );
  assert.equal(
    restored.canon.cityLocations[0].shortRole,
    'Room 19 landing · Door lettering'
  );
});

console.log('ALL PHASE 1.2 CHECKS PASSED.');
