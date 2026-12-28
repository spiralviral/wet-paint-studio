/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Box,
  Compass,
  Dices,
  History,
  Image as ImageIcon,
  LayoutGrid,
  Menu,
  Network,
  Package,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import type {
  BestiaryEntry,
  CharacterRecord,
  MapDocument,
  RulebookDoc,
  StudioToolId,
  StudioWorkspace,
  WikiNote,
} from './types/wetpaint';
import { PINNED_COMMIT_SHA, PINNED_GAME_VERSION } from './types/studioCanon';
import type {
  BackupRecord,
  ProposedOperation,
  RevisionEntry,
  StudioCanonState,
} from './types/studioCanon';
import { loadWorkspace, makeId, saveWorkspace } from './lib/storage';
import {
  applyImportedBackupWithSafetySnapshot,
  createInitialCanonState,
  hasCurrentPinnedSourceManifest,
  loadCanonStateFromDb,
  saveCanonStateToDb,
} from './lib/studioDb';
import { applyAcceptedOperations } from './lib/gamePackEngine';
import { CanonOverview, type PrimaryViewId } from './components/CanonOverview';
import { CanonBrowser } from './components/CanonBrowser';
import { GamePackHub } from './components/GamePackHub';
import { RevisionHistoryView } from './components/RevisionHistoryView';
import { MapStudio } from './components/MapStudio';
import { DiceLab } from './components/DiceLab';
import { EncounterBuilder } from './components/EncounterBuilder';
import { CharacterStudio } from './components/CharacterStudio';
import { MiniatureStudio } from './components/MiniatureStudio';
import { PixelCardStudio } from './components/PixelCardStudio';
import { RulebookPress } from './components/RulebookPress';
import { CampaignWiki } from './components/CampaignWiki';
import { NameForge } from './components/NameForge';

type ActiveRoute = PrimaryViewId | StudioToolId;

const PHASE1_NAV: { id: PrimaryViewId; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'canon', label: 'Canon Browser', icon: BookOpen },
  { id: 'gamepack', label: 'Game Pack', icon: Package },
  { id: 'revisions', label: 'Revision History', icon: History },
];

const DEFERRED_NAV: { id: StudioToolId; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'maps', label: 'Map Studio', icon: Compass },
  { id: 'encounters', label: 'Encounters', icon: Swords },
  { id: 'dice', label: 'Dice Lab', icon: Dices },
  { id: 'characters', label: 'Character Sheet', icon: Users },
  { id: 'rulebook', label: 'Rulebook Press', icon: BookOpen },
  { id: 'wiki', label: 'Wiki Graph', icon: Network },
  { id: 'miniature', label: '3D Miniature', icon: Box },
  { id: 'pixel', label: 'Pixel Card', icon: ImageIcon },
  { id: 'names', label: 'Name Forge', icon: Sparkles },
];

