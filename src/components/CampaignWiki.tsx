import React, { useMemo, useState } from 'react';
import { Calendar, FileText, Network, Plus, Search, Trash2 } from 'lucide-react';
import type { TimelineEvent, WikiNote } from '../types/wetpaint';
import { makeId } from '../lib/storage';

interface CampaignWikiProps {
  notes: WikiNote[];
  activeNoteId: string;
  timeline: TimelineEvent[];
  onSelectNote: (id: string) => void;
  onUpdateNote: (next: WikiNote) => void;
  onAddNote: (note: WikiNote) => void;
  onDeleteNote: (id: string) => void;
  onUpdateTimeline: (next: TimelineEvent[]) => void;
}

const CATEGORIES: WikiNote['category'][] = [
  'Location',
  'Character',
  'Faction',
  'Rule',
  'Artifact',
  'Session',
];

const CAT_COLORS: Record<WikiNote['category'], string> = {
  Location: '#1D4ED8',
  Character: '#1F6E52',
  Faction: '#C28218',
  Rule: '#525a65',
  Artifact: '#C83E2B',
  Session: '#1E242B',
};

function extractLinks(content: string): string[] {
  const out: string[] = [];
  const rx = /\[\[([^\]]+)\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(content))) {
    const title = m[1].trim();
    if (title && !out.includes(title)) out.push(title);
  }
  return out;
}

