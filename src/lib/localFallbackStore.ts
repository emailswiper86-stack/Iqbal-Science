import type {
  AcademicProgram,
  AcademySettings,
  AdmissionFaq,
  BoardResultEntry,
  CampusFacility,
  CampusGalleryItem,
  EntrySpotlight,
  PublicFacultyMember,
  StudentTestimonial,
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
  programs: AcademicProgram[];
  deletedProgramIds: string[];
  faculty: PublicFacultyMember[];
  deletedFacultyIds: string[];
  campusGallery: CampusGalleryItem[];
  deletedGalleryIds: string[];
  facilities: CampusFacility[];
  deletedFacilityIds: string[];
  boardResults: BoardResultEntry[];
  deletedBoardResultIds: string[];
  entrySpotlights: EntrySpotlight[];
  deletedSpotlightIds: string[];
  testimonials: StudentTestimonial[];
  deletedTestimonialIds: string[];
  faqs: AdmissionFaq[];
  deletedFaqIds: string[];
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
  programs: [],
  deletedProgramIds: [],
  faculty: [],
  deletedFacultyIds: [],
  campusGallery: [],
  deletedGalleryIds: [],
  facilities: [],
  deletedFacilityIds: [],
  boardResults: [],
  deletedBoardResultIds: [],
  entrySpotlights: [],
  deletedSpotlightIds: [],
  testimonials: [],
  deletedTestimonialIds: [],
  faqs: [],
  deletedFaqIds: [],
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

function normalizeLocalState(
  val: Partial<LocalAcademyState> | undefined,
): LocalAcademyState {
  return {
    notes: Array.isArray(val?.notes) ? val.notes : [],
    deletedNoteIds: Array.isArray(val?.deletedNoteIds) ? val.deletedNoteIds : [],
    achievers: Array.isArray(val?.achievers) ? val.achievers : [],
    deletedAchieverIds: Array.isArray(val?.deletedAchieverIds)
      ? val.deletedAchieverIds
      : [],
    programs: Array.isArray(val?.programs) ? val.programs : [],
    deletedProgramIds: Array.isArray(val?.deletedProgramIds)
      ? val.deletedProgramIds
      : [],
    faculty: Array.isArray(val?.faculty) ? val.faculty : [],
    deletedFacultyIds: Array.isArray(val?.deletedFacultyIds)
      ? val.deletedFacultyIds
      : [],
    campusGallery: Array.isArray(val?.campusGallery) ? val.campusGallery : [],
    deletedGalleryIds: Array.isArray(val?.deletedGalleryIds)
      ? val.deletedGalleryIds
      : [],
    facilities: Array.isArray(val?.facilities) ? val.facilities : [],
    deletedFacilityIds: Array.isArray(val?.deletedFacilityIds)
      ? val.deletedFacilityIds
      : [],
    boardResults: Array.isArray(val?.boardResults) ? val.boardResults : [],
    deletedBoardResultIds: Array.isArray(val?.deletedBoardResultIds)
      ? val.deletedBoardResultIds
      : [],
    entrySpotlights: Array.isArray(val?.entrySpotlights)
      ? val.entrySpotlights
      : [],
    deletedSpotlightIds: Array.isArray(val?.deletedSpotlightIds)
      ? val.deletedSpotlightIds
      : [],
    testimonials: Array.isArray(val?.testimonials) ? val.testimonials : [],
    deletedTestimonialIds: Array.isArray(val?.deletedTestimonialIds)
      ? val.deletedTestimonialIds
      : [],
    faqs: Array.isArray(val?.faqs) ? val.faqs : [],
    deletedFaqIds: Array.isArray(val?.deletedFaqIds) ? val.deletedFaqIds : [],
    settings: val?.settings ?? null,
  };
}

export async function loadLocalState(): Promise<LocalAcademyState> {
  try {
    const db = await openDatabase();
    return await new Promise<LocalAcademyState>((resolve) => {
      const tx = db.transaction(STATE_STORE, 'readonly');
      const req = tx.objectStore(STATE_STORE).get(STATE_KEY);
      req.onsuccess = () =>
        resolve(normalizeLocalState(req.result as Partial<LocalAcademyState>));
      req.onerror = () => resolve({ ...EMPTY_LOCAL_STATE });
    });
  } catch {
    try {
      const fallback = localStorage.getItem(STATE_KEY);
      if (!fallback) return { ...EMPTY_LOCAL_STATE };
      return normalizeLocalState(JSON.parse(fallback) as Partial<LocalAcademyState>);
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

export async function saveLocalFacultyProfile(
  member: PublicFacultyMember,
): Promise<void> {
  const current = await loadLocalState();
  const filtered = current.faculty.filter((f) => f.id !== member.id);
  const deletedFacultyIds = current.deletedFacultyIds.filter(
    (id) => id !== member.id,
  );
  await persistLocalState({
    ...current,
    faculty: [...filtered, member].sort((a, b) => a.sortOrder - b.sortOrder),
    deletedFacultyIds,
  });
}

export async function removeLocalFacultyProfile(facultyId: string): Promise<void> {
  const current = await loadLocalState();
  const deletedFacultyIds = current.deletedFacultyIds.includes(facultyId)
    ? current.deletedFacultyIds
    : [...current.deletedFacultyIds, facultyId];
  await persistLocalState({
    ...current,
    faculty: current.faculty.filter((f) => f.id !== facultyId),
    deletedFacultyIds,
  });
}

export async function saveLocalBoardResult(
  entry: BoardResultEntry,
): Promise<void> {
  const current = await loadLocalState();
  const filtered = current.boardResults.filter((r) => r.id !== entry.id);
  const deletedBoardResultIds = current.deletedBoardResultIds.filter(
    (id) => id !== entry.id,
  );
  await persistLocalState({
    ...current,
    boardResults: [...filtered, entry].sort((a, b) => a.sortOrder - b.sortOrder),
    deletedBoardResultIds,
  });
}

export async function removeLocalBoardResult(resultId: string): Promise<void> {
  const current = await loadLocalState();
  const deletedBoardResultIds = current.deletedBoardResultIds.includes(resultId)
    ? current.deletedBoardResultIds
    : [...current.deletedBoardResultIds, resultId];
  await persistLocalState({
    ...current,
    boardResults: current.boardResults.filter((r) => r.id !== resultId),
    deletedBoardResultIds,
  });
}

export async function saveLocalTestimonial(
  item: StudentTestimonial,
): Promise<void> {
  const current = await loadLocalState();
  const filtered = current.testimonials.filter((t) => t.id !== item.id);
  const deletedTestimonialIds = current.deletedTestimonialIds.filter(
    (id) => id !== item.id,
  );
  await persistLocalState({
    ...current,
    testimonials: [...filtered, item].sort((a, b) => a.sortOrder - b.sortOrder),
    deletedTestimonialIds,
  });
}

export async function removeLocalTestimonial(
  testimonialId: string,
): Promise<void> {
  const current = await loadLocalState();
  const deletedTestimonialIds = current.deletedTestimonialIds.includes(
    testimonialId,
  )
    ? current.deletedTestimonialIds
    : [...current.deletedTestimonialIds, testimonialId];
  await persistLocalState({
    ...current,
    testimonials: current.testimonials.filter((t) => t.id !== testimonialId),
    deletedTestimonialIds,
  });
}

export async function saveLocalFaq(faq: AdmissionFaq): Promise<void> {
  const current = await loadLocalState();
  const filtered = current.faqs.filter((f) => f.id !== faq.id);
  const deletedFaqIds = current.deletedFaqIds.filter((id) => id !== faq.id);
  await persistLocalState({
    ...current,
    faqs: [...filtered, faq].sort((a, b) => a.sortOrder - b.sortOrder),
    deletedFaqIds,
  });
}

export async function removeLocalFaq(faqId: string): Promise<void> {
  const current = await loadLocalState();
  const deletedFaqIds = current.deletedFaqIds.includes(faqId)
    ? current.deletedFaqIds
    : [...current.deletedFaqIds, faqId];
  await persistLocalState({
    ...current,
    faqs: current.faqs.filter((f) => f.id !== faqId),
    deletedFaqIds,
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

export async function saveLocalProgram(program: AcademicProgram): Promise<void> {
  const current = await loadLocalState();
  const filtered = current.programs.filter((p) => p.id !== program.id);
  const deletedProgramIds = current.deletedProgramIds.filter(
    (id) => id !== program.id,
  );
  await persistLocalState({
    ...current,
    programs: [...filtered, program].sort((a, b) => a.sortOrder - b.sortOrder),
    deletedProgramIds,
  });
}

export async function removeLocalProgram(programId: string): Promise<void> {
  const current = await loadLocalState();
  const deletedProgramIds = current.deletedProgramIds.includes(programId)
    ? current.deletedProgramIds
    : [...current.deletedProgramIds, programId];
  await persistLocalState({
    ...current,
    programs: current.programs.filter((p) => p.id !== programId),
    deletedProgramIds,
  });
}

export async function saveLocalCampusGalleryItem(
  item: CampusGalleryItem,
): Promise<void> {
  const current = await loadLocalState();
  const filtered = current.campusGallery.filter((g) => g.id !== item.id);
  const deletedGalleryIds = current.deletedGalleryIds.filter(
    (id) => id !== item.id,
  );
  await persistLocalState({
    ...current,
    campusGallery: [...filtered, item].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
    ),
    deletedGalleryIds,
  });
}

export async function removeLocalCampusGalleryItem(
  itemId: string,
): Promise<void> {
  const current = await loadLocalState();
  const deletedGalleryIds = current.deletedGalleryIds.includes(itemId)
    ? current.deletedGalleryIds
    : [...current.deletedGalleryIds, itemId];
  await persistLocalState({
    ...current,
    campusGallery: current.campusGallery.filter((g) => g.id !== itemId),
    deletedGalleryIds,
  });
}

export async function saveLocalFacility(item: CampusFacility): Promise<void> {
  const current = await loadLocalState();
  const filtered = current.facilities.filter((f) => f.id !== item.id);
  const deletedFacilityIds = current.deletedFacilityIds.filter(
    (id) => id !== item.id,
  );
  await persistLocalState({
    ...current,
    facilities: [...filtered, item].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
    ),
    deletedFacilityIds,
  });
}

export async function removeLocalFacility(facilityId: string): Promise<void> {
  const current = await loadLocalState();
  const deletedFacilityIds = current.deletedFacilityIds.includes(facilityId)
    ? current.deletedFacilityIds
    : [...current.deletedFacilityIds, facilityId];
  await persistLocalState({
    ...current,
    facilities: current.facilities.filter((f) => f.id !== facilityId),
    deletedFacilityIds,
  });
}

export async function saveLocalEntrySpotlight(
  item: EntrySpotlight,
): Promise<void> {
  const current = await loadLocalState();
  const filtered = current.entrySpotlights.filter((s) => s.id !== item.id);
  const deletedSpotlightIds = current.deletedSpotlightIds.filter(
    (id) => id !== item.id,
  );
  await persistLocalState({
    ...current,
    entrySpotlights: [...filtered, item].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    ),
    deletedSpotlightIds,
  });
}

export async function removeLocalEntrySpotlight(
  spotlightId: string,
): Promise<void> {
  const current = await loadLocalState();
  const deletedSpotlightIds = current.deletedSpotlightIds.includes(spotlightId)
    ? current.deletedSpotlightIds
    : [...current.deletedSpotlightIds, spotlightId];
  await persistLocalState({
    ...current,
    entrySpotlights: current.entrySpotlights.filter((s) => s.id !== spotlightId),
    deletedSpotlightIds,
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
