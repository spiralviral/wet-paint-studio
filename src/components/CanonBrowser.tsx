import React, { useEffect, useMemo, useState } from 'react';
import { FileText, Search } from 'lucide-react';
import {
  PINNED_COMMIT_SHA,
  type CanonRecord,
  type StudioCanonState,
} from '../types/studioCanon';

type BrowserTab =
  | 'bible'
  | 'chapters'
  | 'characters'
  | 'locations'
  | 'rules'
  | 'traits_skills'
  | 'pockets_scars'
  | 'relics_canvases'
  | 'citytime_factions'
  | 'rumours_clues'
  | 'encounters_endings'
  | 'replay';

interface CanonBrowserProps {
  canonState: StudioCanonState;
}

const TABS: { id: BrowserTab; label: string }[] = [
  { id: 'bible', label: 'Story Bible' },
  { id: 'chapters', label: 'Chapters & Scenes' },
  { id: 'characters', label: 'Characters & Companions' },
  { id: 'locations', label: 'Locations' },
  { id: 'rules', label: 'Rules & Mechanics' },
  { id: 'traits_skills', label: 'Traits & Skills' },
  { id: 'pockets_scars', label: 'Ten Pockets & Scars' },
  { id: 'relics_canvases', label: 'Relics & Canvases' },
  { id: 'citytime_factions', label: 'City Time & Factions' },
  { id: 'rumours_clues', label: 'Rumours & Clues' },
  { id: 'encounters_endings', label: 'Encounters & Endings' },
  { id: 'replay', label: 'Replay Modes' },
];

