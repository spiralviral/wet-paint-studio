import {
  GAME_PACK_SCHEMA_VERSION,
  PINNED_COMMIT_SHA,
  PINNED_GAME_VERSION,
  PINNED_REPO_NAME,
  type BackupRecord,
  type FullBackupArchive,
  type SourceFileHash,
  type StudioCanonState,
} from '../types/studioCanon';
import { createPinnedCanonSnapshot, PINNED_SOURCE_FILES } from '../data/canonSnapshot';
import { COMMIT_SHA_RE, containsForbiddenKey, SHA256_HEX_RE } from './gamePackEngine';

const DB_NAME = 'wet_paint_studio_db';
const DB_VERSION = 1;
const STORE_STATE = 'workspace';
const STATE_KEY = 'current_state_v1';
const FALLBACK_LS_KEY = 'wet_paint_studio_canon_fallback_v1';

const REQUIRED_ARRAY_COLLECTIONS = [
  'traits',
  'skills',
  'scars',
  'itemsAndLies',
  'relics',
  'canvases',
  'rumours',
  'thirtiethClues',
  'companions',
  'characters',
  'cityLocations',
  'chapters',
  'encounters',
  'endings',
  'replayModes',
] as const;

function parseSemverMajor(v: string): number | null {
  const m = String(v).trim().match(/^(\d+)\.(\d+)\.(\d+)$/);
  return m ? parseInt(m[1], 10) : null;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/**
 * Seamlessly upgrades legacy persisted states created when sourceFiles held 12-char prefixes
 * without altering user revisions or backups.
 */
function normalizeLoadedSourceFiles(state: StudioCanonState): StudioCanonState {
  if (state.baseCommitSha !== PINNED_COMMIT_SHA) return state;
  const hasShortHash =
    !Array.isArray(state.sourceFiles) ||
    state.sourceFiles.length !== PINNED_SOURCE_FILES.length ||
    state.sourceFiles.some((f) => typeof f.sha256 !== 'string' || !SHA256_HEX_RE.test(f.sha256));
  if (!hasShortHash) return state;
  return {
    ...state,
    sourceFiles: PINNED_SOURCE_FILES.map((f) => ({ ...f })),
  };
}

export function hasCurrentPinnedSourceManifest(sourceFiles: unknown): boolean {
  if (!Array.isArray(sourceFiles) || sourceFiles.length !== PINNED_SOURCE_FILES.length) return false;
  return sourceFiles.every((value, index) => {
    if (!isPlainObject(value)) return false;
    const expected = PINNED_SOURCE_FILES[index];
    return (
      value.path === expected.path &&
      value.sha256 === expected.sha256 &&
      value.byteLength === expected.byteLength &&
      value.domain === expected.domain
    );
  });
}

export function createInitialCanonState(): StudioCanonState {
  return {
    baseCommitSha: PINNED_COMMIT_SHA,
    gameVersion: PINNED_GAME_VERSION,
    canon: createPinnedCanonSnapshot(),
    studioDrafts: {
      note: 'Studio-only provisional drafts. Never conflated with WET-PAINT runtime canon.',
      items: [],
    },
    sourceFiles: PINNED_SOURCE_FILES.map((f) => ({ ...f })),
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
        return { state: normalizeLoadedSourceFiles(data), storageBackend: 'indexeddb' };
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
        return { state: normalizeLoadedSourceFiles(parsed), storageBackend: 'localstorage' };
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
    repo: PINNED_REPO_NAME,
    exportedAt: new Date().toISOString(),
    state: structuredClone(state),
  };
}

export function parseBackupArchive(raw: string): {
  archive: FullBackupArchive | null;
  error: string | null;
} {
  try {
    const parsed: unknown = JSON.parse(raw);
    const unsafeKey = containsForbiddenKey(parsed);
    if (unsafeKey) {
      return {
        archive: null,
        error: `Backup archive rejected: unsafe key "${unsafeKey}" detected.`,
      };
    }
    if (!isPlainObject(parsed)) {
      return { archive: null, error: 'Backup archive root must be a JSON object.' };
    }
    if (parsed.archiveKind !== 'wet_paint_studio_backup') {
      return { archive: null, error: 'File is not a Wet Paint Studio backup archive.' };
    }

    const expectedMajor = parseSemverMajor(GAME_PACK_SCHEMA_VERSION);
    const actualMajor =
      typeof parsed.schemaVersion === 'string' ? parseSemverMajor(parsed.schemaVersion) : null;
    if (actualMajor === null || actualMajor !== expectedMajor) {
      return {
        archive: null,
        error: `Incompatible backup schemaVersion "${String(parsed.schemaVersion)}". Expected major version ${expectedMajor}.x.x.`,
      };
    }

    if (parsed.repo !== PINNED_REPO_NAME) {
      return {
        archive: null,
        error: `Backup repository mismatch: expected "${PINNED_REPO_NAME}", got "${String(parsed.repo)}".`,
      };
    }

    const st = parsed.state;
    if (!isPlainObject(st)) {
      return { archive: null, error: 'Backup archive is missing workspace state.' };
    }

    if (typeof st.baseCommitSha !== 'string' || !COMMIT_SHA_RE.test(st.baseCommitSha)) {
      return {
        archive: null,
        error: 'Backup archive has a missing or invalid baseCommitSha (expected 40-char lowercase hex).',
      };
    }

    if (typeof st.gameVersion !== 'number' || !Number.isInteger(st.gameVersion) || st.gameVersion < 1) {
      return {
        archive: null,
        error: 'Backup archive has a missing or invalid gameVersion.',
      };
    }

    if (st.baseCommitSha !== PINNED_COMMIT_SHA) {
      return {
        archive: null,
        error: `Stale backup baseline rejected: archive targets ${String(st.baseCommitSha)}, while Studio is pinned to ${PINNED_COMMIT_SHA}. Export it for reference; do not restore across source revisions.`,
      };
    }

    if (st.gameVersion !== PINNED_GAME_VERSION) {
      return {
        archive: null,
        error: `Backup game version mismatch: expected ${PINNED_GAME_VERSION}, got ${String(st.gameVersion)}.`,
      };
    }

    const canon = st.canon;
    if (!isPlainObject(canon) || !isPlainObject(canon.rules)) {
      return { archive: null, error: 'Backup archive is missing valid canon rules.' };
    }

    if (canon.rules.repo !== PINNED_REPO_NAME) {
      return {
        archive: null,
        error: `Backup canon repository mismatch: expected "${PINNED_REPO_NAME}", got "${String(canon.rules.repo)}".`,
      };
    }

    for (const key of REQUIRED_ARRAY_COLLECTIONS) {
      const col = canon[key];
      if (!Array.isArray(col)) {
        return {
          archive: null,
          error: `Backup archive is missing required canon collection "${key}".`,
        };
      }
      const badRecord = col.find((item) => !isPlainObject(item) || typeof item.id !== 'string' || !item.id.trim());
      if (badRecord) {
        return {
          archive: null,
          error: `Backup archive contains a malformed record inside "${key}" (missing string id).`,
        };
      }
    }

    if (!Array.isArray(st.sourceFiles) || !Array.isArray(st.revisions) || !Array.isArray(st.backups)) {
      return {
        archive: null,
        error: 'Backup archive is missing required sourceFiles, revisions, or backups arrays.',
      };
    }

    if (!isPlainObject(st.studioDrafts) || !Array.isArray(st.studioDrafts.items)) {
      return {
        archive: null,
        error: 'Backup archive is missing valid studioDrafts metadata.',
      };
    }

    const normalizedState = normalizeLoadedSourceFiles(st as unknown as StudioCanonState);
    if (!hasCurrentPinnedSourceManifest(normalizedState.sourceFiles)) {
      return {
        archive: null,
        error: 'Backup source file manifest does not match the exact pinned 28-file source snapshot.',
      };
    }

    const archive: FullBackupArchive = {
      archiveKind: 'wet_paint_studio_backup',
      schemaVersion: String(parsed.schemaVersion),
      repo: PINNED_REPO_NAME,
      exportedAt:
        typeof parsed.exportedAt === 'string' && parsed.exportedAt
          ? parsed.exportedAt
          : new Date().toISOString(),
      state: structuredClone(normalizedState),
    };
    return { archive, error: null };
  } catch (e) {
    return {
      archive: null,
      error: e instanceof Error ? `Invalid backup JSON: ${e.message}` : 'Invalid backup JSON.',
    };
  }
}

/**
 * Replaces the active workspace with an imported full backup while ALWAYS creating
 * a pre-import safety snapshot of the previous workspace in `backups`.
 */
export function applyImportedBackupWithSafetySnapshot(
  prev: StudioCanonState,
  imported: StudioCanonState,
  safetyBackupId: string,
  archiveExportedAt?: string
): StudioCanonState {
  const safetyBackup: BackupRecord = {
    id: safetyBackupId,
    createdAt: new Date().toISOString(),
    reason: `Pre-import safety snapshot (before restoring archive ${archiveExportedAt ? archiveExportedAt.slice(0, 19) : 'upload'})`,
    commitSha: prev.baseCommitSha,
    gameVersion: prev.gameVersion,
    sourceFiles: structuredClone(prev.sourceFiles),
    canon: structuredClone(prev.canon),
    studioDrafts: structuredClone(prev.studioDrafts),
  };

  const importedBackups = Array.isArray(imported.backups) ? structuredClone(imported.backups) : [];
  return {
    ...structuredClone(imported),
    backups: [safetyBackup, ...importedBackups].slice(0, 30),
    revisions: Array.isArray(imported.revisions) ? structuredClone(imported.revisions) : [],
    lastUpdatedAt: new Date().toISOString(),
  };
}
