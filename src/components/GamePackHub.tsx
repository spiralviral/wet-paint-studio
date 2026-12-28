import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileJson,
  FileText,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  ChangeSetAnalysis,
  ProposedOperation,
  StudioCanonState,
} from '../types/studioCanon';
import {
  buildChatGptPrompt,
  buildGamePack,
  buildReviewedChangeReport,
  validateAndDiffChangeSet,
} from '../lib/gamePackEngine';
import { downloadTextFile } from '../lib/storage';

interface GamePackHubProps {
  canonState: StudioCanonState;
  onApplyOperations: (
    ops: ProposedOperation[],
    meta: { author: string; summary: string; baseCommitSha: string; reportMd: string }
  ) => void;
}

const SAMPLE_CHANGE_SET = (
  commitSha: string,
  gameVersion: number,
  cityTimeSha256: string
) =>
  JSON.stringify(
    {
      schemaVersion: '1.0.0',
      kind: 'wet_paint_change_set',
      baseRepo: 'spiralviral/WET-PAINT',
      baseCommitSha: commitSha,
      baseGameVersion: gameVersion,
      baseFileHashes: {
        'src/data/cityTime.ts': cityTimeSha256,
      },
      author: 'ChatGPT',
      summary: 'Sample proposal refining the Room 19 · Orison Quay location copy (safe test)',
      operations: [
        {
          opId: 'op_sample_01',
          action: 'modify',
          collection: 'cityLocations',
          recordId: 'tank_bunder',
          targetSourceFile: 'src/data/cityTime.ts',
          reason: 'Clarify the painted door clue on the landing card.',
          after: {
            shortRole: 'Room 19 landing · Wet lettering on the door',
          },
        },
      ],
    },
    null,
    2
  );