export const CanonBrowser: React.FC<CanonBrowserProps> = ({ canonState }) => {
  const [tab, setTab] = useState<BrowserTab>('bible');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'established' | 'provisional'>('all');
  const [storyBibleMd, setStoryBibleMd] = useState<string>('');
  const [bibleLoading, setBibleLoading] = useState(false);

  const { canon } = canonState;
  const hashMap = useMemo(
    () => new Map(canonState.sourceFiles.map((f) => [f.path, f.sha256])),
    [canonState.sourceFiles]
  );

  useEffect(() => {
    if (tab !== 'bible' || storyBibleMd) return;
    setBibleLoading(true);
    fetch('/canon/Wet_Paint_story_bible_3e81b42c.md')
      .then((r) => (r.ok ? r.text() : 'Unable to load bundled Story Bible copy.'))
      .then((txt) => setStoryBibleMd(txt))
      .catch(() => setStoryBibleMd('Unable to load bundled Story Bible copy.'))
      .finally(() => setBibleLoading(false));
  }, [tab, storyBibleMd]);

  const filterList = (items: CanonRecord[]) => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const st = item._meta?.canonStatus || 'established';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      return JSON.stringify(item).toLowerCase().includes(q);
    });
  };

  const renderRecordCard = (rec: CanonRecord, titleField?: string) => {
    const meta = rec._meta;
    const status = meta?.canonStatus || 'established';
    const srcFile = meta?.sourceFile || 'unknown';
    const sha = hashMap.get(srcFile);
    const title = String(
      (titleField && rec[titleField]) ||
        rec.title ||
        rec.name ||
        rec.label ||
        rec.id
    );
    const entries = Object.entries(rec).filter(
      ([k]) =>
        k !== 'id' &&
        k !== '_meta' &&
        k !== titleField &&
        k !== 'title' &&
        k !== 'name' &&
        k !== 'label'
    );

    return (
      <article
        key={rec.id}
        className="rounded-lg border border-hairline bg-surface p-5 space-y-3"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
            <div className="text-[11px] font-mono-tabular text-graphite mt-0.5">
              id: {rec.id} · {status === 'established' ? 'Established canon' : 'Provisional'}
            </div>
          </div>
          <div className="text-right text-[11px] font-mono-tabular text-graphite max-w-full sm:max-w-[360px]">
            <div>{srcFile}</div>
            <div className="break-all">
              commit {(meta?.sourceCommit || PINNED_COMMIT_SHA).slice(0, 12)}
              {sha ? ` · sha256:${sha}` : ''}
            </div>
          </div>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 pt-2 border-t border-hairline text-xs">
          {entries.map(([k, v]) => (
            <div key={k} className="space-y-0.5">
              <dt className="text-[11px] text-graphite">{k}</dt>
              <dd className="text-ink leading-relaxed break-words">
                {typeof v === 'object' ? JSON.stringify(v) : String(v)}
              </dd>
            </div>
          ))}
        </dl>
      </article>
    );
  };

  const filteredBible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || !storyBibleMd) return storyBibleMd;
    return storyBibleMd
      .split('\n\n')
      .filter((para) => para.toLowerCase().includes(q))
      .join('\n\n');
  }, [storyBibleMd, search]);

  return (
    <div className="flex flex-col h-full">
      {/* Header & Search */}
      <div className="border-b border-hairline bg-surface px-5 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold text-ink">Canon Browser</h1>
            <p className="text-xs text-graphite">
              Read-only reference indexed from commit{' '}
              <span className="font-mono-tabular">{canonState.baseCommitSha.slice(0, 12)}</span> · Story Bible rule: never invent a new clue, lie, or ending.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-graphite absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search canon records..."
                className="pl-8 pr-3 py-1.5 text-xs bg-canvas border border-hairline rounded-md w-56 focus:outline-none focus:border-cobalt"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'established' | 'provisional')
              }
              aria-label="Filter by canon status"
              className="px-2.5 py-1.5 text-xs bg-canvas border border-hairline rounded-md"
            >
              <option value="all">All Status</option>
              <option value="established">Established</option>
              <option value="provisional">Provisional</option>
            </select>
          </div>
        </div>

        {/* 12 Category Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-cobalt text-white border-cobalt'
                  : 'bg-canvas border-hairline text-graphite hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-canvas">
        <div className="mx-auto max-w-[1040px] space-y-6">
          {tab === 'bible' && (
            <div className="rounded-lg border border-hairline bg-surface p-6 md:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
                <div className="flex items-center gap-2 text-sm font-medium text-ink">
                  <FileText className="w-4 h-4 text-cobalt" />
                  Wet_Paint_story_bible_3e81b42c.md
                </div>
                <span className="text-[11px] font-mono-tabular text-graphite break-all">
                  27,070 bytes · sha256:{hashMap.get('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') || 'unknown'} · Read-only companion
                </span>
              </div>
              {bibleLoading ? (
                <p className="text-sm text-graphite">Loading Story Bible...</p>
              ) : (
                <pre className="whitespace-pre-wrap font-sans text-[13.5px] leading-relaxed text-ink max-w-[78ch]">
                  {filteredBible || 'No Story Bible paragraphs match your search.'}
                </pre>
              )}
            </div>
          )}

          {tab === 'chapters' && (
            <div className="space-y-4">
              <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 leading-relaxed">
                <strong>Scope Note (Phase 1.1 Boundary):</strong> The 5 records below are <strong>chapter summaries</strong> from the Story Bible only. They do not represent the complete playable story-node graph, which lives across <code className="font-mono-tabular">src/data/story.ts</code>, <code className="font-mono-tabular">src/data/chapter1Extended.ts</code>, and <code className="font-mono-tabular">src/data/chapters2to5.ts</code>. Do not use chapter summary edits to modify playable scene lines or choices. Full <code className="font-mono-tabular">StoryNode</code> authoring is proposed for Phase 2.
              </div>
              <h2 className="font-display text-xl font-semibold text-ink">
                Five Chapters & Five Lies ({canon.chapters.length})
              </h2>
              {filterList(canon.chapters).map((r) => renderRecordCard(r, 'title'))}
            </div>
          )}

          {tab === 'characters' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Companions ({canon.companions.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filterList(canon.companions).map((r) => renderRecordCard(r, 'name'))}
                </div>
              </section>
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Cast & Protagonist ({canon.characters.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filterList(canon.characters).map((r) => renderRecordCard(r, 'name'))}
                </div>
              </section>
            </div>
          )}

          {tab === 'locations' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-ink">
                Five City Locations ({canon.cityLocations.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filterList(canon.cityLocations).map((r) => renderRecordCard(r, 'name'))}
              </div>
            </div>
          )}

          {tab === 'rules' && (
            <div className="rounded-lg border border-hairline bg-surface p-6 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Rules & Core Mechanics (Game v{canonState.gameVersion})
                </h2>
                <span className="text-[11px] font-mono-tabular text-graphite">
                  src/data/rules.ts · sha {hashMap.get('src/data/rules.ts')}
                </span>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {Object.entries(canon.rules).map(([k, v]) => (
                  <div key={k} className="space-y-1 p-3 rounded border border-hairline bg-canvas">
                    <dt className="font-mono-tabular text-[11px] text-graphite">{k}</dt>
                    <dd className="text-ink leading-relaxed break-words">
                      {Array.isArray(v) ? (
                        <ul className="list-disc pl-4 space-y-1">
                          {v.map((it, idx) => (
                            <li key={idx}>{String(it)}</li>
                          ))}
                        </ul>
                      ) : typeof v === 'object' && v !== null ? (
                        <span className="font-mono-tabular">{JSON.stringify(v)}</span>
                      ) : (
                        String(v)
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {tab === 'traits_skills' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Six Traits (−10 to +10)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filterList(canon.traits).map((r) => renderRecordCard(r, 'label'))}
                </div>
              </section>
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Four Skills (Milo starts Eye +4, Mouth +3, Hands +1, Legs +0)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filterList(canon.skills).map((r) => renderRecordCard(r, 'label'))}
                </div>
              </section>
            </div>
          )}

          {tab === 'pockets_scars' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Ten Pockets: Lies, Burdens & Opening Items ({canon.itemsAndLies.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filterList(canon.itemsAndLies).map((r) => renderRecordCard(r, 'name'))}
                </div>
              </section>
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  d6 Scar Table ({canon.scars.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filterList(canon.scars).map((r) => renderRecordCard(r, 'name'))}
                </div>
              </section>
            </div>
          )}

          {tab === 'relics_canvases' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Four Relics ({canon.relics.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filterList(canon.relics).map((r) => renderRecordCard(r, 'name'))}
                </div>
              </section>
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Three Canvases (2 Pocket Slots Each)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filterList(canon.canvases).map((r) => renderRecordCard(r, 'name'))}
                </div>
              </section>
            </div>
          )}

          {tab === 'citytime_factions' && (
            <div className="space-y-6">
              <div className="rounded-lg border border-hairline bg-surface p-5 space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">City Time & Factions</h2>
                <p className="text-sm text-graphite">
                  Each chapter is one day split into Morning, Afternoon, and Night. Visiting a place spends one slot; uncertain events resolve with d6 (1–3 against Milo, 4–6 for Milo).
                </p>
                <div className="pt-2 border-t border-hairline">
                  <h3 className="text-xs font-semibold text-ink mb-2">Kajal Bunder Factions</h3>
                  <ul className="list-disc pl-5 text-sm text-graphite space-y-1">
                    {((canon.rules.factions as string[]) || []).map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filterList(canon.cityLocations).map((r) => renderRecordCard(r, 'name'))}
              </div>
            </div>
          )}

          {tab === 'rumours_clues' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Four Rumours ({canon.rumours.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filterList(canon.rumours).map((r) => renderRecordCard(r, 'title'))}
                </div>
              </section>
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Thirtieth Name Clues ({canon.thirtiethClues.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filterList(canon.thirtiethClues).map((r) => renderRecordCard(r, 'title'))}
                </div>
              </section>
            </div>
          )}

          {tab === 'encounters_endings' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Three Encounter Modes ({canon.encounters.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filterList(canon.encounters).map((r) => renderRecordCard(r, 'title'))}
                </div>
              </section>
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Five Endings in Checking Order ({canon.endings.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filterList(canon.endings).map((r) => renderRecordCard(r, 'title'))}
                </div>
              </section>
            </div>
          )}

          {tab === 'replay' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-ink">
                Five Replay Modes Including Standard ({canon.replayModes.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filterList(canon.replayModes).map((r) => renderRecordCard(r, 'label'))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