export const CampaignWiki: React.FC<CampaignWikiProps> = ({
  notes,
  activeNoteId,
  timeline,
  onSelectNote,
  onUpdateNote,
  onAddNote,
  onDeleteNote,
  onUpdateTimeline,
}) => {
  const [view, setView] = useState<'notes' | 'graph' | 'timeline'>('notes');
  const [search, setSearch] = useState('');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [tlEra, setTlEra] = useState('Current Campaign');
  const [tlDate, setTlDate] = useState('Session 03');
  const [tlTitle, setTlTitle] = useState('');
  const [tlSummary, setTlSummary] = useState('');

  const active = notes.find((n) => n.id === activeNoteId) || notes[0];

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [notes, search]);

  const noteByTitle = useMemo(
    () => new Map(notes.map((n) => [n.title.toLowerCase(), n])),
    [notes]
  );

  const backlinks = useMemo(() => {
    if (!active) return [];
    const target = active.title.toLowerCase();
    return notes.filter(
      (n) =>
        n.id !== active.id &&
        extractLinks(n.content).some((l) => l.toLowerCase() === target)
    );
  }, [notes, active]);

  // Deterministic circular/clustered layout for SVG knowledge graph
  const graphData = useMemo(() => {
    const W = 760;
    const H = 480;
    const cx = W / 2;
    const cy = H / 2;
    const positions = new Map<string, { x: number; y: number }>();
    notes.forEach((n, i) => {
      const angle = (i / Math.max(1, notes.length)) * Math.PI * 2 - Math.PI / 2;
      const radius = i % 2 === 0 ? 175 : 122;
      positions.set(n.id, {
        x: cx + Math.cos(angle) * radius * 1.15,
        y: cy + Math.sin(angle) * radius * 0.92,
      });
    });

    const edges: { from: string; to: string }[] = [];
    const seen = new Set<string>();
    for (const n of notes) {
      for (const linkTitle of extractLinks(n.content)) {
        const target = noteByTitle.get(linkTitle.toLowerCase());
        if (!target || target.id === n.id) continue;
        const key = [n.id, target.id].sort().join('--');
        if (seen.has(key)) continue;
        seen.add(key);
        edges.push({ from: n.id, to: target.id });
      }
    }
    return { W, H, positions, edges };
  }, [notes, noteByTitle]);

  const openOrCreateLink = (title: string) => {
    const existing = noteByTitle.get(title.toLowerCase());
    if (existing) {
      onSelectNote(existing.id);
      setView('notes');
      return;
    }
    onAddNote({
      id: makeId('note'),
      title,
      category: 'Location',
      tags: ['draft'],
      content: `Linked from [[${active?.title || 'Campaign Wiki'}]].\n\nAdd lore, secrets, and NPCs here.`,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setView('notes');
  };

  const renderLinkedPreview = (text: string) => {
    const parts = text.split(/(\[\[[^\]]+\]\])/g);
    return parts.map((p, idx) => {
      if (p.startsWith('[[') && p.endsWith(']]')) {
        const target = p.slice(2, -2).trim();
        const exists = noteByTitle.has(target.toLowerCase());
        return (
          <button
            key={idx}
            onClick={() => openOrCreateLink(target)}
            className={`underline underline-offset-2 font-medium transition-colors ${
              exists
                ? 'text-cobalt hover:text-cobalt-deep decoration-cobalt/40'
                : 'text-amber-700 hover:text-amber-900 decoration-amber-400 border-b-0'
            }`}
          >
            {target}
          </button>
        );
      }
      return <span key={idx}>{p}</span>;
    });
  };

  const addTimelineEvent = () => {
    if (!tlTitle.trim()) return;
    onUpdateTimeline([
      ...timeline,
      {
        id: makeId('tl'),
        era: tlEra.trim() || 'Campaign',
        dateLabel: tlDate.trim() || 'Day 1',
        title: tlTitle.trim(),
        summary: tlSummary.trim() || 'Recorded campaign event.',
      },
    ]);
    setTlTitle('');
    setTlSummary('');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Top Toolbar */}
      <div className="border-b border-hairline bg-surface px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-xl font-semibold text-ink">Campaign Wiki</h1>
          <div className="flex items-center gap-0.5 p-0.5 bg-well rounded-md">
            {(
              [
                ['notes', 'Notes', FileText],
                ['graph', 'Graph View', Network],
                ['timeline', 'Timeline', Calendar],
              ] as const
            ).map(([k, lbl, Icon]) => (
              <button
                key={k}
                onClick={() => setView(k)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
                  view === k ? 'bg-white text-ink shadow-sm' : 'text-graphite hover:text-ink'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={() => {
            onAddNote({
              id: makeId('note'),
              title: `New Note ${notes.length + 1}`,
              category: 'Location',
              tags: ['campaign'],
              content: 'Connect this note to other entries using [[Double Brackets]].',
              updatedAt: new Date().toISOString().slice(0, 10),
            });
            setView('notes');
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep"
        >
          <Plus className="w-3.5 h-3.5" />
          New Note
        </button>
      </div>

      {view === 'notes' && (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Note List Sidebar */}
          <div className="lg:col-span-3 border-r border-hairline bg-surface flex flex-col min-h-0">
            <div className="p-3 border-b border-hairline relative">
              <Search className="w-3.5 h-3.5 text-graphite absolute left-6 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vault..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
              />
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-hairline">
              {filteredNotes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => onSelectNote(n.id)}
                  className={`w-full text-left px-4 py-3 transition-colors ${
                    n.id === active.id ? 'bg-cobalt-soft/70' : 'hover:bg-canvas'
                  }`}
                >
                  <div className="text-sm font-medium text-ink truncate">{n.title}</div>
                  <div className="text-[11px] text-graphite mt-0.5 flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full inline-block"
                      style={{ backgroundColor: CAT_COLORS[n.category] }}
                    />
                    {n.category} · {n.tags.join(', ')}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Note Editor & Backlinks */}
          <div className="lg:col-span-9 overflow-y-auto p-6 md:p-8 bg-canvas">
            <div className="mx-auto max-w-[780px] space-y-6">
              <div className="space-y-3 border-b border-hairline pb-4">
                <div className="flex items-start justify-between gap-4">
                  <input
                    value={active.title}
                    onChange={(e) => onUpdateNote({ ...active, title: e.target.value })}
                    className="flex-1 font-display text-3xl font-semibold text-ink bg-transparent focus:outline-none"
                  />
                  {notes.length > 1 && (
                    <button
                      onClick={() => onDeleteNote(active.id)}
                      title="Delete note"
                      className="p-2 text-graphite hover:text-red-700 border border-hairline rounded-md bg-white"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-graphite">
                  <select
                    value={active.category}
                    onChange={(e) =>
                      onUpdateNote({ ...active, category: e.target.value as WikiNote['category'] })
                    }
                    className="px-2.5 py-1 bg-white border border-hairline rounded text-ink"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    value={active.tags.join(', ')}
                    onChange={(e) =>
                      onUpdateNote({
                        ...active,
                        tags: e.target.value
                          .split(',')
                          .map((t) => t.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="tags separated by commas"
                    className="px-2.5 py-1 bg-white border border-hairline rounded text-ink flex-1 min-w-[160px]"
                  />
                  <span className="tabular-nums">Updated {active.updatedAt}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <span className="text-xs font-medium text-graphite">
                    Markdown (use [[Note Name]] to link)
                  </span>
                  <textarea
                    value={active.content}
                    onChange={(e) =>
                      onUpdateNote({
                        ...active,
                        content: e.target.value,
                        updatedAt: new Date().toISOString().slice(0, 10),
                      })
                    }
                    rows={12}
                    className="w-full p-4 text-sm font-mono-tabular leading-relaxed bg-white border border-hairline rounded-lg focus:outline-none focus:border-cobalt"
                  />
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-medium text-graphite">Linked Reading View</span>
                  <div className="min-h-[268px] p-4 text-sm leading-relaxed whitespace-pre-wrap bg-white border border-hairline rounded-lg text-ink">
                    {renderLinkedPreview(active.content)}
                  </div>
                </div>
              </div>

              {/* Backlinks */}
              <div className="pt-4 border-t border-hairline space-y-2.5">
                <h2 className="text-xs font-semibold text-graphite">
                  Backlinks ({backlinks.length})
                </h2>
                {backlinks.length === 0 ? (
                  <p className="text-xs text-graphite">
                    No other notes reference [[{active.title}]] yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    {backlinks.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => onSelectNote(b.id)}
                        className="text-cobalt hover:text-cobalt-deep underline underline-offset-2 font-medium"
                      >
                        {b.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {view === 'graph' && (
        <div className="flex-1 overflow-auto bg-canvas p-6 flex flex-col items-center justify-center gap-4">
          <div className="w-full max-w-[820px] rounded-lg border border-hairline bg-surface p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-graphite px-1">
              <span>Click any node to open its note · Hover to trace connections</span>
              <div className="flex flex-wrap items-center gap-3">
                {CATEGORIES.slice(0, 5).map((cat) => (
                  <span key={cat} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: CAT_COLORS[cat] }}
                    />
                    {cat}
                  </span>
                ))}
              </div>
            </div>
            <svg viewBox={`0 0 ${graphData.W} ${graphData.H}`} className="w-full h-auto block bg-canvas/50 rounded-md">
              {graphData.edges.map((e, idx) => {
                const a = graphData.positions.get(e.from);
                const b = graphData.positions.get(e.to);
                if (!a || !b) return null;
                const hi =
                  hoveredNodeId === null || hoveredNodeId === e.from || hoveredNodeId === e.to;
                return (
                  <line
                    key={idx}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={hi && hoveredNodeId ? '#1D4ED8' : '#9aa5b4'}
                    strokeWidth={hi && hoveredNodeId ? 2 : 1.2}
                    strokeOpacity={hi ? 0.75 : 0.18}
                  />
                );
              })}

              {notes.map((n) => {
                const p = graphData.positions.get(n.id);
                if (!p) return null;
                const isSelected = n.id === active.id;
                const deg = graphData.edges.filter((e) => e.from === n.id || e.to === n.id).length;
                const r = 10 + Math.min(10, deg * 2.5);
                return (
                  <g
                    key={n.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredNodeId(n.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onClick={() => {
                      onSelectNote(n.id);
                      setView('notes');
                    }}
                  >
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={r}
                      fill={CAT_COLORS[n.category]}
                      stroke={isSelected ? '#111418' : '#ffffff'}
                      strokeWidth={isSelected ? 3 : 2}
                    />
                    <text
                      x={p.x}
                      y={p.y + r + 15}
                      textAnchor="middle"
                      className="fill-[#111418] text-[11px] font-medium"
                    >
                      {n.title}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}

      {view === 'timeline' && (
        <div className="flex-1 overflow-y-auto bg-canvas p-6 md:p-8">
          <div className="mx-auto max-w-[820px] space-y-6">
            <div className="rounded-lg border border-hairline bg-surface p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-ink">Add Timeline Event</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  value={tlEra}
                  onChange={(e) => setTlEra(e.target.value)}
                  placeholder="Era"
                  className="px-3 py-2 text-xs bg-canvas border border-hairline rounded-md"
                />
                <input
                  value={tlDate}
                  onChange={(e) => setTlDate(e.target.value)}
                  placeholder="Date / Session"
                  className="px-3 py-2 text-xs font-mono-tabular bg-canvas border border-hairline rounded-md"
                />
                <input
                  value={tlTitle}
                  onChange={(e) => setTlTitle(e.target.value)}
                  placeholder="Event title"
                  className="sm:col-span-2 px-3 py-2 text-xs bg-canvas border border-hairline rounded-md"
                />
                <input
                  value={tlSummary}
                  onChange={(e) => setTlSummary(e.target.value)}
                  placeholder="Short summary..."
                  className="sm:col-span-3 px-3 py-2 text-xs bg-canvas border border-hairline rounded-md"
                />
                <button
                  onClick={addTimelineEvent}
                  className="px-4 py-2 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep"
                >
                  Add Event
                </button>
              </div>
            </div>

            <div className="divide-y divide-hairline rounded-lg border border-hairline bg-surface">
              {timeline.map((ev) => (
                <div key={ev.id} className="p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs text-graphite font-mono-tabular">
                      {ev.dateLabel} · {ev.era}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-ink">{ev.title}</h3>
                    <p className="text-sm text-graphite leading-relaxed">{ev.summary}</p>
                    {ev.linkedNoteTitle && (
                      <button
                        onClick={() => openOrCreateLink(ev.linkedNoteTitle!)}
                        className="text-xs text-cobalt hover:underline font-medium pt-1 inline-block"
                      >
                        Open note: {ev.linkedNoteTitle}
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => onUpdateTimeline(timeline.filter((x) => x.id !== ev.id))}
                    className="p-1.5 text-graphite hover:text-red-700"
                    title="Remove event"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
