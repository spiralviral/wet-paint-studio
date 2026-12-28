import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Box,
  Compass,
  Dices,
  Download,
  FileJson,
  Image as ImageIcon,
  Network,
  RotateCcw,
  Sparkles,
  Swords,
  Upload,
  Users,
} from 'lucide-react';
import type { StudioToolId, StudioWorkspace, SystemConfig } from '../types/wetpaint';
import { downloadTextFile } from '../lib/storage';

interface OverviewHubProps {
  workspace: StudioWorkspace;
  onSelectTool: (tool: StudioToolId) => void;
  onUpdateSystem: (next: SystemConfig) => void;
  onImportWorkspace: (next: StudioWorkspace) => void;
  onResetWorkspace: () => void;
}

const TOOL_DIRECTORY: {
  id: StudioToolId;
  title: string;
  inspiredBy: string;
  description: string;
  icon: React.FC<{ className?: string }>;
  metricKey: (ws: StudioWorkspace) => string;
}[] = [
  {
    id: 'maps',
    title: 'Map Studio',
    inspiredBy: 'Dungeon Scrawl + Inkarnate',
    description:
      'Dual-mode cartography canvas: switch cleanly between hatched architectural blueprint grids and painterly wet-wash world maps with stamps, labels, tokens, and Roll20-ready PNG exports.',
    icon: Compass,
    metricKey: (ws) => `${ws.maps.length} maps`,
  },
  {
    id: 'dice',
    title: 'Dice Lab',
    inspiredBy: 'AnyDice',
    description:
      'Exact probability calculator supporting output commands, keep/drop pools, exploding dice, target successes, multi-series graphs (Normal, At Least, At Most), and instant rolling.',
    icon: Dices,
    metricKey: (ws) => `${ws.diceHistory.length} rolls logged`,
  },
  {
    id: 'rulebook',
    title: 'Rulebook Press',
    inspiredBy: 'The Homebrewery',
    description:
      'Split-pane Markdown press that formats spells, pigments, artifacts, and stat blocks into print-ready two-column zine pages with PDF printing and HTML export.',
    icon: BookOpen,
    metricKey: (ws) => `${ws.rulebooks.length} documents`,
  },
  {
    id: 'names',
    title: 'Name Forge',
    inspiredBy: 'Fantasy Name Generators',
    description:
      'Fast batch generator for characters, districts, artifacts, factions, mottos, and riddles tuned to painterly tabletop settings—ready to copy or send to your wiki.',
    icon: Sparkles,
    metricKey: (ws) => `${ws.savedNames.length} pinned`,
  },
  {
    id: 'miniature',
    title: '3D Miniature',
    inspiredBy: 'Hero Forge',
    description:
      'Interactive WebGL turntable figurine studio with customizable silhouette, headgear, weapons, offhand gear, plinth base, poses, PBR paint finishes, and PNG snapshot export.',
    icon: Box,
    metricKey: (ws) => ws.mini.finish,
  },
  {
    id: 'wiki',
    title: 'Campaign Wiki',
    inspiredBy: 'Obsidian',
    description:
      'Local-first campaign vault with [[wikilink]] notes, automatic backlinks, an interactive draggable relationship graph, and a chronological campaign timeline.',
    icon: Network,
    metricKey: (ws) => `${ws.wikiNotes.length} notes · ${ws.timeline.length} events`,
  },
  {
    id: 'characters',
    title: 'Character Sheet',
    inspiredBy: 'Fast Character',
    description:
      'One-click backup characters and full party sheets driven by your WET PAINT attributes and pigments, with inline editing, printing, and cross-tool portrait export.',
    icon: Users,
    metricKey: (ws) => `${ws.characters.length} sheets`,
  },
  {
    id: 'encounters',
    title: 'Encounter Builder',
    inspiredBy: 'Kobold Fight Club',
    description:
      'Filterable adversary roster with threat-budget difficulty balancing for any party size, random encounter generation, custom creature authoring, and initiative roller.',
    icon: Swords,
    metricKey: (ws) => `${ws.bestiary.length} foes`,
  },
  {
    id: 'pixel',
    title: 'Pixel Card',
    inspiredBy: 'ReRoll',
    description:
      'Crisp 32×32 pixel-art character portrait and collectible stat-card studio with gear layers, pigment palettes, frame presets, and high-res PNG downloads.',
    icon: ImageIcon,
    metricKey: (ws) => ws.pixel.frameStyle,
  },
];

