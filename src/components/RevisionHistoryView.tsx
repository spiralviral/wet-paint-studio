import React, { useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import {
  PINNED_COMMIT_SHA,
  PINNED_GAME_VERSION,
  type BackupRecord,
  type StudioCanonState,
} from '../types/studioCanon';
import {
  buildBackupArchive,
  hasCurrentPinnedSourceManifest,
  parseBackupArchive,
} from '../lib/studioDb';
import { downloadTextFile } from '../lib/storage';

function canRestoreBackup(backup: BackupRecord, workspaceMatchesPin: boolean): boolean {
  return (
    workspaceMatchesPin &&
    backup.commitSha === PINNED_COMMIT_SHA &&
    backup.gameVersion === PINNED_GAME_VERSION &&
    Array.isArray(backup.sourceFiles) &&
    hasCurrentPinnedSourceManifest(backup.sourceFiles)
  );
}

interface RevisionHistoryViewProps {
  canonState: StudioCanonState;
  storageBackend: 'indexeddb' | 'localstorage';
  onRestoreBackup: (backup: BackupRecord) => void;
  onImportFullBackup: (next: StudioCanonState, archiveExportedAt?: string) => void;
  onResetToBaseline: () => void;
}

export const RevisionHistoryView: React.FC<RevisionHistoryViewProps> = ({
  canonState,
  storageBackend,
  onRestoreBackup,
  onImportFullBackup,
  onResetToBaseline,
}) => {
  const [msg, setMsg] = useState<{ text: string; isError?: boolean } | null>(null);
  const workspaceMatchesPin =
    canonState.baseCommitSha === PINNED_COMMIT_SHA &&
    canonState.gameVersion === PINNED_GAME_VERSION &&
    hasCurrentPinnedSourceManifest(canonState.sourceFiles);

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const { archive, error } = parseBackupArchive(String(reader.result || ''));
      if (error || !archive) {
        setMsg({ text: error || 'Invalid backup file.', isError: true });
      } else {
        onImportFullBackup(archive.state, archive.exportedAt);
        setMsg({
          text: `Restored backup archive from ${archive.exportedAt.slice(0, 19)}. Safety snapshot saved in Automatic Snapshots.`,
        });
      }
      setTimeout(() => setMsg(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-[1100px] px-6 py-7 md:px-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
        <div>
          <p className="text-xs text-graphite font-mono-tabular">
            Storage: {storageBackend.toUpperCase()} · {canonState.revisions.length} revisions · {canonState.backups.length} auto-backups
          </p>
          <h1 className="font-display text-3xl font-semibold text-ink mt-1">
            Revision History & Backups
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              downloadTextFile(
                `wet-paint-studio-backup-${new Date().toISOString().slice(0, 10)}.json`,
                JSON.stringify(buildBackupArchive(canonState), null, 2)
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep"
          >
            <Download className="w-3.5 h-3.5" />
            Export Full Backup
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-surface border border-hairline rounded-md hover:bg-well cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Restore Archive
            <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
          </label>
          <button
            onClick={() => {
              onResetToBaseline();
              setMsg({ text: 'Reset workspace to pinned read-only baseline.' });
              setTimeout(() => setMsg(null), 3000);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-surface border border-hairline rounded-md hover:bg-well text-graphite hover:text-ink"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Pin
          </button>
        </div>
      </div>

      {!workspaceMatchesPin && (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          The saved workspace belongs to an older game revision. Export a full backup before resetting. Backups from older commits remain downloadable but cannot be restored into the current pin.
        </div>
      )}

      {msg && (
        <div
          className={`rounded-md border px-4 py-2.5 text-xs ${
            msg.isError
              ? 'border-red-300 bg-red-50 text-red-900'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Applied Revisions */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-ink">Applied Change Sets</h2>
        {canonState.revisions.length === 0 ? (
          <div className="rounded-lg border border-hairline bg-surface p-6 text-sm text-graphite">
            No change sets applied yet. Every approved import from the AI Game Pack Exchange is logged here with an automatic pre-apply backup.
          </div>
        ) : (
          <div className="rounded-lg border border-hairline bg-surface divide-y divide-hairline">
            {canonState.revisions.map((rev) => {
              const linkedBackup = canonState.backups.find((b) => b.id === rev.backupId);
              return (
                <div key={rev.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-ink">{rev.summary}</div>
                    <div className="text-xs font-mono-tabular text-graphite">
                      {rev.createdAt.slice(0, 19).replace('T', ' ')} · {rev.author} · +{rev.addedCount} / ~{rev.modifiedCount} / -{rev.deletedCount} · base {rev.baseCommitSha.slice(0, 8)}
                    </div>
                  </div>
                  {linkedBackup && (
                    <button
                      onClick={() => {
                        onRestoreBackup(linkedBackup);
                        setMsg({ text: `Restored pre-apply backup from ${linkedBackup.createdAt.slice(0, 19)}.` });
                        setTimeout(() => setMsg(null), 3500);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-canvas border border-hairline rounded-md hover:border-cobalt"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Undo to Before Apply
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Pre-Apply Backups */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-ink">Automatic Snapshots</h2>
        {canonState.backups.length === 0 ? (
          <div className="rounded-lg border border-hairline bg-surface p-6 text-sm text-graphite">
            Automatic snapshots appear here whenever you apply a change set or restore a backup.
          </div>
        ) : (
          <div className="rounded-lg border border-hairline bg-surface divide-y divide-hairline">
            {canonState.backups.map((bk) => (
              <div key={bk.id} className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="space-y-0.5">
                  <div className="font-medium text-ink">{bk.reason}</div>
                  <div className="font-mono-tabular text-graphite">
                    {bk.id} · {bk.createdAt.slice(0, 19).replace('T', ' ')} · commit {bk.commitSha.slice(0, 8)}
                  </div>
                </div>
                <button
                  disabled={!canRestoreBackup(bk, workspaceMatchesPin)}
                  onClick={() => {
                    onRestoreBackup(bk);
                    setMsg({ text: `Restored snapshot ${bk.id}.` });
                    setTimeout(() => setMsg(null), 3500);
                  }}
                  title={canRestoreBackup(bk, workspaceMatchesPin) ? 'Restore this snapshot' : 'This snapshot does not match the current commit and source manifest.'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium bg-canvas border border-hairline rounded-md hover:border-cobalt disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {canRestoreBackup(bk, workspaceMatchesPin) ? 'Restore' : 'Stale · Export only'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