const ROUTE_TITLES: Record<string, string> = {
  overview: 'Overview',
  canon: 'Canon Browser',
  gamepack: 'Game Pack',
  revisions: 'Revision History',
  maps: 'Map Studio (Preview)',
  encounters: 'Encounters (Preview)',
  dice: 'Dice Lab (Preview)',
  characters: 'Character Sheet (Preview)',
  rulebook: 'Rulebook Press (Preview)',
  wiki: 'Wiki Graph (Preview)',
  miniature: '3D Miniature (Preview)',
  pixel: 'Pixel Card (Preview)',
  names: 'Name Forge (Preview)',
};

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Phase 1 IndexedDB-backed canon state
  const [canonState, setCanonState] = useState<StudioCanonState>(() => createInitialCanonState());
  const [storageBackend, setStorageBackend] = useState<'indexeddb' | 'localstorage'>('indexeddb');
  const [dbReady, setDbReady] = useState(false);

  // Deferred v1 prototype workspace (strictly isolated from canon baseline)
  const [legacyWs, setLegacyWs] = useState<StudioWorkspace>(() => loadWorkspace());
  const isPinnedCanonCurrent =
    canonState.baseCommitSha === PINNED_COMMIT_SHA &&
    canonState.gameVersion === PINNED_GAME_VERSION &&
    hasCurrentPinnedSourceManifest(canonState.sourceFiles);

  useEffect(() => {
    let active = true;
    loadCanonStateFromDb().then(({ state, storageBackend: backend }) => {
      if (!active) return;
      setCanonState(state);
      setStorageBackend(backend);
      setDbReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!dbReady) return;
    saveCanonStateToDb(canonState);
  }, [canonState, dbReady]);

  useEffect(() => {
    saveWorkspace(legacyWs);
  }, [legacyWs]);

  const navigate = (next: ActiveRoute) => {
    setRoute(next);
    setMobileNavOpen(false);
  };

  const handleApplyOperations = (
    ops: ProposedOperation[],
    meta: { author: string; summary: string; baseCommitSha: string; reportMd: string }
  ) => {
    if (meta.baseCommitSha !== PINNED_COMMIT_SHA) return;
    setCanonState((prev) => {
      if (
        prev.baseCommitSha !== PINNED_COMMIT_SHA ||
        prev.gameVersion !== PINNED_GAME_VERSION ||
        !hasCurrentPinnedSourceManifest(prev.sourceFiles)
      ) return prev;
      const backupId = makeId('bk');
      const backup: BackupRecord = {
        id: backupId,
        createdAt: new Date().toISOString(),
        reason: `Auto-backup before: ${meta.summary}`,
        commitSha: prev.baseCommitSha,
        gameVersion: prev.gameVersion,
        sourceFiles: structuredClone(prev.sourceFiles),
        canon: structuredClone(prev.canon),
        studioDrafts: structuredClone(prev.studioDrafts),
      };

      const nextCanon = applyAcceptedOperations(prev.canon, ops, prev.baseCommitSha);
      const rev: RevisionEntry = {
        id: makeId('rev'),
        createdAt: new Date().toISOString(),
        author: meta.author,
        summary: meta.summary,
        baseCommitSha: meta.baseCommitSha,
        backupId,
        appliedCount: ops.length,
        addedCount: ops.filter((o) => o.action === 'add').length,
        modifiedCount: ops.filter((o) => o.action === 'modify').length,
        deletedCount: ops.filter((o) => o.action === 'delete').length,
        appliedOps: ops,
      };

      return {
        ...prev,
        canon: nextCanon,
        revisions: [rev, ...prev.revisions].slice(0, 50),
        backups: [backup, ...prev.backups].slice(0, 30),
        lastUpdatedAt: new Date().toISOString(),
      };
    });
  };

  const handleRestoreBackup = (backup: BackupRecord) => {
    if (
      backup.commitSha !== PINNED_COMMIT_SHA ||
      backup.gameVersion !== PINNED_GAME_VERSION ||
      !Array.isArray(backup.sourceFiles) ||
      !hasCurrentPinnedSourceManifest(backup.sourceFiles)
    ) return;
    setCanonState((prev) => {
      if (
        prev.baseCommitSha !== PINNED_COMMIT_SHA ||
        prev.gameVersion !== PINNED_GAME_VERSION ||
        !hasCurrentPinnedSourceManifest(prev.sourceFiles)
      ) return prev;
      const safetyBackup: BackupRecord = {
        id: makeId('bk'),
        createdAt: new Date().toISOString(),
        reason: `Pre-restore snapshot (before restoring ${backup.id})`,
        commitSha: prev.baseCommitSha,
        gameVersion: prev.gameVersion,
        sourceFiles: structuredClone(prev.sourceFiles),
        canon: structuredClone(prev.canon),
        studioDrafts: structuredClone(prev.studioDrafts),
      };
      return {
        ...prev,
        canon: structuredClone(backup.canon),
        studioDrafts: structuredClone(backup.studioDrafts),
        backups: [safetyBackup, ...prev.backups].slice(0, 30),
        lastUpdatedAt: new Date().toISOString(),
      };
    });
  };

  const handleResetToPinnedBaseline = () => {
    setCanonState((prev) => {
      const preservedSnapshot: BackupRecord = {
        id: makeId('bk'),
        createdAt: new Date().toISOString(),
        reason: `Pre-pin safety snapshot from ${String(prev.baseCommitSha).slice(0, 12)}`,
        commitSha: prev.baseCommitSha,
        gameVersion: prev.gameVersion,
        sourceFiles: structuredClone(prev.sourceFiles),
        canon: structuredClone(prev.canon),
        studioDrafts: structuredClone(prev.studioDrafts),
      };
      const baseline = createInitialCanonState();
      return {
        ...baseline,
        studioDrafts: structuredClone(prev.studioDrafts),
        revisions: structuredClone(prev.revisions),
        backups: [preservedSnapshot, ...prev.backups].slice(0, 30),
      };
    });
  };

  const sendCharacterToPixel = (c: CharacterRecord) => {
    setLegacyWs((ws) => ({
      ...ws,
      pixel: { ...ws.pixel, name: c.name, subtitle: `${c.calling} · ${c.pigment}` },
    }));
    navigate('pixel');
  };

  const sendCharacterToMini = (c: CharacterRecord) => {
    setLegacyWs((ws) => ({ ...ws, mini: { ...ws.mini, name: c.name } }));
    navigate('miniature');
  };

  const ensureWikiNote = (title: string, category: WikiNote['category'] = 'Location', body?: string) => {
    setLegacyWs((ws) => {
      const existing = ws.wikiNotes.find((n) => n.title.toLowerCase() === title.toLowerCase());
      if (existing) return { ...ws, activeWikiNoteId: existing.id };
      const created: WikiNote = {
        id: makeId('note'),
        title,
        category,
        tags: ['studio-only'],
        updatedAt: new Date().toISOString().slice(0, 10),
        content: body || `Studio-only draft note for **${title}**.`,
      };
      return { ...ws, wikiNotes: [created, ...ws.wikiNotes], activeWikiNoteId: created.id };
    });
    navigate('wiki');
  };

  const isDeferredTool = DEFERRED_NAV.some((d) => d.id === route);
  const isFullViewportTool =
    route === 'canon' ||
    route === 'maps' ||
    route === 'miniature' ||
    route === 'rulebook' ||
    route === 'wiki';

  const renderSidebarContent = () => (
    <>
      <div className="px-5 py-5 border-b border-hairline">
        <button
          onClick={() => navigate('overview')}
          className="text-left font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap"
        >
          Wet Paint Studio
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          <div className="px-2.5 text-[11px] font-medium text-graphite/80">
            Phase 1 · Canon & Exchange
          </div>
          {PHASE1_NAV.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-cobalt-soft text-cobalt-deep'
                    : 'text-graphite hover:bg-well hover:text-ink'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1 pt-2 border-t border-hairline">
          <div className="px-2.5 text-[11px] font-medium text-graphite/80">
            Deferred · Studio-Only Previews
          </div>
          {DEFERRED_NAV.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-well text-ink'
                    : 'text-graphite/80 hover:bg-well hover:text-ink'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className="px-4 py-3 border-t border-hairline text-[11px] font-mono-tabular text-graphite space-y-0.5">
        <div>Commit {canonState.baseCommitSha.slice(0, 8)}</div>
        <div>Game v{canonState.gameVersion} · {storageBackend}</div>
      </div>
    </>
  );

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden md:flex flex-col w-[248px] shrink-0 border-r border-hairline bg-surface">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="no-print fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/35" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative w-[264px] max-w-[82vw] bg-surface h-full flex flex-col shadow-xl">
            <button
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
              className="absolute top-4 right-4 p-1.5 text-graphite hover:text-ink"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Stage */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <header className="no-print h-13 shrink-0 border-b border-hairline bg-surface px-4 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="md:hidden p-1.5 text-graphite hover:text-ink rounded"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-graphite flex items-center gap-2 truncate">
              <button
                onClick={() => navigate('overview')}
                className="hover:text-ink whitespace-nowrap shrink-0"
              >
                Wet Paint Studio
              </button>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-ink truncate">
                {ROUTE_TITLES[route] || route}
              </span>
            </div>
          </div>

          <button
            onClick={() => navigate('gamepack')}
            className="px-3 py-1.5 text-xs font-medium bg-cobalt text-white rounded-md hover:bg-cobalt-deep transition-colors whitespace-nowrap shrink-0"
          >
            Game Pack
          </button>
        </header>

        {isDeferredTool && (
          <div className="no-print border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Studio-Only Preview (Frozen):</strong> This v1 prototype is isolated from WET-PAINT runtime canon. Phase 1 focuses on Canon Browser, Game Pack Exchange, Validation, and Revision History.
            </span>
            <button
              onClick={() => navigate('canon')}
              className="underline font-medium whitespace-nowrap"
            >
              Open Canon Browser
            </button>
          </div>
        )}

        <main
          className={`flex-1 min-h-0 ${
            isFullViewportTool ? 'overflow-hidden' : 'overflow-y-auto'
          }`}
        >
          {!isPinnedCanonCurrent && (
            <div className="mx-auto mt-5 max-w-[1100px] rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
              <div>
                <strong>Stored canon does not match the pinned game source.</strong>
                <span className="block mt-1">Current workspace: {String(canonState.baseCommitSha).slice(0, 12)} · Studio pin: {PINNED_COMMIT_SHA.slice(0, 12)}. Canon browsing and Game Pack exchange are locked until the workspace is re-pinned. Export a full backup first if you need to preserve this old snapshot.</span>
              </div>
              <button onClick={() => navigate('revisions')} className="shrink-0 rounded border border-amber-500 px-3 py-1.5 font-medium hover:bg-amber-100">
                Review backup & reset
              </button>
            </div>
          )}
          {route === 'overview' && (
            <CanonOverview
              canonState={canonState}
              storageBackend={storageBackend}
              onNavigate={navigate}
              onOpenLegacyTool={(id) => navigate(id as StudioToolId)}
            />
          )}

          {route === 'canon' && isPinnedCanonCurrent && <CanonBrowser canonState={canonState} />}
          {route === 'canon' && !isPinnedCanonCurrent && (
            <div className="mx-auto max-w-[1100px] px-6 py-8 text-sm text-graphite">
              Canon Browser is unavailable until the stored workspace is re-pinned to the active game source.
            </div>
          )}

          {route === 'gamepack' && isPinnedCanonCurrent && (
            <GamePackHub
              canonState={canonState}
              onApplyOperations={handleApplyOperations}
            />
          )}
          {route === 'gamepack' && !isPinnedCanonCurrent && (
            <div className="mx-auto max-w-[1100px] px-6 py-8 text-sm text-graphite">
              Game Pack export and imports are blocked for this stale workspace. Export a full backup from Revision History, then use Reset to Pin.
            </div>
          )}

          {route === 'revisions' && (
            <RevisionHistoryView
              canonState={canonState}
              storageBackend={storageBackend}
              onRestoreBackup={handleRestoreBackup}
              onImportFullBackup={(next, archiveExportedAt) =>
                setCanonState((prev) =>
                  applyImportedBackupWithSafetySnapshot(
                    prev,
                    next,
                    makeId('bk'),
                    archiveExportedAt
                  )
                )
              }
              onResetToBaseline={handleResetToPinnedBaseline}
            />
          )}

          {/* Frozen v1 Studio-Only Previews */}
          {route === 'maps' && (
            <MapStudio
              maps={legacyWs.maps}
              activeMapId={legacyWs.activeMapId}
              onSelectMap={(id) => setLegacyWs((ws) => ({ ...ws, activeMapId: id }))}
              onUpdateMap={(next: MapDocument) =>
                setLegacyWs((ws) => ({ ...ws, maps: ws.maps.map((m) => (m.id === next.id ? next : m)) }))
              }
              onAddMap={(doc) =>
                setLegacyWs((ws) => ({ ...ws, maps: [...ws.maps, doc], activeMapId: doc.id }))
              }
              onDeleteMap={(id) =>
                setLegacyWs((ws) => {
                  const rest = ws.maps.filter((m) => m.id !== id);
                  return rest.length ? { ...ws, maps: rest, activeMapId: rest[0].id } : ws;
                })
              }
            />
          )}

          {route === 'dice' && (
            <DiceLab
              script={legacyWs.diceScript}
              history={legacyWs.diceHistory}
              onUpdateScript={(diceScript) => setLegacyWs((ws) => ({ ...ws, diceScript }))}
              onAddRoll={(entry) =>
                setLegacyWs((ws) => ({ ...ws, diceHistory: [entry, ...ws.diceHistory].slice(0, 30) }))
              }
              onClearHistory={() => setLegacyWs((ws) => ({ ...ws, diceHistory: [] }))}
            />
          )}

          {route === 'encounters' && (
            <EncounterBuilder
              system={legacyWs.system}
              bestiary={legacyWs.bestiary}
              partySize={legacyWs.encounter.partySize}
              partyTier={legacyWs.encounter.partyTier}
              slots={legacyWs.encounter.slots}
              onUpdateEncounter={(encounter) => setLegacyWs((ws) => ({ ...ws, encounter }))}
              onAddBestiaryEntry={(entry: BestiaryEntry) =>
                setLegacyWs((ws) => ({ ...ws, bestiary: [entry, ...ws.bestiary] }))
              }
            />
          )}

          {route === 'characters' && (
            <CharacterStudio
              system={legacyWs.system}
              characters={legacyWs.characters}
              activeCharacterId={legacyWs.activeCharacterId}
              onSelectCharacter={(id) => setLegacyWs((ws) => ({ ...ws, activeCharacterId: id }))}
              onUpdateCharacter={(next) =>
                setLegacyWs((ws) => ({
                  ...ws,
                  characters: ws.characters.map((c) => (c.id === next.id ? next : c)),
                }))
              }
              onAddCharacters={(list) =>
                setLegacyWs((ws) => ({
                  ...ws,
                  characters: [...list, ...ws.characters],
                  activeCharacterId: list[0]?.id || ws.activeCharacterId,
                }))
              }
              onDeleteCharacter={(id) =>
                setLegacyWs((ws) => {
                  const rest = ws.characters.filter((c) => c.id !== id);
                  return rest.length ? { ...ws, characters: rest, activeCharacterId: rest[0].id } : ws;
                })
              }
              onSendToPixel={sendCharacterToPixel}
              onSendToMini={sendCharacterToMini}
              onSendToWiki={(c) => ensureWikiNote(c.name, 'Character')}
            />
          )}

          {route === 'miniature' && (
            <MiniatureStudio
              mini={legacyWs.mini}
              onUpdateMini={(mini) => setLegacyWs((ws) => ({ ...ws, mini }))}
            />
          )}

          {route === 'pixel' && (
            <PixelCardStudio
              pixel={legacyWs.pixel}
              onUpdatePixel={(pixel) => setLegacyWs((ws) => ({ ...ws, pixel }))}
            />
          )}

          {route === 'rulebook' && (
            <RulebookPress
              docs={legacyWs.rulebooks}
              activeDocId={legacyWs.activeRulebookId}
              onSelectDoc={(id) => setLegacyWs((ws) => ({ ...ws, activeRulebookId: id }))}
              onUpdateDoc={(next: RulebookDoc) =>
                setLegacyWs((ws) => ({
                  ...ws,
                  rulebooks: ws.rulebooks.map((d) => (d.id === next.id ? next : d)),
                }))
              }
              onAddDoc={(doc) =>
                setLegacyWs((ws) => ({
                  ...ws,
                  rulebooks: [...ws.rulebooks, doc],
                  activeRulebookId: doc.id,
                }))
              }
              onDeleteDoc={(id) =>
                setLegacyWs((ws) => {
                  const rest = ws.rulebooks.filter((d) => d.id !== id);
                  return rest.length ? { ...ws, rulebooks: rest, activeRulebookId: rest[0].id } : ws;
                })
              }
            />
          )}

          {route === 'wiki' && (
            <CampaignWiki
              notes={legacyWs.wikiNotes}
              activeNoteId={legacyWs.activeWikiNoteId}
              timeline={legacyWs.timeline}
              onSelectNote={(id) => setLegacyWs((ws) => ({ ...ws, activeWikiNoteId: id }))}
              onUpdateNote={(next: WikiNote) =>
                setLegacyWs((ws) => ({
                  ...ws,
                  wikiNotes: ws.wikiNotes.map((n) => (n.id === next.id ? next : n)),
                }))
              }
              onAddNote={(note) =>
                setLegacyWs((ws) => ({
                  ...ws,
                  wikiNotes: [note, ...ws.wikiNotes],
                  activeWikiNoteId: note.id,
                }))
              }
              onDeleteNote={(id) =>
                setLegacyWs((ws) => {
                  const rest = ws.wikiNotes.filter((n) => n.id !== id);
                  return rest.length ? { ...ws, wikiNotes: rest, activeWikiNoteId: rest[0].id } : ws;
                })
              }
              onUpdateTimeline={(timeline) => setLegacyWs((ws) => ({ ...ws, timeline }))}
            />
          )}

          {route === 'names' && (
            <NameForge
              savedNames={legacyWs.savedNames}
              onToggleSave={(name) =>
                setLegacyWs((ws) => ({
                  ...ws,
                  savedNames: ws.savedNames.includes(name)
                    ? ws.savedNames.filter((x) => x !== name)
                    : [name, ...ws.savedNames],
                }))
              }
              onSendToWiki={(title) => ensureWikiNote(title, 'Location')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