export const OverviewHub: React.FC<OverviewHubProps> = ({
  workspace,
  onSelectTool,
  onUpdateSystem,
  onImportWorkspace,
  onResetWorkspace,
}) => {
  const [configOpen, setConfigOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState(workspace.system.gameTitle);
  const [draftCoreRoll, setDraftCoreRoll] = useState(workspace.system.coreRoll);
  const [draftAttrs, setDraftAttrs] = useState(workspace.system.attributes.join(', '));
  const [draftCallings, setDraftCallings] = useState(workspace.system.callings.join(', '));
  const [draftFactions, setDraftFactions] = useState(workspace.system.factions.join(', '));
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleSaveSystem = () => {
    const attrs = draftAttrs
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const callings = draftCallings
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const factions = draftFactions
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onUpdateSystem({
      ...workspace.system,
      gameTitle: draftTitle.trim() || 'WET PAINT',
      coreRoll: draftCoreRoll.trim() || '2d6 + Stat',
      attributes: attrs.length >= 2 ? attrs : workspace.system.attributes,
      callings: callings.length >= 1 ? callings : workspace.system.callings,
      factions: factions.length >= 1 ? factions : workspace.system.factions,
    });
    setStatusMsg('System settings saved locally.');
    setTimeout(() => setStatusMsg(null), 2600);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && parsed.system && Array.isArray(parsed.maps)) {
          onImportWorkspace(parsed as StudioWorkspace);
          setStatusMsg('Workspace backup imported.');
        } else if (parsed && Array.isArray(parsed.attributes)) {
          const next = { ...workspace.system, ...parsed };
          onUpdateSystem(next);
          setDraftTitle(next.gameTitle);
          setDraftCoreRoll(next.coreRoll);
          setDraftAttrs(next.attributes.join(', '));
          setDraftCallings((next.callings || []).join(', '));
          setDraftFactions((next.factions || []).join(', '));
          setStatusMsg('WET PAINT rules JSON applied.');
        } else {
          setStatusMsg('Unrecognized JSON format.');
        }
      } catch {
        setStatusMsg('Could not parse JSON file.');
      }
      setTimeout(() => setStatusMsg(null), 3000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-[1220px] px-6 py-8 md:px-10 md:py-10 space-y-10">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-medium text-graphite">
              Tabletop workbench · Offline & sign-in free
            </p>
            <h1 className="font-display text-4xl md:text-[2.75rem] font-semibold tracking-tight leading-[1.08] text-ink">
              {workspace.system.gameTitle} Studio
            </h1>
            <p className="text-[15px] leading-relaxed text-graphite max-w-[50ch]">
              {workspace.system.tagline} Ten classic tabletop tools brought onto one drafting table—maps, probability curves, rulebook press, wiki graph, characters, 3D miniatures, pixel cards, encounters, and generators.
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => onSelectTool('maps')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep transition-colors whitespace-nowrap shrink-0"
              >
                Open Map Studio
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setConfigOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-white border border-hairline text-ink rounded-md hover:bg-well transition-colors whitespace-nowrap shrink-0"
              >
                {configOpen ? 'Hide System Setup' : 'Tailor Ruleset'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-hairline text-xs text-graphite tabular-nums">
              <span>
                <strong className="text-ink font-semibold">{workspace.system.coreRoll}</strong> core roll
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="text-ink font-semibold">{workspace.system.attributes.length}</strong> attributes
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="text-ink font-semibold">{workspace.system.pigments.length}</strong> pigments
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="h-full min-h-[260px] max-h-[380px] rounded-lg overflow-hidden border border-hairline bg-well relative">
            <img
              src="/src/assets/images/studio_hero_banner_1798488601791.jpg"
              alt="Tabletop RPG drafting desk with architectural ink dungeon map, porcelain wet palette, technical pens, brass calipers, and resin miniature"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Expandable System Customizer */}
      {configOpen && (
        <section className="rounded-lg border border-hairline bg-surface p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">
                Tailor to Your WET PAINT Build
              </h2>
              <p className="text-sm text-graphite mt-1 max-w-[68ch]">
                Because the linked GitHub repository isn’t publicly indexed, this studio ships with an original painterly preset and live ruleset fields. Update your stats, callings, or import a JSON file to retarget the entire workbench immediately.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium bg-white border border-hairline rounded-md hover:bg-well transition-colors cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                Import JSON
                <input type="file" accept=".json,application/json" onChange={handleFileImport} className="hidden" />
              </label>
              <button
                onClick={() =>
                  downloadTextFile(
                    'wet-paint-rules.json',
                    JSON.stringify(workspace.system, null, 2)
                  )
                }
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium bg-white border border-hairline rounded-md hover:bg-well transition-colors whitespace-nowrap"
              >
                <FileJson className="w-3.5 h-3.5" />
                Rules JSON
              </button>
              <button
                onClick={() =>
                  downloadTextFile(
                    'wet-paint-workspace-backup.json',
                    JSON.stringify(workspace, null, 2)
                  )
                }
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium bg-white border border-hairline rounded-md hover:bg-well transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Full Backup
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-graphite">Game Title</span>
              <input
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-graphite">Core Roll Formula</span>
              <input
                value={draftCoreRoll}
                onChange={(e) => setDraftCoreRoll(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-graphite">Attributes (comma-separated)</span>
              <input
                value={draftAttrs}
                onChange={(e) => setDraftAttrs(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
              />
            </label>
            <label className="block space-y-1.5 md:col-span-2 lg:col-span-2">
              <span className="text-xs font-medium text-graphite">Callings / Archetypes</span>
              <input
                value={draftCallings}
                onChange={(e) => setDraftCallings(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-graphite">Factions</span>
              <input
                value={draftFactions}
                onChange={(e) => setDraftFactions(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md focus:outline-none focus:border-cobalt"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-3">
              <button
                onClick={handleSaveSystem}
                className="px-4 py-2 text-sm font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep transition-colors"
              >
                Save System Settings
              </button>
              <button
                onClick={onResetWorkspace}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-graphite hover:text-ink transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo Data
              </button>
              {statusMsg && <span className="text-xs font-medium text-cobalt">{statusMsg}</span>}
            </div>
            <div className="flex items-center gap-3 text-xs text-graphite">
              {workspace.system.pigments.map((p) => (
                <span key={p.name} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm border border-black/15"
                    style={{ backgroundColor: p.hex }}
                  />
                  {p.name}
                </span>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 10-in-1 Workbench Directory */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between gap-4 border-b border-hairline pb-3">
          <h2 className="font-display text-2xl font-semibold text-ink">
            Studio Instruments
          </h2>
          <span className="text-xs text-graphite tabular-nums">
            10 tools unified in 9 workspaces
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
          {TOOL_DIRECTORY.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTool(item.id)}
                className="group text-left p-5 rounded-lg border border-hairline bg-surface hover:border-cobalt/50 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs text-graphite">
                      <Icon className="w-4 h-4 text-ink/70 group-hover:text-cobalt transition-colors" />
                      {item.inspiredBy}
                    </span>
                    <ArrowRight className="w-4 h-4 text-graphite/50 group-hover:text-cobalt group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="text-[13px] leading-relaxed text-graphite">
                    {item.description}
                  </p>
                </div>
                <div className="pt-3 border-t border-hairline text-xs text-graphite tabular-nums capitalize">
                  {item.metricKey(workspace)}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
