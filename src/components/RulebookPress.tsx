import React from 'react';
import { Columns, Download, Plus, Printer, Trash2 } from 'lucide-react';
import type { RulebookDoc } from '../types/wetpaint';
import { downloadTextFile, makeId } from '../lib/storage';

interface RulebookPressProps {
  docs: RulebookDoc[];
  activeDocId: string;
  onSelectDoc: (id: string) => void;
  onUpdateDoc: (next: RulebookDoc) => void;
  onAddDoc: (doc: RulebookDoc) => void;
  onDeleteDoc: (id: string) => void;
}

const SNIPPETS: { label: string; text: string }[] = [
  {
    label: '+ Stat Block',
    text: `\n\n:::statblock\n### New Adversary\n*Skirmisher · Threat 2 · Faction*\n**HP** 12  |  **Armor** 1  |  **Move** Near\n**Primary Strike.** 1d6+1 damage.\n**Trait.** Leaves wet pigment tracks across stone.\n:::\n`,
  },
  {
    label: '+ Technique',
    text: `\n\n:::technique\n### Wash Step\n*Ultramarine · Cost: 1 Wet Ink · Range: Near*\nSlip through any damp wall or spilled puddle and emerge on the far side.\n:::\n`,
  },
  {
    label: '+ Artifact',
    text: `\n\n:::item\n### Sable Fineliner\n*Artifact · Rare*\nDraw a straight line up to 10 ft long. For one scene, it holds weight like a wrought-iron rail.\n:::\n`,
  },
  {
    label: '+ Callout',
    text: `\n\n:::note\n### Referee Note\nAdjust difficulty up by one step if the chamber has already dried.\n:::\n`,
  },
];

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[\[[^\]]+\]\]|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold">
          {p.slice(2, -2)}
        </strong>
      );
    }
    if (p.startsWith('*') && p.endsWith('*')) {
      return (
        <em key={i} className="italic">
          {p.slice(1, -1)}
        </em>
      );
    }
    if (p.startsWith('[[') && p.endsWith(']]')) {
      return (
        <span key={i} className="underline decoration-cobalt/50 underline-offset-2 text-cobalt-deep">
          {p.slice(2, -2)}
        </span>
      );
    }
    if (p.startsWith('`') && p.endsWith('`')) {
      return (
        <code key={i} className="font-mono-tabular text-[0.88em] bg-black/5 px-1 rounded">
          {p.slice(1, -1)}
        </code>
      );
    }
    return p;
  });
}

