import type {
  AcademySettings,
  StudyNote,
  TopAchiever,
} from '../types/academy';

export interface MasterDevSession {
  uid: string;
  email: string;
  displayName: string;
  isAdmin: true;
  createdAtMs: number;
}

export interface LocalAcademyState {
  notes: StudyNote[];
  deletedNoteIds: string[];
  achievers: TopAchiever[];
  deletedAchieverIds: string[];
  settings: AcademySettings | null;
}

const MASTER_SESSION_KEY = 'isa_master_dev_session_v1';
const DB_NAME = 'iqbal_science_academy_store';
const DB_VERSION = 1;
const STATE_STORE = 'state';
const BLOB_STORE = 'blobs';
const STATE_KEY = 'academy_overlay_v1';

const EMPTY_LOCAL_STATE: LocalAcademyState = {
  notes: [],
  deletedNoteIds: [],
  achievers: [],
  deletedAchieverIds: [],
  settings: null,
};

const listeners = new Set<() => void>();

export function subscribeLocalStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function getMasterDevSession(): MasterDevSession | null {
  try {
    const raw = localStorage.getItem(MASTER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MasterDevSession;
    if (parsed && parsed.uid && parsed.email) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function setMasterDevSession(session: MasterDevSession | null): void {
  try {
    if (session) {
      localStorage.setItem(MASTER_SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(MASTER_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  notifyListeners();
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STATE_STORE)) {
        db.createObjectStore(STATE_STORE);
      }
      if (!db.objectStoreNames.contains(BLOB_STORE)) {
        db.createObjectStore(BLOB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IDB open failed'));
  });
}

export async function loadLocalState(): Promise<LocalAcademyState> {
  try {
    const db = await openDatabase();
    return await new Promise<LocalAcademyState>((resolve) => {
      const tx = db.transaction(STATE_STORE, 'readonly');
      const req = tx.objectStore(STATE_STORE).get(STATE_KEY);
      req.onsuccess = () => {
        const val = req.result as Partial<LocalAcademyState> | undefined;
        resolve({
          notes: Array.isArray(val?.notes) ? val.notes : [],
          deletedNoteIds: Array.isArray(val?.deletedNoteIds)
            ? val.deletedNoteIds
            : [],
          achievers: Array.isArray(val?.achievers) ? val.achievers : [],
          deletedAchieverIds: Array.isArray(val?.deletedAchieverIds)
            ? val.deletedAchieverIds
            : [],
          settings: val?.settings ?? null,
        });
      };
      req.onerror = () => resolve({ ...EMPTY_LOCAL_STATE });
    });
  } catch {
    try {
      const fallback = localStorage.getItem(STATE_KEY);
      if (!fallback) return { ...EMPTY_LOCAL_STATE };
      return { ...EMPTY_LOCAL_STATE, ...JSON.parse(fallback) };
    } catch {
      return { ...EMPTY_LOCAL_STATE };
    }
  }
}

async function persistLocalState(next: LocalAcademyState): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STATE_STORE, 'readwrite');
      tx.objectStore(STATE_STORE).put(next, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  notifyListeners();
}

export async function saveLocalNote(note: StudyNote): Promise<void> {
  const current = await loadLocalState();
  const filtered = current.notes.filter((n) => n.id !== note.id);
  const deletedNoteIds = current.deletedNoteIds.filter((id) => id !== note.id);
  await persistLocalState({
    ...current,
    notes: [note, ...filtered],
    deletedNoteIds,
  });
}

export async function removeLocalNote(noteId: string): Promise<void> {
  const current = await loadLocalState();
  const deletedNoteIds = current.deletedNoteIds.includes(noteId)
    ? current.deletedNoteIds
    : [...current.deletedNoteIds, noteId];
  await persistLocalState({
    ...current,
    notes: current.notes.filter((n) => n.id !== noteId),
    deletedNoteIds,
  });
}

export async function saveLocalAchiever(achiever: TopAchiever): Promise<void> {
  const current = await loadLocalState();
  const filtered = current.achievers.filter((a) => a.id !== achiever.id);
  const deletedAchieverIds = current.deletedAchieverIds.filter(
    (id) => id !== achiever.id,
  );
  await persistLocalState({
    ...current,
    achievers: [...filtered, achiever].sort((a, b) => a.sortOrder - b.sortOrder),
    deletedAchieverIds,
  });
}

export async function removeLocalAchiever(achieverId: string): Promise<void> {
  const current = await loadLocalState();
  const deletedAchieverIds = current.deletedAchieverIds.includes(achieverId)
    ? current.deletedAchieverIds
    : [...current.deletedAchieverIds, achieverId];
  await persistLocalState({
    ...current,
    achievers: current.achievers.filter((a) => a.id !== achieverId),
    deletedAchieverIds,
  });
}

export async function saveLocalSettings(
  settings: AcademySettings,
): Promise<void> {
  const current = await loadLocalState();
  await persistLocalState({
    ...current,
    settings,
  });
}

export async function saveLocalBlob(
  blobId: string,
  dataUrl: string,
): Promise<string> {
  const localUri = `isa-local://${blobId}`;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE, 'readwrite');
      tx.objectStore(BLOB_STORE).put(dataUrl, blobId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return localUri;
  } catch {
    return dataUrl;
  }
}

export async function getLocalBlob(uriOrId: string): Promise<string | null> {
  const blobId = uriOrId.startsWith('isa-local://')
    ? uriOrId.slice('isa-local://'.length)
    : uriOrId;
  try {
    const db = await openDatabase();
    return await new Promise<string | null>((resolve) => {
      const tx = db.transaction(BLOB_STORE, 'readonly');
      const req = tx.objectStore(BLOB_STORE).get(blobId);
      req.onsuccess = () =>
        resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}
