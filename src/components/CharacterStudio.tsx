import React from 'react';
import {
  Box,
  Download,
  Image as ImageIcon,
  Network,
  Plus,
  Printer,
  Shuffle,
  Trash2,
  Users,
} from 'lucide-react';
import type { CharacterRecord, SystemConfig } from '../types/wetpaint';
import { downloadTextFile, makeId } from '../lib/storage';

interface CharacterStudioProps {
  system: SystemConfig;
  characters: CharacterRecord[];
  activeCharacterId: string;
  onSelectCharacter: (id: string) => void;
  onUpdateCharacter: (next: CharacterRecord) => void;
  onAddCharacters: (list: CharacterRecord[]) => void;
  onDeleteCharacter: (id: string) => void;
  onSendToPixel: (c: CharacterRecord) => void;
  onSendToMini: (c: CharacterRecord) => void;
  onSendToWiki: (c: CharacterRecord) => void;
}

const FIRST_NAMES = ['Maren', 'Sable', 'Bram', 'Kestrel', 'Orin', 'Tamsin', 'Vesper', 'Linden', 'Cora', 'Hal', 'Rhea', 'Dorian'];
const LAST_NAMES = ['Quill', 'Tallow', 'Gesso', 'Plumb', 'Madder', 'Sienna', 'Varnish', 'Folio', 'Bridle', 'Wash', 'Lead', 'Kohl'];
const TRAITS = [
  'Steady Contour',
  'Damp Footwork',
  'Rapid Sketch Ward',
  'Glaze Mend',
  'Drybrush Counter',
  'Margin Step',
  'Kiln-Hardened',
  'Tactile Eye',
  'Pigment Sense',
  'Thin Line Parry',
];
const GEAR = [
  'Iron-nib blade',
  'Long sable brush',
  'Pocket wet palette',
  '3 vials cobalt ink',
  'Brass drafting compass',
  'Chalk plumb line',
  'Gum arabic flask',
  'Canvas apron',
  'Charcoal sticks',
  'Palette buckler',
  'Turpentine lantern',
  'Folding survey chart',
];
const FLAWS = [
  'Refuses to cross an unfinished doorway without marking it.',
  'Hoards dried scraps of failed paintings.',
  'Never speaks above a whisper in rooms with wet walls.',
  'Always bets on the brightest pigment in the room.',
  'Distrusts anyone wearing titanium white.',
];
const HOOKS = [
  'Carries a folded map whose rooms keep drying into new layouts.',
  'Owes a wet-ink debt to the Ultramarine Choir.',
  'Was framed for smuggling blank canvas past the docks.',
  'Dreams of a stairwell that only appears in rainwater.',
  'Hunts the rogue painter who erased their hometown street.',
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateRandomCharacter(system: SystemConfig, level = 1): CharacterRecord {
  const stats: Record<string, number> = {};
  const spread = [3, 2, 1, 0, -1];
  const shuffled = [...spread].sort(() => Math.random() - 0.5);
  system.attributes.forEach((attr, i) => {
    stats[attr] = shuffled[i % shuffled.length] ?? Math.floor(Math.random() * 4);
  });
  const grit = stats.Grit ?? 1;
  const maxHp = Math.max(8, 10 + grit * 2 + level * 2);
  const maxInk = Math.max(4, 5 + level + Math.max(0, stats.Wash ?? 0));
  const pigment = pick(system.pigments).name;

  return {
    id: makeId('char'),
    name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    calling: pick(system.callings),
    pigment,
    faction: pick(system.factions),
    level,
    stats,
    hp: maxHp,
    maxHp,
    ink: maxInk,
    maxInk,
    armor: Math.floor(Math.random() * 3) + 1,
    traits: Array.from(new Set([pick(TRAITS), pick(TRAITS)])),
    equipment: Array.from(new Set([pick(GEAR), pick(GEAR), pick(GEAR), pick(GEAR)])),
    flaw: pick(FLAWS),
    hook: pick(HOOKS),
    notes: '',
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

export const CharacterStudio: React.FC<CharacterStudioProps> = ({
  system,
  characters,
  activeCharacterId,
  onSelectCharacter,
  onUpdateCharacter,
  onAddCharacters,
  onDeleteCharacter,
  onSendToPixel,
  onSendToMini,
  onSendToWiki,
}) => {
  const active = characters.find((c) => c.id === activeCharacterId) || characters[0];

  const handleGenerateOne = () => {
    const c = generateRandomCharacter(system, active?.level || 1);
    onAddCharacters([c]);
  };

  const handleGenerateParty = () => {
    const party = [1, 2, 3, 4].map(() => generateRandomCharacter(system, 1));
    onAddCharacters(party);
  };

  const handleStatChange = (attr: string, value: number) => {
    onUpdateCharacter({
      ...active,
      stats: { ...active.stats, [attr]: value },
    });
  };

  const pigmentObj = system.pigments.find((p) => p.name === active.pigment);

  return (
    <div className="mx-auto max-w-[1160px] px-6 py-7 md:px-10 space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
        <div>
          <p className="text-xs text-graphite">Instant character sheet & party generator</p>
          <h1 className="font-display text-3xl font-semibold text-ink mt-1">Character Sheet</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleGenerateOne}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep"
          >
            <Shuffle className="w-3.5 h-3.5" />
            New Random
          </button>
          <button
            onClick={handleGenerateParty}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-surface border border-hairline rounded-md hover:bg-well"
          >
            <Users className="w-3.5 h-3.5" />
            Roll Party (4)
          </button>
          <button
            onClick={() =>
              downloadTextFile(
                `${active.name.toLowerCase().replace(/\s+/g, '-')}.json`,
                JSON.stringify(active, null, 2)
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-surface border border-hairline rounded-md hover:bg-well"
          >
            <Download className="w-3.5 h-3.5" />
            JSON
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-surface border border-hairline rounded-md hover:bg-well"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Party Roster Strip */}
      <div className="no-print flex flex-wrap items-center gap-2">
        {characters.map((c) => (
          <button
            key={c.id}
            onClick={() => onSelectCharacter(c.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
              c.id === active.id
                ? 'border-cobalt bg-cobalt-soft text-cobalt-deep'
                : 'border-hairline bg-surface text-graphite hover:text-ink'
            }`}
          >
            {c.name} · {c.calling}
          </button>
        ))}
        <button
          onClick={handleGenerateOne}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-graphite hover:text-cobalt border border-dashed border-hairline rounded-md"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </div>

      {/* Printable Character Sheet */}
      <div className="print-only-area rounded-lg border border-hairline bg-surface p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-5">
          <div className="flex-1 min-w-[240px] space-y-2">
            <input
              value={active.name}
              onChange={(e) => onUpdateCharacter({ ...active, name: e.target.value })}
              className="w-full font-display text-3xl font-semibold text-ink bg-transparent border-b border-transparent hover:border-hairline focus:border-cobalt focus:outline-none pb-0.5"
            />
            <div className="flex flex-wrap items-center gap-3 text-xs text-graphite">
              <select
                value={active.calling}
                onChange={(e) => onUpdateCharacter({ ...active, calling: e.target.value })}
                className="bg-canvas border border-hairline rounded px-2 py-1 text-ink"
              >
                {system.callings.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={active.pigment}
                onChange={(e) => onUpdateCharacter({ ...active, pigment: e.target.value })}
                className="bg-canvas border border-hairline rounded px-2 py-1 text-ink"
              >
                {system.pigments.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={active.faction}
                onChange={(e) => onUpdateCharacter({ ...active, faction: e.target.value })}
                className="bg-canvas border border-hairline rounded px-2 py-1 text-ink"
              >
                {system.factions.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <label className="inline-flex items-center gap-1.5">
                Level
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={active.level}
                  onChange={(e) =>
                    onUpdateCharacter({ ...active, level: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="w-12 px-1.5 py-1 font-mono-tabular bg-canvas border border-hairline rounded text-ink"
                />
              </label>
            </div>
            {pigmentObj && (
              <p className="text-xs text-graphite flex items-center gap-2 pt-1">
                <span
                  className="w-3 h-3 rounded-sm border border-black/15 inline-block"
                  style={{ backgroundColor: pigmentObj.hex }}
                />
                {pigmentObj.domain}
              </p>
            )}
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => onSendToPixel(active)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-hairline rounded-md hover:border-cobalt/50"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Pixel Card
            </button>
            <button
              onClick={() => onSendToMini(active)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-hairline rounded-md hover:border-cobalt/50"
            >
              <Box className="w-3.5 h-3.5" />
              3D Mini
            </button>
            <button
              onClick={() => onSendToWiki(active)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-hairline rounded-md hover:border-cobalt/50"
            >
              <Network className="w-3.5 h-3.5" />
              Add to Wiki
            </button>
            {characters.length > 1 && (
              <button
                onClick={() => onDeleteCharacter(active.id)}
                title="Delete character"
                className="p-1.5 text-graphite hover:text-red-700 border border-hairline rounded-md"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Attributes & Pools */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {system.attributes.map((attr) => {
              const val = active.stats[attr] ?? 0;
              return (
                <div
                  key={attr}
                  className="p-4 rounded-md border border-hairline bg-canvas text-center space-y-1.5"
                >
                  <div className="text-xs font-medium text-graphite">{attr}</div>
                  <input
                    type="number"
                    value={val}
                    onChange={(e) => handleStatChange(attr, Number(e.target.value) || 0)}
                    className="w-full text-center font-mono-tabular text-2xl font-semibold text-ink bg-transparent focus:outline-none"
                  />
                  <div className="text-[11px] font-mono-tabular text-graphite">
                    {val >= 0 ? `+${val}` : val} mod
                  </div>
                </div>
              );
            })}
          </div>

          <div className="md:col-span-5 grid grid-cols-3 gap-3">
            <div className="p-4 rounded-md border border-hairline bg-canvas text-center space-y-1.5">
              <div className="text-xs font-medium text-graphite">HP</div>
              <div className="flex items-center justify-center gap-1 font-mono-tabular text-lg font-semibold">
                <input
                  type="number"
                  value={active.hp}
                  onChange={(e) => onUpdateCharacter({ ...active, hp: Number(e.target.value) || 0 })}
                  className="w-10 text-right bg-transparent focus:outline-none"
                />
                <span className="text-graphite">/</span>
                <input
                  type="number"
                  value={active.maxHp}
                  onChange={(e) => onUpdateCharacter({ ...active, maxHp: Number(e.target.value) || 1 })}
                  className="w-10 text-left bg-transparent text-graphite focus:outline-none"
                />
              </div>
            </div>
            <div className="p-4 rounded-md border border-hairline bg-canvas text-center space-y-1.5">
              <div className="text-xs font-medium text-graphite">Wet Ink</div>
              <div className="flex items-center justify-center gap-1 font-mono-tabular text-lg font-semibold text-cobalt-deep">
                <input
                  type="number"
                  value={active.ink}
                  onChange={(e) => onUpdateCharacter({ ...active, ink: Number(e.target.value) || 0 })}
                  className="w-10 text-right bg-transparent focus:outline-none"
                />
                <span className="text-graphite">/</span>
                <input
                  type="number"
                  value={active.maxInk}
                  onChange={(e) => onUpdateCharacter({ ...active, maxInk: Number(e.target.value) || 1 })}
                  className="w-10 text-left bg-transparent text-graphite focus:outline-none"
                />
              </div>
            </div>
            <div className="p-4 rounded-md border border-hairline bg-canvas text-center space-y-1.5">
              <div className="text-xs font-medium text-graphite">Armor</div>
              <input
                type="number"
                value={active.armor}
                onChange={(e) => onUpdateCharacter({ ...active, armor: Number(e.target.value) || 0 })}
                className="w-full text-center font-mono-tabular text-2xl font-semibold text-ink bg-transparent focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Traits / Gear / Hooks */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-hairline">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-ink">Traits & Techniques (one per line)</span>
            <textarea
              value={active.traits.join('\n')}
              onChange={(e) =>
                onUpdateCharacter({ ...active, traits: e.target.value.split('\n') })
              }
              rows={4}
              className="w-full p-3 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
            />
          </div>
          <div className="space-y-2">
            <span className="text-xs font-semibold text-ink">Equipment (one per line)</span>
            <textarea
              value={active.equipment.join('\n')}
              onChange={(e) =>
                onUpdateCharacter({ ...active, equipment: e.target.value.split('\n') })
              }
              rows={4}
              className="w-full p-3 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
            />
          </div>
          <div className="space-y-2">
            <span className="text-xs font-semibold text-ink">Flaw</span>
            <textarea
              value={active.flaw}
              onChange={(e) => onUpdateCharacter({ ...active, flaw: e.target.value })}
              rows={2}
              className="w-full p-3 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
            />
          </div>
          <div className="space-y-2">
            <span className="text-xs font-semibold text-ink">Story Hook</span>
            <textarea
              value={active.hook}
              onChange={(e) => onUpdateCharacter({ ...active, hook: e.target.value })}
              rows={2}
              className="w-full p-3 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-ink">Session Notes</span>
          <textarea
            value={active.notes}
            onChange={(e) => onUpdateCharacter({ ...active, notes: e.target.value })}
            rows={3}
            placeholder="Track clues, debts, dried marks, and relationships..."
            className="w-full p-3 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
          />
        </div>
      </div>
    </div>
  );
};
