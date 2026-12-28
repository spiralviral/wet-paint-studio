import type { StudioWorkspace } from '../types/wetpaint';
import { createDefaultWorkspace } from '../data/defaults';

const STORAGE_KEY = 'wetpaint_studio_workspace_v1';

export function loadWorkspace(): StudioWorkspace {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultWorkspace();
    const parsed = JSON.parse(raw) as Partial<StudioWorkspace>;
    const fallback = createDefaultWorkspace();
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      ...fallback,
      ...parsed,
      system: {
        ...fallback.system,
        ...(parsed.system || {}),
      },
      encounter: {
        ...fallback.encounter,
        ...(parsed.encounter || {}),
      },
      mini: {
        ...fallback.mini,
        ...(parsed.mini || {}),
      },
      pixel: {
        ...fallback.pixel,
        ...(parsed.pixel || {}),
      },
      maps: Array.isArray(parsed.maps) && parsed.maps.length > 0 ? parsed.maps : fallback.maps,
      characters:
        Array.isArray(parsed.characters) && parsed.characters.length > 0
          ? parsed.characters
          : fallback.characters,
      bestiary:
        Array.isArray(parsed.bestiary) && parsed.bestiary.length > 0
          ? parsed.bestiary
          : fallback.bestiary,
      rulebooks:
        Array.isArray(parsed.rulebooks) && parsed.rulebooks.length > 0
          ? parsed.rulebooks
          : fallback.rulebooks,
      wikiNotes:
        Array.isArray(parsed.wikiNotes) && parsed.wikiNotes.length > 0
          ? parsed.wikiNotes
          : fallback.wikiNotes,
      timeline: Array.isArray(parsed.timeline) ? parsed.timeline : fallback.timeline,
      savedNames: Array.isArray(parsed.savedNames) ? parsed.savedNames : fallback.savedNames,
      diceHistory: Array.isArray(parsed.diceHistory) ? parsed.diceHistory : fallback.diceHistory,
    };
  } catch {
    return createDefaultWorkspace();
  }
}

export function saveWorkspace(workspace: StudioWorkspace): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function downloadTextFile(filename: string, content: string, mime = 'application/json'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadDataUrl(filename: string, dataUrl: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}
