import React from 'react';
import {
  ArrowRight,
  BookOpen,
  History,
  Package,
  ShieldCheck,
} from 'lucide-react';
import {
  GAME_PACK_SCHEMA_VERSION,
  PINNED_COMMIT_DATE,
  PINNED_COMMIT_MESSAGE,
  PINNED_COMMIT_SHA,
  PINNED_GAME_VERSION,
  PINNED_REPO_NAME,
  type StudioCanonState,
} from '../types/studioCanon';

export type PrimaryViewId =
  | 'overview'
  | 'canon'
  | 'gamepack'
  | 'revisions';

interface CanonOverviewProps {
  canonState: StudioCanonState;
  storageBackend: 'indexeddb' | 'localstorage';
  onNavigate: (view: PrimaryViewId) => void;
  onOpenLegacyTool: (id: string) => void;
}

export const CanonOverview: React.FC<CanonOverviewProps> = ({
  canonState,
  storageBackend,
  onNavigate,
  onOpenLegacyTool,
}) => {
  const { canon } = canonState;
  const isPinned = canonState.baseCommitSha === PINNED_COMMIT_SHA;

  const verifiedStats = [
    { label: 'Traits', value: `${canon.traits.length}`, note: '−10 to +10' },
    { label: 'Skills', value: `${canon.skills.length}`, note: 'd20 vs 8 / 12 / 16' },
    { label: 'Starting Composure', value: `${canon.rules.startingComposure}`, note: '0 triggers Scar' },
    { label: 'Pocket Slots', value: `${canon.rules.maxPockets}`, note: '5 lies + Hangover' },
    { label: 'Scars', value: `${canon.scars.length}`, note: 'd6 table' },
    { label: 'Trust Range', value: '0–10', note: `Starts at ${canon.rules.startingTrust}` },
    { label: 'Witnesses', value: `${canon.rules.startingWitnesses}`, note: '+ Line 30' },
    { label: 'Chapters', value: `${canon.chapters.length}`, note: 'Room 19 → Roll Call' },
    { label: 'City Locations', value: `${canon.cityLocations.length}`, note: '3 slots/day' },
    { label: 'Relics', value: `${canon.relics.length}`, note: 'Rechargeable' },
    { label: 'Canvases', value: `${canon.canvases.length}`, note: '2 slots each' },
    { label: 'Encounter Modes', value: `${canon.encounters.length}`, note: 'menu / grid / cards' },
    { label: 'Endings', value: `${canon.endings.length}`, note: 'Ordered checks' },
    { label: 'Replay Modes', value: `${canon.replayModes.length}`, note: 'Incl. Standard' },
  ];

  const writingRules = (canon.rules.writingRules as string[]) || [];

  return (
    <div className="mx-auto max-w-[1180px] px-6 py-8 md:px-10 space-y-10">
      {/* Header Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-hairline pb-8">
        <div className="lg:col-span-8 space-y-4">
          <p className="text-xs text-graphite font-mono-tabular">
            {PINNED_REPO_NAME} · Read-only baseline · Game v{PINNED_GAME_VERSION} · Schema {GAME_PACK_SCHEMA_VERSION}
          </p>
          <h1 className="font-display text-4xl md:text-[2.6rem] font-semibold tracking-tight leading-[1.08] text-ink">
            Wet Paint Studio
          </h1>
          <p className="text-[15px] leading-relaxed text-graphite max-w-[64ch]">
            A local-first authoring, inspection, validation, and packaging workbench for the Kajal Bunder RPG. Export a verified Game Pack for ChatGPT, import its structured <code className="font-mono-tabular text-xs">ProposedChangeSet</code> JSON, review field-level diffs, and approve changes safely with automatic backups.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => onNavigate('gamepack')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep transition-colors whitespace-nowrap"
            >
              <Package className="w-4 h-4" />
              Open Game Pack Exchange
            </button>
            <button
              onClick={() => onNavigate('canon')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-surface border border-hairline text-ink rounded-md hover:bg-well transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              Browse Canon
            </button>
            <button
              onClick={() => onNavigate('revisions')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-surface border border-hairline text-ink rounded-md hover:bg-well transition-colors whitespace-nowrap"
            >
              <History className="w-4 h-4" />
              Revisions ({canonState.revisions.length})
            </button>
          </div>
        </div>

        {/* Pinned Commit Reference Box */}
        <div className="lg:col-span-4 rounded-lg border border-hairline bg-surface p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-ink">
            <ShieldCheck className={`w-4 h-4 ${isPinned ? 'text-emerald-700' : 'text-amber-700'}`} />
            {isPinned ? 'Pinned Baseline Verified' : 'Baseline Differs from Pin'}
          </div>
          <dl className="space-y-2 text-graphite">
            <div>
              <dt className="text-[11px]">Commit SHA</dt>
              <dd className="font-mono-tabular text-ink break-all">{canonState.baseCommitSha}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt>Commit Date</dt>
              <dd className="font-mono-tabular text-ink">{PINNED_COMMIT_DATE.slice(0, 10)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt>Source Files Hashed</dt>
              <dd className="font-mono-tabular text-ink">{canonState.sourceFiles.length} files</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt>Local Store</dt>
              <dd className="font-mono-tabular text-ink uppercase">{storageBackend}</dd>
            </div>
            <div className="pt-2 border-t border-hairline text-[11px] leading-relaxed">
              {PINNED_COMMIT_MESSAGE}
            </div>
          </dl>
        </div>
      </section>

      {/* Manual ChatGPT Round-Trip Workflow */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-ink">
            Manual ChatGPT Exchange Workflow
          </h2>
          <span className="text-xs text-graphite">
            No live browser access · Explicit file review
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-3 text-xs">
          {[
            ['01', 'Export Game Pack', 'JSON, Story Bible MD, manifest & prompt'],
            ['02', 'Attach to ChatGPT', 'Upload pack as source of truth'],
            ['03', 'Inspect & Author', 'ChatGPT plans canon-safe edits'],
            ['04', 'Receive Change Set', 'Structured ProposedChangeSet JSON'],
            ['05', 'Import & Validate', 'Schema, SHA & guardrail checks'],
            ['06', 'Diff & Approve', 'Accept or reject each operation'],
            ['07', 'Export Patch Report', 'Auto-backup saved; manual repo apply'],
          ].map(([num, title, desc]) => (
            <div key={num} className="rounded-md border border-hairline bg-surface p-3.5 space-y-1">
              <div className="font-mono-tabular text-[11px] text-cobalt font-semibold">{num}</div>
              <div className="font-semibold text-ink leading-snug">{title}</div>
              <div className="text-[11px] text-graphite leading-relaxed">{desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Source Data Counts */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4 border-b border-hairline pb-2.5">
          <h2 className="font-display text-2xl font-semibold text-ink">
            Verified Repository Counts
          </h2>
          <span className="text-xs text-graphite font-mono-tabular">
            Read-only snapshot · Game v{PINNED_GAME_VERSION}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-3">
          {verifiedStats.map((s) => (
            <div key={s.label} className="rounded-md border border-hairline bg-surface p-3.5 space-y-1">
              <div className="text-[11px] text-graphite">{s.label}</div>
              <div className="font-mono-tabular text-2xl font-semibold text-ink">{s.value}</div>
              <div className="text-[11px] text-graphite">{s.note}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Story Bible Writing Rules + Deferred Roadmap Notice */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-lg border border-hairline bg-surface p-6 space-y-3">
          <h2 className="font-display text-xl font-semibold text-ink">
            Story Bible Writing Guardrails
          </h2>
          <ul className="space-y-2 text-sm text-graphite leading-relaxed list-disc pl-5">
            {writingRules.map((r, i) => (
              <li key={i} className={r.toLowerCase().includes('never invent') ? 'text-ink font-medium' : ''}>
                {r}
              </li>
            ))}
          </ul>
          <p className="text-xs text-graphite pt-2 border-t border-hairline">
            Refrain: <em className="text-ink">“{String(canon.rules.refrain)}”</em>
          </p>
        </div>

        <div className="lg:col-span-6 rounded-lg border border-hairline bg-surface p-6 space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-ink">
              Deferred Creative Prototypes
            </h2>
            <span className="text-[11px] text-graphite">Studio-only · Frozen</span>
          </div>
          <p className="text-xs text-graphite leading-relaxed">
            Earlier v1 prototype tools remain available for reference only and are deliberately frozen until Phases 1–3 complete. They are isolated from WET-PAINT runtime canon.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              ['maps', 'Map Studio (Phase 3)'],
              ['encounters', 'Encounter Builder (Phase 3)'],
              ['dice', 'Dice Lab (Roadmap)'],
              ['rulebook', 'Rulebook Press (Roadmap)'],
              ['wiki', 'Wiki Graph (Roadmap)'],
              ['miniature', '3D Miniature (Roadmap)'],
              ['pixel', 'Pixel Card (Roadmap)'],
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => onOpenLegacyTool(id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-canvas border border-hairline rounded hover:border-ink/40 text-graphite hover:text-ink"
              >
                {label}
                <ArrowRight className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
