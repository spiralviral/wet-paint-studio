import assert from 'node:assert/strict';
import { createPinnedCanonSnapshot, PINNED_SOURCE_FILES } from '../src/data/canonSnapshot.ts';
import {
  applyAcceptedOperations,
  buildChatGptPrompt,
  buildGamePack,
  buildReviewedChangeReport,
  validateAndDiffChangeSet,
} from '../src/lib/gamePackEngine.ts';
import { buildBackupArchive, createInitialCanonState, parseBackupArchive } from '../src/lib/studioDb.ts';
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

// 1. Canon integrity counts (exact commit 6e6939d96ad472bacea271a410ad1911a017be3b)
test('Canon counts match pinned WET-PAINT repository exactly', () => {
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
  assert.equal(PINNED_GAME_VERSION, 2);
});

// 2. Game Pack export & ChatGPT prompt contract
test('Game Pack export contains required manifest, separate versions, and prompt', () => {
  const pack = buildGamePack(
    baseCanon,
    { note: 'Studio-only', items: [] },
    PINNED_SOURCE_FILES
  );
  assert.equal(pack.schemaVersion, GAME_PACK_SCHEMA_VERSION);
  assert.equal(pack.gameVersion, 2);
  assert.equal(pack.manifest.repo, PINNED_REPO_NAME);
  assert.equal(pack.manifest.sourceCommitSha, PINNED_COMMIT_SHA);
  assert.equal(pack.manifest.files.length, 15);
  assert.equal(pack.manifest.counts.replayModes, 5);
  const prompt = buildChatGptPrompt(pack.manifest);
  assert.ok(prompt.includes('Never invent a new clue, lie, or ending'));
  assert.ok(prompt.includes(PINNED_COMMIT_SHA));
});

// 3. Round-trip + preservation of existing records + diff accuracy
test('Valid ProposedChangeSet produces exact diffs and preserves untouched records', () => {
  const payload = JSON.stringify({
    schemaVersion: '1.0.0',
    kind: 'wet_paint_change_set',
    baseRepo: PINNED_REPO_NAME,
    baseCommitSha: PINNED_COMMIT_SHA,
    baseGameVersion: 2,
    baseFileHashes: { 'src/data/cityTime.ts': '0e9b559c7667' },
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
  assert.equal(analysis.operations[0].diffs.length, 1);
  assert.equal(analysis.operations[0].diffs[0].field, 'shortRole');

  const updated = applyAcceptedOperations(baseCanon, [analysis.operations[0].op]);
  assert.equal(
    updated.cityLocations.find((x) => x.id === 'tank_bunder')?.shortRole,
    'Room 19 landing · Wet door lettering'
  );
  // Untouched collections remain identical
  assert.deepEqual(updated.replayModes, baseCanon.replayModes);
  assert.deepEqual(updated.scars, baseCanon.scars);
  assert.deepEqual(updated.relics, baseCanon.relics);

  const report = buildReviewedChangeReport(analysis.changeSet!, [analysis.operations[0].op]);
  assert.ok(report.includes('src/data/cityTime.ts'));
});

// 4. Invalid & malformed imports rejected safely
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

// 5. Schema version compatibility
test('Incompatible major schema version rejected; minor diff warns cleanly', () => {
  const majorBad = JSON.stringify({
    schemaVersion: '2.0.0',
    kind: 'wet_paint_change_set',
    baseRepo: PINNED_REPO_NAME,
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

// 6. Stale revision detection (commit SHA + file hash)
test('Detects stale baseCommitSha and mismatched file hash', () => {
  const stale = JSON.stringify({
    schemaVersion: '1.0.0',
    kind: 'wet_paint_change_set',
    baseRepo: PINNED_REPO_NAME,
    baseCommitSha: '0000000000000000000000000000000000000000',
    baseFileHashes: { 'src/data/rules.ts': 'deadbeef0000' },
    operations: [],
  });
  const res = validateAndDiffChangeSet(stale, baseCanon, PINNED_SOURCE_FILES);
  assert.equal(res.isStaleRevision, true);
  assert.equal(res.staleReasons.length, 2);
});

// 7. Canon guardrail flags invented clues, lies, and endings
test('Flags unauthorized invented lie/clue/ending operations', () => {
  const invented = JSON.stringify({
    schemaVersion: '1.0.0',
    kind: 'wet_paint_change_set',
    baseRepo: PINNED_REPO_NAME,
    baseCommitSha: PINNED_COMMIT_SHA,
    operations: [
      {
        opId: 'op_bad_end',
        action: 'add',
        collection: 'endings',
        recordId: 'invented_ending',
        targetSourceFile: 'src/data/endings.ts',
        reason: 'Testing guardrail',
        after: { id: 'invented_ending', title: 'Sixth Ending' },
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
  assert.equal(res.operations[0].guardrailBlocked, true);
  assert.equal(res.operations[1].guardrailBlocked, true);
  assert.equal(res.counts.added, 2);
});

// 8. Backup archive round-trip & integrity
test('Backup archive exports and parses cleanly without mutation', () => {
  const state = createInitialCanonState();
  const archive = buildBackupArchive(state);
  const raw = JSON.stringify(archive);
  const { archive: parsed, error } = parseBackupArchive(raw);
  assert.equal(error, null);
  assert.equal(parsed?.state.baseCommitSha, PINNED_COMMIT_SHA);
  assert.equal(parsed?.state.canon.replayModes.length, 5);
  assert.ok(parseBackupArchive('{"bad":true}').error !== null);
});

console.log('ALL PHASE 1 CHECKS PASSED.');