function renderBrewMarkdown(md: string, theme: RulebookDoc['theme']): React.ReactNode[] {
  const lines = md.split('\n');
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let seenFirstParagraph = false;

  const blockStyles = {
    archival: {
      stat: 'bg-[#f4f6f9] border-[#1d4ed8]/30',
      note: 'bg-[#f8fafc] border-[#dce0e6]',
      accent: 'text-[#1e3a8a]',
      rule: 'border-[#dce0e6]',
    },
    zine: {
      stat: 'bg-[#faf4e8] border-[#c83e2b]/35',
      note: 'bg-[#f5efe2] border-[#d6c9b2]',
      accent: 'text-[#9b2c1d]',
      rule: 'border-[#d6c9b2]',
    },
    blueprint: {
      stat: 'bg-white/10 border-white/30',
      note: 'bg-white/10 border-white/25',
      accent: 'text-[#bfdbfe]',
      rule: 'border-white/25',
    },
  }[theme];

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced rulebook block :::statblock | :::technique | :::item | :::note
    const fence = trimmed.match(/^:::(statblock|technique|item|note)$/i);
    if (fence) {
      const kind = fence[1].toLowerCase();
      const inner: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== ':::') {
        inner.push(lines[i]);
        i++;
      }
      i++;
      nodes.push(
        <div
          key={`blk-${i}`}
          className={`break-inside-avoid my-4 rounded-md border p-4 space-y-1.5 ${
            kind === 'statblock' || kind === 'item' ? blockStyles.stat : blockStyles.note
          }`}
        >
          {inner.map((ln, idx) => {
            const t = ln.trim();
            if (!t) return null;
            if (t.startsWith('### ')) {
              return (
                <h4 key={idx} className={`font-display text-lg font-semibold ${blockStyles.accent}`}>
                  {t.slice(4)}
                </h4>
              );
            }
            return (
              <p key={idx} className="text-[13px] leading-relaxed">
                {renderInline(t)}
              </p>
            );
          })}
        </div>
      );
      continue;
    }

    // Table
    if (trimmed.startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const cells = lines[i]
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim());
        if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells);
        i++;
      }
      if (rows.length > 0) {
        const [head, ...body] = rows;
        nodes.push(
          <div key={`tbl-${i}`} className="break-inside-avoid my-4 overflow-x-auto">
            <table className={`w-full text-left border-collapse text-xs border-t border-b ${blockStyles.rule}`}>
              <thead>
                <tr className={`border-b ${blockStyles.rule}`}>
                  {head.map((c, ci) => (
                    <th key={ci} className="py-2 pr-3 font-semibold">
                      {renderInline(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {body.map((r, ri) => (
                  <tr key={ri} className={`border-b last:border-b-0 ${blockStyles.rule}`}>
                    {r.map((c, ci) => (
                      <td key={ci} className="py-1.5 pr-3">
                        {renderInline(c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }

    // Headings
    if (trimmed.startsWith('# ')) {
      nodes.push(
        <h1
          key={`h1-${i}`}
          className={`font-display text-3xl font-bold tracking-tight pb-2 mb-3 border-b ${blockStyles.rule} ${
            theme === 'blueprint' ? 'text-white' : 'text-ink'
          }`}
        >
          {trimmed.slice(2)}
        </h1>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      nodes.push(
        <h2
          key={`h2-${i}`}
          className={`font-display text-xl font-semibold mt-5 mb-2 pb-1 border-b ${blockStyles.rule} ${blockStyles.accent}`}
        >
          {trimmed.slice(3)}
        </h2>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      nodes.push(
        <h3 key={`h3-${i}`} className="font-display text-base font-semibold mt-3 mb-1">
          {trimmed.slice(4)}
        </h3>
      );
      i++;
      continue;
    }

    // Ordered / unordered list
    if (/^(\d+\.|-)\s/.test(trimmed)) {
      const isOrdered = /^\d+\./.test(trimmed);
      const items: string[] = [];
      while (i < lines.length && /^(\d+\.|-)\s/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^(\d+\.|-)\s+/, ''));
        i++;
      }
      const Tag = isOrdered ? 'ol' : 'ul';
      nodes.push(
        <Tag
          key={`ls-${i}`}
          className={`my-2.5 pl-5 space-y-1.5 text-[13.5px] leading-relaxed ${
            isOrdered ? 'list-decimal' : 'list-disc'
          }`}
        >
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </Tag>
      );
      continue;
    }

    // Paragraph (first gets editorial drop-cap)
    const paraClass = !seenFirstParagraph
      ? 'drop-cap text-[13.5px] leading-[1.68] my-2.5'
      : 'text-[13.5px] leading-[1.68] my-2.5';
    seenFirstParagraph = true;
    nodes.push(
      <p key={`p-${i}`} className={paraClass}>
        {renderInline(trimmed)}
      </p>
    );
    i++;
  }
  return nodes;
}

export const RulebookPress: React.FC<RulebookPressProps> = ({
  docs,
  activeDocId,
  onSelectDoc,
  onUpdateDoc,
  onAddDoc,
  onDeleteDoc,
}) => {
  const active = docs.find((d) => d.id === activeDocId) || docs[0];

  const handleInsert = (snippet: string) => {
    onUpdateDoc({
      ...active,
      markdown: `${active.markdown}${snippet}`,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const pageThemeClass = {
    archival: 'bg-white text-[#111418] border-[#dce0e6]',
    zine: 'bg-[#fdfaf3] text-[#1c1917] border-[#d6c9b2]',
    blueprint: 'bg-[#1e3a8a] text-white border-[#3b82f6]',
  }[active.theme];

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="no-print border-b border-hairline bg-surface px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={active.id}
            onChange={(e) => onSelectDoc(e.target.value)}
            aria-label="Select rulebook document"
            className="px-3 py-1.5 text-sm font-medium bg-canvas border border-hairline rounded-md"
          >
            {docs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
          <button
            onClick={() =>
              onAddDoc({
                id: makeId('doc'),
                title: `New Supplement ${docs.length + 1}`,
                subtitle: 'Homebrew page',
                theme: 'archival',
                twoColumn: true,
                updatedAt: new Date().toISOString().slice(0, 10),
                markdown: `# New Supplement\n\nDescribe your rule, pigment school, or dungeon module here.\n\n:::statblock\n### Sample Creature\n*Role · Threat 2*\n**HP** 10 | **Armor** 1\n**Attack.** 1d6 damage.\n:::\n`,
              })
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-hairline rounded-md hover:bg-well"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>
          {docs.length > 1 && (
            <button
              onClick={() => onDeleteDoc(active.id)}
              title="Delete document"
              className="p-1.5 text-graphite hover:text-red-700 border border-hairline rounded-md"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <div className="flex items-center gap-0.5 p-0.5 bg-well rounded-md ml-1">
            {(['archival', 'zine', 'blueprint'] as const).map((t) => (
              <button
                key={t}
                onClick={() => onUpdateDoc({ ...active, theme: t })}
                className={`px-2.5 py-1 text-xs font-medium rounded capitalize ${
                  active.theme === t ? 'bg-white text-ink shadow-sm' : 'text-graphite hover:text-ink'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <button
            onClick={() => onUpdateDoc({ ...active, twoColumn: !active.twoColumn })}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border rounded-md ${
              active.twoColumn ? 'bg-cobalt-soft border-cobalt/40 text-cobalt-deep' : 'bg-white border-hairline'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            2-Col
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              downloadTextFile(
                `${active.title.toLowerCase().replace(/\s+/g, '-')}.md`,
                active.markdown,
                'text/markdown'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-hairline rounded-md hover:bg-well"
          >
            <Download className="w-3.5 h-3.5" />
            Markdown
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep"
          >
            <Printer className="w-3.5 h-3.5" />
            Print PDF
          </button>
        </div>
      </div>

      {/* Insert Snippets Strip */}
      <div className="no-print border-b border-hairline bg-canvas px-5 py-2 flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-graphite mr-1">Insert block:</span>
        {SNIPPETS.map((s) => (
          <button
            key={s.label}
            onClick={() => handleInsert(s.text)}
            className="px-2.5 py-1 text-xs font-medium bg-white border border-hairline rounded hover:border-cobalt/50 hover:text-cobalt whitespace-nowrap"
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Split Editor & Formatted Page Preview */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0 overflow-hidden">
        <div className="no-print flex flex-col border-r border-hairline bg-surface min-h-0">
          <div className="px-5 py-3 border-b border-hairline flex items-center gap-3">
            <input
              value={active.title}
              onChange={(e) => onUpdateDoc({ ...active, title: e.target.value })}
              aria-label="Document title"
              className="flex-1 text-sm font-medium text-ink bg-canvas border border-hairline rounded px-2.5 py-1.5"
            />
          </div>
          <textarea
            value={active.markdown}
            onChange={(e) =>
              onUpdateDoc({
                ...active,
                markdown: e.target.value,
                updatedAt: new Date().toISOString().slice(0, 10),
              })
            }
            spellCheck={false}
            className="flex-1 w-full p-5 font-mono-tabular text-[12.5px] leading-relaxed bg-surface text-ink focus:outline-none resize-none overflow-y-auto"
          />
        </div>

        <div className="overflow-y-auto bg-well/60 p-6 md:p-8 flex justify-center items-start">
          <article
            className={`print-only-area draft-rulebook w-full max-w-[760px] min-h-[760px] rounded-sm border shadow-sm px-8 py-10 md:px-10 ${pageThemeClass} ${
              active.twoColumn ? 'md:columns-2 md:gap-8 print-two-col' : ''
            }`}
          >
            {renderBrewMarkdown(active.markdown, active.theme)}
          </article>
        </div>
      </div>
    </div>
  );
};