export const GamePackHub: React.FC<GamePackHubProps> = ({
  canonState,
  onApplyOperations,
}) => {
  const [tab, setTab] = useState<'export' | 'import' | 'report'>('export');
  const [rawImport, setRawImport] = useState('');
  const [acceptedMap, setAcceptedMap] = useState<Record<string, boolean>>({});
  const [ackStale, setAckStale] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [lastReport, setLastReport] = useState<string>('');
  const [applyBanner, setApplyBanner] = useState<string | null>(null);

  const gamePack = useMemo(
    () =>
      buildGamePack(
        canonState.canon,
        canonState.studioDrafts,
        canonState.sourceFiles,
        canonState.baseCommitSha,
        canonState.gameVersion
      ),
    [canonState]
  );

  const promptText = useMemo(() => buildChatGptPrompt(gamePack.manifest), [gamePack.manifest]);

  const analysis: ChangeSetAnalysis | null = useMemo(() => {
    if (!rawImport.trim()) return null;
    return validateAndDiffChangeSet(
      rawImport,
      canonState.canon,
      canonState.sourceFiles,
      canonState.baseCommitSha,
      canonState.gameVersion
    );
  }, [rawImport, canonState.canon, canonState.sourceFiles, canonState.baseCommitSha, canonState.gameVersion]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const txt = String(reader.result || '');
      setRawImport(txt);
      setAckStale(false);
      setAcceptedMap({});
      setApplyBanner(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const downloadAssetFile = async (publicPath: string, filename: string, mime: string) => {
    const res = await fetch(publicPath);
    if (!res.ok) throw new Error(`Could not export ${filename}: HTTP ${res.status}`);
    const txt = await res.text();
    downloadTextFile(filename, txt, mime);
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
    } catch {
      // ignore clipboard errors
    }
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  };

  const isOpAccepted = (opId: string) => {
    if (opId in acceptedMap) return acceptedMap[opId];
    return false;
  };

  const selectedOps = useMemo(() => {
    if (!analysis || !analysis.parseOk) return [];
    return analysis.operations
      .filter((r) => r.valid && isOpAccepted(r.op.opId))
      .map((r) => r.op);
  }, [analysis, acceptedMap]);

  const handleApply = () => {
    if (!analysis?.changeSet || selectedOps.length === 0) return;
    if (analysis.isStaleRevision && !ackStale) return;
    const reportMd = buildReviewedChangeReport(analysis.changeSet, selectedOps);
    onApplyOperations(selectedOps, {
      author: analysis.changeSet.author || 'ChatGPT',
      summary: analysis.changeSet.summary || 'Applied reviewed change set',
      baseCommitSha: analysis.changeSet.baseCommitSha,
      reportMd,
    });
    setLastReport(reportMd);
    setApplyBanner(
      `Applied ${selectedOps.length} operation(s). Automatic pre-apply backup saved in Revision History.`
    );
    setTab('report');
  };

  return (
    <div className="mx-auto max-w-[1160px] px-6 py-7 md:px-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
        <div>
          <p className="text-xs text-graphite font-mono-tabular">
            Schema {gamePack.schemaVersion} · Game v{gamePack.gameVersion} · Base {canonState.baseCommitSha.slice(0, 12)}
          </p>
          <h1 className="font-display text-3xl font-semibold text-ink mt-1">
            Game Pack Exchange
          </h1>
        </div>
        <div className="flex items-center gap-1 p-1 bg-well rounded-md">
          {(
            [
              ['export', '1. Export for ChatGPT'],
              ['import', '2. Import & Diff'],
              ['report', '3. Reviewed Output'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
                tab === id ? 'bg-white text-ink shadow-sm' : 'text-graphite hover:text-ink'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {applyBanner && (
        <div className="rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{applyBanner}</span>
        </div>
      )}

      {tab === 'export' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-lg border border-hairline bg-surface p-5 space-y-4">
            <h2 className="font-display text-xl font-semibold text-ink">Export Bundle Files</h2>
            <p className="text-xs text-graphite leading-relaxed">
              Attach the structured Game Pack and all read-only canon references to ChatGPT. Only the Game Pack / ChangeSet schema is importable; Story Bible, WORLD_CANON, and playable source bundle are references, never mutation patches.
            </p>
            <div className="space-y-2">
              <button
                onClick={() =>
                  downloadTextFile(
                    'wet-paint-game-pack.json',
                    JSON.stringify(gamePack, null, 2),
                    'application/json'
                  )
                }
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep"
              >
                <span className="inline-flex items-center gap-2">
                  <FileJson className="w-4 h-4" />
                  wet-paint-game-pack.json
                </span>
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() =>
                  downloadAssetFile(
                    '/canon/Wet_Paint_story_bible_3e81b42c.md',
                    'Wet_Paint_story_bible_3e81b42c.md',
                    'text/markdown'
                  )
                }
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium bg-canvas border border-hairline rounded-md hover:bg-well text-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Wet_Paint_story_bible_3e81b42c.md
                </span>
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() =>
                  downloadAssetFile('/canon/WORLD_CANON.md', 'WORLD_CANON.md', 'text/markdown')
                }
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium bg-canvas border border-hairline rounded-md hover:bg-well text-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  WORLD_CANON.md (read-only rules)
                </span>
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() =>
                  downloadAssetFile('/canon/PHASE0_ASSET_MANIFEST.md', 'PHASE0_ASSET_MANIFEST.md', 'text/markdown')
                }
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium bg-canvas border border-hairline rounded-md hover:bg-well text-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  PHASE0_ASSET_MANIFEST.md
                </span>
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() =>
                  downloadAssetFile('/canon/PHASE0_INTEGRATION_CONTRACT.md', 'PHASE0_INTEGRATION_CONTRACT.md', 'text/markdown')
                }
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium bg-canvas border border-hairline rounded-md hover:bg-well text-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  PHASE0_INTEGRATION_CONTRACT.md
                </span>
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() =>
                  downloadAssetFile('/canon/playable-story-source.json', 'wet-paint-playable-story-source.json', 'application/json')
                }
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium bg-canvas border border-hairline rounded-md hover:bg-well text-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <FileJson className="w-4 h-4" />
                  playable-story-source.json (read-only)
                </span>
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() =>
                  downloadTextFile(
                    'manifest.json',
                    JSON.stringify(gamePack.manifest, null, 2),
                    'application/json'
                  )
                }
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium bg-canvas border border-hairline rounded-md hover:bg-well text-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <FileJson className="w-4 h-4" />
                  manifest.json (SHA-256 hashes)
                </span>
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() =>
                  downloadAssetFile('/canon/contracts.d.ts', 'contracts.d.ts', 'text/plain')
                }
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium bg-canvas border border-hairline rounded-md hover:bg-well text-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  contracts.d.ts (Repo types)
                </span>
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() =>
                  downloadTextFile('chatgpt-authoring-prompt.md', promptText, 'text/markdown')
                }
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium bg-canvas border border-hairline rounded-md hover:bg-well text-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  chatgpt-authoring-prompt.md
                </span>
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-lg border border-hairline bg-surface p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-ink">
                Generated ChatGPT Authoring Prompt
              </h2>
              <button
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-canvas border border-hairline rounded-md hover:bg-well"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedPrompt ? 'Copied' : 'Copy Prompt'}
              </button>
            </div>
            <pre className="p-4 rounded-md bg-canvas border border-hairline font-mono-tabular text-[11.5px] leading-relaxed overflow-auto max-h-[460px] whitespace-pre-wrap text-ink">
              {promptText}
            </pre>
          </div>
        </div>
      )}

      {tab === 'import' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-hairline bg-surface p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  Import ProposedChangeSet JSON
                </h2>
                <p className="text-xs text-graphite">
                  Paste the JSON returned by ChatGPT or upload a <code className="font-mono-tabular">.json</code> file. Raw Markdown and executable code are strictly rejected.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const cityHash =
                      canonState.sourceFiles.find((f) => f.path === 'src/data/cityTime.ts')?.sha256 ||
                      '';
                    setRawImport(
                      SAMPLE_CHANGE_SET(canonState.baseCommitSha, canonState.gameVersion, cityHash)
                    );
                    setAcceptedMap({});
                    setAckStale(false);
                  }}
                  className="px-3 py-1.5 text-xs font-medium bg-canvas border border-hairline rounded-md hover:bg-well"
                >
                  Load Safe Sample
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload JSON
                  <input type="file" accept=".json,.md,.txt" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>
            <textarea
              value={rawImport}
              onChange={(e) => {
                setRawImport(e.target.value);
                setAcceptedMap({});
                setAckStale(false);
              }}
              rows={8}
              spellCheck={false}
              placeholder='Paste { "kind": "wet_paint_change_set", ... } JSON here'
              className="w-full p-3 text-xs font-mono-tabular bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
            />
          </div>

          {analysis && (
            <div className="space-y-4">
              {/* Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="p-3 rounded-md border border-hairline bg-surface">
                  <div className="text-graphite">Added</div>
                  <div className="font-mono-tabular text-xl font-semibold text-emerald-700">{analysis.counts.added}</div>
                </div>
                <div className="p-3 rounded-md border border-hairline bg-surface">
                  <div className="text-graphite">Modified</div>
                  <div className="font-mono-tabular text-xl font-semibold text-amber-700">{analysis.counts.modified}</div>
                </div>
                <div className="p-3 rounded-md border border-hairline bg-surface">
                  <div className="text-graphite">Deleted</div>
                  <div className="font-mono-tabular text-xl font-semibold text-red-700">{analysis.counts.deleted}</div>
                </div>
                <div className="p-3 rounded-md border border-hairline bg-surface">
                  <div className="text-graphite">Errors</div>
                  <div className="font-mono-tabular text-xl font-semibold text-red-700">{analysis.counts.errors}</div>
                </div>
                <div className="p-3 rounded-md border border-hairline bg-surface">
                  <div className="text-graphite">Warnings</div>
                  <div className="font-mono-tabular text-xl font-semibold text-amber-700">{analysis.counts.warnings}</div>
                </div>
              </div>

              {/* Stale Revision Warning */}
              {analysis.isStaleRevision && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-2 text-xs text-amber-900">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Stale Source Revision Detected
                  </div>
                  <ul className="list-disc pl-5 space-y-1">
                    {analysis.staleReasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                  <label className="inline-flex items-center gap-2 pt-1 font-medium">
                    <input
                      type="checkbox"
                      checked={ackStale}
                      onChange={(e) => setAckStale(e.target.checked)}
                      className="accent-cobalt"
                    />
                    I reviewed the stale revision warning and still want to apply selected operations.
                  </label>
                </div>
              )}

              {/* Global Issues */}
              {analysis.globalIssues
                .filter((i) => i.code !== 'STALE_REVISION')
                .map((issue, idx) => (
                  <div
                    key={idx}
                    className={`rounded-md border px-4 py-3 text-xs flex items-start gap-2 ${
                      issue.severity === 'error'
                        ? 'border-red-300 bg-red-50 text-red-900'
                        : 'border-amber-300 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {issue.severity === 'error' ? (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <strong className="font-mono-tabular mr-2">[{issue.code}]</strong>
                      {issue.message}
                    </div>
                  </div>
                ))}

              {/* Operation Diff Cards */}
              {analysis.operations.map((rev) => {
                const checked = isOpAccepted(rev.op.opId);
                return (
                  <div
                    key={rev.op.opId}
                    className="rounded-lg border border-hairline bg-surface p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={!rev.valid}
                          checked={rev.valid && checked}
                          onChange={(e) =>
                            setAcceptedMap((prev) => ({ ...prev, [rev.op.opId]: e.target.checked }))
                          }
                          className="mt-1 accent-cobalt"
                        />
                        <div>
                          <div className="text-sm font-semibold text-ink">
                            <span className="font-mono-tabular uppercase text-xs mr-2 text-cobalt">
                              {rev.op.action}
                            </span>
                            {rev.op.collection} / <span className="font-mono-tabular">{rev.op.recordId}</span>
                          </div>
                          <div className="text-xs text-graphite mt-0.5">
                            Target: <code className="font-mono-tabular">{rev.op.targetSourceFile}</code>
                            {rev.op.reason ? ` · ${rev.op.reason}` : ''}
                          </div>
                        </div>
                      </label>
                      <span className="text-[11px] font-mono-tabular text-graphite">{rev.op.opId}</span>
                    </div>

                    {rev.issues.map((iss, ii) => (
                      <div
                        key={ii}
                        className={`text-xs px-3 py-2 rounded border ${
                          iss.severity === 'error'
                            ? 'border-red-200 bg-red-50 text-red-900'
                            : 'border-amber-200 bg-amber-50 text-amber-900'
                        }`}
                      >
                        <strong className="font-mono-tabular mr-1.5">[{iss.code}]</strong>
                        {iss.message}
                      </div>
                    ))}

                    {rev.diffs.length > 0 && (
                      <div className="overflow-x-auto border border-hairline rounded-md">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-canvas border-b border-hairline text-graphite">
                              <th className="py-2 px-3 font-medium w-36">Field</th>
                              <th className="py-2 px-3 font-medium">Before</th>
                              <th className="py-2 px-3 font-medium">After</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-hairline">
                            {rev.diffs.map((d) => (
                              <tr key={d.field}>
                                <td className="py-2 px-3 font-mono-tabular text-ink font-medium">{d.field}</td>
                                <td className="py-2 px-3 font-mono-tabular text-red-800 bg-red-50/50 break-words">
                                  {d.before === undefined ? '—' : JSON.stringify(d.before)}
                                </td>
                                <td className="py-2 px-3 font-mono-tabular text-emerald-800 bg-emerald-50/50 break-words">
                                  {d.after === undefined ? '—' : JSON.stringify(d.after)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Apply Bar */}
              {analysis.canApply && (
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-hairline">
                  <span className="text-xs text-graphite">
                    {selectedOps.length} operation(s) selected · Automatic backup created before apply
                  </span>
                  <button
                    disabled={
                      selectedOps.length === 0 || (analysis.isStaleRevision && !ackStale)
                    }
                    onClick={handleApply}
                    className="px-4 py-2 text-sm font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep disabled:opacity-40"
                  >
                    Apply {selectedOps.length} Approved Change(s)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'report' && (
        <div className="rounded-lg border border-hairline bg-surface p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">
                Reviewed Export & Patch Report
              </h2>
              <p className="text-xs text-graphite">
                Download the updated Game Pack JSON and human-readable change report for manual review before editing the game repository.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  downloadTextFile(
                    'wet-paint-game-pack-updated.json',
                    JSON.stringify(gamePack, null, 2)
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep"
              >
                <Download className="w-3.5 h-3.5" />
                Updated Game Pack
              </button>
              {lastReport && (
                <button
                  onClick={() =>
                    downloadTextFile('wet-paint-change-report.md', lastReport, 'text/markdown')
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-canvas border border-hairline rounded-md hover:bg-well"
                >
                  <Download className="w-3.5 h-3.5" />
                  Change Report MD
                </button>
              )}
            </div>
          </div>

          <pre className="p-4 rounded-md bg-canvas border border-hairline font-mono-tabular text-xs leading-relaxed whitespace-pre-wrap max-h-[420px] overflow-auto">
            {lastReport ||
              'Apply a reviewed ProposedChangeSet on Tab 2 to generate a destination-mapped change report here.'}
          </pre>
        </div>
      )}
    </div>
  );
};
