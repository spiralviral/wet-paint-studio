import React, { useState } from 'react';
import { Check, Copy, Network, Pin, Shuffle, Trash2 } from 'lucide-react';

interface NameForgeProps {
  savedNames: string[];
  onToggleSave: (name: string) => void;
  onSendToWiki: (title: string) => void;
}

type Category = 'characters' | 'places' | 'items' | 'factions' | 'slogans' | 'riddles';

const CHAR_FIRST = [
  'Maren', 'Sable', 'Orin', 'Tamsin', 'Vesper', 'Kestrel', 'Hal', 'Cora',
  'Dorian', 'Linden', 'Rhea', 'Bram', 'Aline', 'Fenn', 'Junia', 'Ivo',
  'Perrin', 'Nora', 'Toby', 'Zella', 'Alder', 'Cass', 'Gideon', 'Mina',
];
const CHAR_LAST = [
  'Quill', 'Tallow', 'Gesso', 'Plumb', 'Madder', 'Sienna', 'Varnish', 'Folio',
  'Bridle', 'Wash', 'Kohl', 'Chalk', 'Umber', 'Binder', 'Glaze', 'Primer',
  'Slate', 'Stain', 'Easel', 'Nib', 'Rag', 'Sable', 'Loom', 'Flake',
];

const PLACE_ADJ = [
  'Cobalt', 'Ochre', 'Cold-Press', 'Sunken', 'Damp', 'Drybrush', 'Gilded', 'Blank',
  'Vermilion', 'Chalk', 'Inked', 'Varnished', 'Ashen', 'Viridian', 'Split', 'Lacquered',
];
const PLACE_NOUN = [
  'Atrium', 'Crossing', 'Kiln', 'Margin', 'Arch', 'Cistern', 'Gallery', 'Pier',
  'Quarry', 'Stairwell', 'Bastion', 'Well', 'Causeway', 'Loft', 'Market', 'Hollow',
];

const ITEM_ADJ = [
  'Ever-Wet', 'Sable-Tipped', 'Unsealed', 'Brass-Bound', 'Cracked', 'Translucent',
  'Archival', 'Scorched', 'Lead-Heavy', 'Draftsman’s', 'Double-Nibb’d', 'Ghost-Wash',
];
const ITEM_NOUN = [
  'Compass', 'Palette', 'Fineliner', 'Lantern', 'Plumb Line', 'Wash Flask',
  'Brushblade', 'Varnish Jar', 'Buckler', 'Folding Chart', 'Ruler', 'Signet',
];

const FACTION_PREFIX = [
  'Guild of', 'Order of', 'Circle of', 'Syndicate of', 'Watchmen of', 'Choir of',
  'League of', 'Keepers of', 'Society of', 'Company of',
];
const FACTION_CORE = [
  'Cold Press', 'Wet Margins', 'Bone Black', 'the Unfinished Arch', 'Raw Umber',
  'Split Nibs', 'Titanium White', 'the Drying Kiln', 'Fresh Pigments', 'Still Water',
];

const SLOGANS = [
  'Keep it wet, keep it honest.',
  'Nothing dries without a cost.',
  'Measure twice, bleed once.',
  'Every smudge is a second door.',
  'Trust the line; fear the blank page.',
  'Pigment remembers what stone forgets.',
  'Seal your work before dusk.',
  'Bold strokes outlast thick walls.',
  'Carry chalk for the lies, ink for the truth.',
  'No corridor stays straight once painted over.',
];

const RIDDLES = [
  'I brighten every wall I cover, yet vanish when you pour me out clean. What am I? — Whitewash.',
  'I have teeth of brass, walk in perfect rings, yet leave no footprints behind. What am I? — A drafting compass.',
  'Drink me wet and you may speak twice; spill me dry and you seal your fate. What am I? — Bottled ink.',
  'I show every door beneath the street, yet open none of them by force. What am I? — A survey map.',
  'The hotter I bake, the harder my glaze; one sharp knock turns my pride to shards. What am I? — Kiln pottery.',
  'Born in shadow, sharpened with a knife, I die by shrinking into your hand. What am I? — A charcoal stick.',
  'Three colors mixed make night; two mixed make moss; none mixed makes silence. What am I? — A wet palette.',
  'Count my hair and you lose your grip; dip my tip and I wake a kingdom. What am I? — A master’s brush.',
];

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

