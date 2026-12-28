import {
  GAME_PACK_SCHEMA_VERSION,
  PINNED_COMMIT_SHA,
  PINNED_GAME_VERSION,
  type FullBackupArchive,
  type StudioCanonState,
} from '../types/studioCanon';
import { createPinnedCanonSnapshot, PINNED_SOURCE_FILES } from '../data/canonSnapshot';

const DB_NAME = 'wet_paint_studio_db';
const DB_VERSION = 1;
const STORE_STATE = 'workspace';
const STATE_KEY = 'current_state_v1';
const FALLBACK_LS_KEY = 'wet_paint_studio_canon_fallback_v1';

export function createInitialCanonState(): StudioCanonState {
  return {
    baseCommitSha: PINNED_COMMIT_SHA,
    gameVersion: PINNED_GAME_VERSION,
    canon: createPinnedCanonSnapshot(),
    studioDrafts: {
      note: 'Studio-only provisional drafts. Never conflated with WET-PAINT runtime canon.',
      items: [],
    },
    sourceFiles: PINNED_SOURCE_FILES,
    revisions: [],
    backups: [],
    lastUpdatedAt: new Date().toISOString(),
  };
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadCanonStateFromDb(): Promise<{
  state: StudioCanonState;
  storageBackend: 'indexeddb' | 'localstorage';
}> {
  const db = await openDb();
  if (db) {
    try {
      const data = await new Promise<StudioCanonState | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE_STATE, 'readonly');
        const store = tx.objectStore(STORE_STATE);
        const req = store.get(STATE_KEY);
        req.onsuccess = () => resolve(req.result as StudioCanonState | undefined);
        req.onerror = () => reject(req.error);
      });
      db.close();
      if (data && data.canon && Array.isArray(data.sourceFiles)) {
        return { state: data, storageBackend: 'indexeddb' };
      }
    } catch {
      db.close();
    }
  }

  try {
    const raw = window.localStorage.getItem(FALLBACK_LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudioCanonState;
      if (parsed && parsed.canon) {
        return { state: parsed, storageBackend: 'localstorage' };
      }
    }
  } catch {
    // ignore
  }

  const initial = createInitialCanonState();
  await saveCanonStateToDb(initial);
  return { state: initial, storageBackend: db ? 'indexeddb' : 'localstorage' };
}

export async function saveCanonStateToDb(state: StudioCanonState): Promise<void> {
  const db = await openDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_STATE, 'readwrite');
        tx.objectStore(STORE_STATE).put(state, STATE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return;
    } catch {
      db.close();
    }
  }

  try {
    window.localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function buildBackupArchive(state: StudioCanonState): FullBackupArchive {
  return {
    archiveKind: 'wet_paint_studio_backup',
    schemaVersion: GAME_PACK_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    state: structuredClone(state),
  };
}

export function parseBackupArchive(raw: string): {
  archive: FullBackupArchive | null;
  error: string | null;
} {
  try {
    const parsed = JSON.parse(raw) as Partial<FullBackupArchive>;
    if (!parsed || parsed.archiveKind !== 'wet_paint_studio_backup') {
      return { archive: null, error: 'File is not a Wet Paint Studio backup archive.' };
    }
    if (!parsed.state || !parsed.state.canon || !Array.isArray(parsed.state.revisions)) {
      return { archive: null, error: 'Backup archive is missing required workspace fields.' };
    }
    return { archive: parsed as FullBackupArchive, error: null };
  } catch (e) {
    return {
      archive: null,
      error: e instanceof Error ? `Invalid backup JSON: ${e.message}` : 'Invalid backup JSON.',
    };
  }
}