function makeBatch(category: Category, count = 8): string[] {
  const results: string[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (results.length < count && guard < 120) {
    guard++;
    let item = '';
    if (category === 'characters') item = `${pick(CHAR_FIRST)} ${pick(CHAR_LAST)}`;
    else if (category === 'places') item = `The ${pick(PLACE_ADJ)} ${pick(PLACE_NOUN)}`;
    else if (category === 'items') item = `${pick(ITEM_ADJ)} ${pick(ITEM_NOUN)}`;
    else if (category === 'factions') item = `${pick(FACTION_PREFIX)} ${pick(FACTION_CORE)}`;
    else if (category === 'slogans') item = pick(SLOGANS);
    else item = pick(RIDDLES);
    if (!seen.has(item)) {
      seen.add(item);
      results.push(item);
    }
  }
  return results;
}

export const NameForge: React.FC<NameForgeProps> = ({
  savedNames,
  onToggleSave,
  onSendToWiki,
}) => {
  const [category, setCategory] = useState<Category>('characters');
  const [batch, setBatch] = useState<string[]>(() => makeBatch('characters', 10));
  const [copied, setCopied] = useState<string | null>(null);

  const switchCategory = (c: Category) => {
    setCategory(c);
    setBatch(makeBatch(c, c === 'riddles' ? 6 : 10));
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback
    }
    setCopied(text);
    setTimeout(() => setCopied(null), 1400);
  };

  return (
    <div className="mx-auto max-w-[1160px] px-6 py-7 md:px-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
        <div>
          <p className="text-xs text-graphite">Names, factions, slogans & table riddles</p>
          <h1 className="font-display text-3xl font-semibold text-ink mt-1">Name Forge</h1>
        </div>
        <button
          onClick={() => setBatch(makeBatch(category, category === 'riddles' ? 6 : 10))}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep"
        >
          <Shuffle className="w-3.5 h-3.5" />
          Generate Fresh Batch
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-well rounded-md w-fit">
        {(
          [
            ['characters', 'Characters'],
            ['places', 'Places'],
            ['items', 'Artifacts'],
            ['factions', 'Factions'],
            ['slogans', 'Slogans'],
            ['riddles', 'Riddles'],
          ] as [Category, string][]
        ).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => switchCategory(k)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              category === k ? 'bg-white text-ink shadow-sm' : 'text-graphite hover:text-ink'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-lg border border-hairline bg-surface divide-y divide-hairline">
          {batch.map((item) => {
            const isPinned = savedNames.includes(item);
            return (
              <div
                key={item}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-canvas/70"
              >
                <span className="text-[14px] text-ink font-medium leading-snug">{item}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleCopy(item)}
                    title="Copy"
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-hairline rounded bg-white hover:border-cobalt/50 text-graphite hover:text-ink"
                  >
                    {copied === item ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied === item ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    onClick={() => onToggleSave(item)}
                    title={isPinned ? 'Unpin' : 'Pin'}
                    className={`p-1.5 border rounded transition-colors ${
                      isPinned
                        ? 'bg-cobalt-soft border-cobalt/40 text-cobalt-deep'
                        : 'bg-white border-hairline text-graphite hover:text-ink'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  {category !== 'slogans' && category !== 'riddles' && (
                    <button
                      onClick={() => onSendToWiki(item)}
                      title="Create wiki note"
                      className="p-1.5 bg-white border border-hairline rounded text-graphite hover:text-cobalt hover:border-cobalt/50"
                    >
                      <Network className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Pinned List */}
        <div className="lg:col-span-4 rounded-lg border border-hairline bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-hairline pb-2.5">
            <h2 className="font-display text-lg font-semibold text-ink">Pinned Favorites</h2>
            <span className="text-xs text-graphite tabular-nums">{savedNames.length}</span>
          </div>
          {savedNames.length === 0 ? (
            <p className="text-xs text-graphite py-4">
              Pin names, locations, or mottos to keep them ready for your next session.
            </p>
          ) : (
            <div className="divide-y divide-hairline">
              {savedNames.map((n) => (
                <div key={n} className="py-2 flex items-center justify-between gap-2 text-sm">
                  <span className="text-ink truncate">{n}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleCopy(n)}
                      className="p-1 text-graphite hover:text-cobalt"
                      title="Copy"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onToggleSave(n)}
                      className="p-1 text-graphite hover:text-red-700"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
