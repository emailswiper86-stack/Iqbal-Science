import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import {
  getMasterDevSession,
  loadLocalState,
  removeLocalAchiever,
  removeLocalBoardResult,
  removeLocalCampusGalleryItem,
  removeLocalEntrySpotlight,
  removeLocalFacility,
  removeLocalFaq,
  removeLocalFacultyProfile,
  removeLocalNote,
  removeLocalProgram,
  removeLocalTestimonial,
  saveLocalAchiever,
  saveLocalBoardResult,
  saveLocalCampusGalleryItem,
  saveLocalEntrySpotlight,
  saveLocalFacility,
  saveLocalFaq,
  saveLocalFacultyProfile,
  saveLocalNote,
  saveLocalProgram,
  saveLocalSettings,
  saveLocalTestimonial,
  subscribeLocalStore,
  type LocalAcademyState,
} from './localFallbackStore';
import {
  DEFAULT_SETTINGS,
  SEED_ACHIEVERS,
  SEED_BOARD_RESULTS,
  SEED_CAMPUS_GALLERY,
  SEED_ENTRY_SPOTLIGHTS,
  SEED_FACILITIES,
  SEED_FACULTY_PROFILES,
  SEED_FAQS,
  SEED_NOTES,
  SEED_PROGRAMS,
  SEED_TESTIMONIALS,
} from '../data/seedData';
import type {
  AcademicLevel,
  AcademicProgram,
  AcademySettings,
  AdmissionFaq,
  BoardResultEntry,
  CampusFacility,
  CampusGalleryItem,
  EntrySpotlight,
  HeroStatItem,
  NoteAttachment,
  NoteSection,
  PublicFacultyMember,
  StudentTestimonial,
  StudyNote,
  StudyNoteInput,
  TeacherMember,
  TopAchiever,
  TopAchieverInput,
} from '../types/academy';
import {
  validateAchieverInput,
  validateNoteInput,
  validateSettingsInput,
} from '../utils/validation';

const ADMIN_EMAIL = 'flexautomationai@gmail.com';

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
}

export function isBootstrappedAdmin(user: User | null): boolean {
  return Boolean(
    user &&
      user.email?.toLowerCase() === ADMIN_EMAIL &&
      user.emailVerified === true,
  );
}

export async function checkTeacherAuthorization(
  user: User | null,
): Promise<{ isAuthorized: boolean; isAdmin: boolean }> {
  if (!user) {
    const master = getMasterDevSession();
    return master
      ? { isAuthorized: true, isAdmin: true }
      : { isAuthorized: false, isAdmin: false };
  }
  if (isBootstrappedAdmin(user)) {
    return { isAuthorized: true, isAdmin: true };
  }
  try {
    const adminDoc = await getDoc(doc(db, 'admins', user.uid));
    if (adminDoc.exists()) {
      return { isAuthorized: true, isAdmin: true };
    }
    const teacherDoc = await getDoc(doc(db, 'teachers', user.uid));
    return { isAuthorized: teacherDoc.exists(), isAdmin: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `teachers/${user.uid}`);
  }
}

function parseAttachments(raw: unknown): NoteAttachment[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const obj = item as Record<string, unknown>;
      return {
        name: String(obj.name ?? 'Document'),
        url: String(obj.url ?? ''),
        mimeType: String(obj.mimeType ?? 'application/octet-stream'),
        sizeBytes: Number(obj.sizeBytes ?? 0),
      };
    })
    .filter((a) => a.url.length > 0);
}

function parseSections(raw: unknown): NoteSection[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const list = raw
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const obj = item as Record<string, unknown>;
      return {
        title: String(obj.title ?? 'Section'),
        subtitle: String(obj.subtitle ?? ''),
        html: String(obj.html ?? ''),
      };
    })
    .filter((s) => s.title.length > 0 || s.html.length > 0);
  return list.length > 0 ? list : undefined;
}

function parseHeroStats(raw: unknown): HeroStatItem[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const list = raw
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const obj = item as Record<string, unknown>;
      return {
        value: String(obj.value ?? ''),
        label: String(obj.label ?? ''),
      };
    })
    .filter((s) => s.value.length > 0 && s.label.length > 0);
  return list.length > 0 ? list : undefined;
}

function parseNoteRecord(id: string, data: Record<string, unknown>): StudyNote {
  return {
    id,
    title: String(data.title ?? ''),
    subject: data.subject as StudyNote['subject'],
    grade: data.grade as StudyNote['grade'],
    ...(data.academicLevel
      ? { academicLevel: data.academicLevel as AcademicLevel }
      : {}),
    teacherName: String(data.teacherName ?? ''),
    summary: String(data.summary ?? ''),
    content: String(data.content ?? ''),
    attachmentUrl: String(data.attachmentUrl ?? ''),
    attachments: parseAttachments(data.attachments),
    ...(data.resourceType
      ? { resourceType: data.resourceType as StudyNote['resourceType'] }
      : {}),
    ...(data.chapterLabel ? { chapterLabel: String(data.chapterLabel) } : {}),
    ...(typeof data.readTimeMinutes === 'number'
      ? { readTimeMinutes: data.readTimeMinutes }
      : {}),
    ...(typeof data.featured === 'boolean' ? { featured: data.featured } : {}),
    sections: parseSections(data.sections),
    authorId: String(data.authorId ?? ''),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

export async function fetchNoteById(noteId: string): Promise<StudyNote | null> {
  if (!noteId) return null;
  try {
    const localState = await loadLocalState();
    if (localState.deletedNoteIds.includes(noteId)) {
      return null;
    }
    const localMatch = localState.notes.find((n) => n.id === noteId);
    if (localMatch) {
      return localMatch;
    }
  } catch {
    // Continue to Firestore lookup
  }

  try {
    const snap = await getDoc(doc(db, 'notes', noteId));
    if (snap.exists()) {
      return parseNoteRecord(snap.id, snap.data() as Record<string, unknown>);
    }
  } catch {
    // Fall back gracefully to built-in seed library below
  }

  return SEED_NOTES.find((n) => n.id === noteId) ?? null;
}

export function subscribeNotes(
  onData: (notes: StudyNote[], isFromCloud: boolean) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'notes';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(60),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData([], false);
        return;
      }
      const list: StudyNote[] = snapshot.docs.map((d) =>
        parseNoteRecord(d.id, d.data() as Record<string, unknown>),
      );
      onData(list, true);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribeAchievers(
  onData: (achievers: TopAchiever[], isFromCloud: boolean) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'achievers';
  const q = query(
    collection(db, path),
    orderBy('sortOrder', 'asc'),
    limit(40),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData([], false);
        return;
      }
      const list: TopAchiever[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          score: String(data.score ?? ''),
          session: String(data.session ?? ''),
          badge: String(data.badge ?? ''),
          subjectHighlight: String(data.subjectHighlight ?? ''),
          photoUrl: String(data.photoUrl ?? ''),
          sortOrder: Number(data.sortOrder ?? 0),
          ...(data.programCategory
            ? { programCategory: data.programCategory }
            : {}),
          ...(data.achievementCategory
            ? { achievementCategory: data.achievementCategory }
            : {}),
          ...(data.academicYear
            ? { academicYear: String(data.academicYear) }
            : {}),
          ...(typeof data.isFeatured === 'boolean'
            ? { isFeatured: data.isFeatured }
            : {}),
          authorId: String(data.authorId ?? ''),
          createdAtMs: tsToMs(data.createdAt),
          updatedAtMs: tsToMs(data.updatedAt),
        };
      });
      onData(list, true);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribeAcademySettings(
  onData: (settings: AcademySettings, isFromCloud: boolean) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'settings/academy';
  return onSnapshot(
    doc(db, 'settings', 'academy'),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(DEFAULT_SETTINGS, false);
        return;
      }
      const data = snapshot.data();
      onData(
        {
          academyName: String(data.academyName ?? DEFAULT_SETTINGS.academyName),
          tagline: String(data.tagline ?? DEFAULT_SETTINGS.tagline),
          logoUrl: String(data.logoUrl ?? DEFAULT_SETTINGS.logoUrl ?? ''),
          admissionsEmail: String(
            data.admissionsEmail ?? DEFAULT_SETTINGS.admissionsEmail,
          ),
          phoneNumber: String(
            data.phoneNumber ??
              data.whatsappNumber ??
              DEFAULT_SETTINGS.phoneNumber ??
              '',
          ),
          announcementText: String(
            data.announcementText ?? DEFAULT_SETTINGS.announcementText,
          ),
          announcementActive:
            typeof data.announcementActive === 'boolean'
              ? data.announcementActive
              : DEFAULT_SETTINGS.announcementActive,
          campusAddress: String(
            data.campusAddress ?? DEFAULT_SETTINGS.campusAddress,
          ),
          classTimings: String(
            data.classTimings ?? DEFAULT_SETTINGS.classTimings,
          ),
          whatsappNumber: String(
            data.whatsappNumber ?? DEFAULT_SETTINGS.whatsappNumber,
          ),
          mapEmbedUrl: String(data.mapEmbedUrl ?? DEFAULT_SETTINGS.mapEmbedUrl),
          mapsDirectionsUrl: String(
            data.mapsDirectionsUrl ?? DEFAULT_SETTINGS.mapsDirectionsUrl,
          ),
          heroStatsApproved:
            typeof data.heroStatsApproved === 'boolean'
              ? data.heroStatsApproved
              : DEFAULT_SETTINGS.heroStatsApproved,
          heroStats: parseHeroStats(data.heroStats) ?? DEFAULT_SETTINGS.heroStats,
          updatedBy: String(data.updatedBy ?? ''),
          updatedAtMs: tsToMs(data.updatedAt),
        },
        true,
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribePrograms(
  onData: (items: AcademicProgram[], isFromCloud: boolean) => void,
): () => void {
  const q = query(
    collection(db, 'programs'),
    orderBy('sortOrder', 'asc'),
    limit(12),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData([], false);
        return;
      }
      onData(
        snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            indexLabel: String(data.indexLabel ?? ''),
            title: String(data.title ?? ''),
            description: String(data.description ?? ''),
            ctaLabel: String(data.ctaLabel ?? 'Explore pathway'),
            programChoice: String(data.programChoice ?? data.title ?? ''),
            imageUrl: String(data.imageUrl ?? ''),
            tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
            featured: Boolean(data.featured),
            sortOrder: Number(data.sortOrder ?? 0),
          };
        }),
        true,
      );
    },
    () => onData([], false),
  );
}

export function subscribePublicFaculty(
  onData: (items: PublicFacultyMember[], isFromCloud: boolean) => void,
): () => void {
  const q = query(
    collection(db, 'faculty'),
    orderBy('sortOrder', 'asc'),
    limit(30),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData([], false);
        return;
      }
      onData(
        snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            subject: String(data.subject ?? ''),
            subjectKey: data.subjectKey ?? 'biology',
            role: String(data.role ?? ''),
            bio: String(data.bio ?? ''),
            qualification: String(data.qualification ?? ''),
            experience: String(data.experience ?? ''),
            departmentLabel: String(data.departmentLabel ?? ''),
            imageUrl: String(data.imageUrl ?? ''),
            ...(data.tagLabel ? { tagLabel: String(data.tagLabel) } : {}),
            sortOrder: Number(data.sortOrder ?? 0),
          };
        }),
        true,
      );
    },
    () => onData([], false),
  );
}

export function subscribeBoardResults(
  onData: (items: BoardResultEntry[], isFromCloud: boolean) => void,
): () => void {
  const q = query(
    collection(db, 'boardResults'),
    orderBy('sortOrder', 'asc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData([], false);
        return;
      }
      onData(
        snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            studentLabel: String(data.studentLabel ?? ''),
            classLevel: data.classLevel ?? '10th',
            board: String(data.board ?? ''),
            marks: String(data.marks ?? ''),
            year: String(data.year ?? ''),
            recognition: String(data.recognition ?? ''),
            sortOrder: Number(data.sortOrder ?? 0),
          };
        }),
        true,
      );
    },
    () => onData([], false),
  );
}

export function subscribeTestimonials(
  onData: (items: StudentTestimonial[], isFromCloud: boolean) => void,
): () => void {
  const q = query(
    collection(db, 'testimonials'),
    orderBy('sortOrder', 'asc'),
    limit(20),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData([], false);
        return;
      }
      onData(
        snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            quote: String(data.quote ?? ''),
            headline: String(data.headline ?? ''),
            attributionLabel: String(data.attributionLabel ?? ''),
            ...(data.summary ? { summary: String(data.summary) } : {}),
            ...(data.avatarInitial
              ? { avatarInitial: String(data.avatarInitial) }
              : {}),
            ...(data.imageUrl ? { imageUrl: String(data.imageUrl) } : {}),
            ...(typeof data.featuredOnHome === 'boolean'
              ? { featuredOnHome: data.featuredOnHome }
              : {}),
            ...(data.contextLabel
              ? { contextLabel: String(data.contextLabel) }
              : {}),
            sortOrder: Number(data.sortOrder ?? 0),
          };
        }),
        true,
      );
    },
    () => onData([], false),
  );
}

export function subscribeFaqs(
  onData: (items: AdmissionFaq[], isFromCloud: boolean) => void,
): () => void {
  const q = query(
    collection(db, 'faqs'),
    orderBy('sortOrder', 'asc'),
    limit(20),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData([], false);
        return;
      }
      onData(
        snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            question: String(data.question ?? ''),
            answer: String(data.answer ?? ''),
            sortOrder: Number(data.sortOrder ?? 0),
          };
        }),
        true,
      );
    },
    () => onData([], false),
  );
}

export function subscribeCampusGallery(
  onData: (items: CampusGalleryItem[], isFromCloud: boolean) => void,
): () => void {
  const q = query(
    collection(db, 'campusGallery'),
    orderBy('sortOrder', 'asc'),
    limit(20),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData([], false);
        return;
      }
      onData(
        snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            kicker: String(data.kicker ?? ''),
            title: String(data.title ?? ''),
            modalTitle: String(data.modalTitle ?? data.title ?? ''),
            imageUrl: String(data.imageUrl ?? ''),
            sortOrder: Number(data.sortOrder ?? 0),
          };
        }),
        true,
      );
    },
    () => onData([], false),
  );
}

export function subscribeFacilities(
  onData: (items: CampusFacility[], isFromCloud: boolean) => void,
): () => void {
  const q = query(
    collection(db, 'facilities'),
    orderBy('sortOrder', 'asc'),
    limit(20),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData([], false);
        return;
      }
      onData(
        snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            icon: String(data.icon ?? 'presentation'),
            title: String(data.title ?? ''),
            description: String(data.description ?? ''),
            sortOrder: Number(data.sortOrder ?? 0),
          };
        }),
        true,
      );
    },
    () => onData([], false),
  );
}

export function subscribeEntrySpotlights(
  onData: (items: EntrySpotlight[], isFromCloud: boolean) => void,
): () => void {
  const q = query(
    collection(db, 'entrySpotlights'),
    orderBy('sortOrder', 'asc'),
    limit(12),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData([], false);
        return;
      }
      onData(
        snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            pathwayBadge: String(data.pathwayBadge ?? ''),
            examTag: String(data.examTag ?? ''),
            kicker: String(data.kicker ?? ''),
            headline: String(data.headline ?? ''),
            description: String(data.description ?? ''),
            footerLabel: String(data.footerLabel ?? ''),
            ctaLabel: String(data.ctaLabel ?? 'Explore preparation'),
            sortOrder: Number(data.sortOrder ?? 0),
          };
        }),
        true,
      );
    },
    () => onData([], false),
  );
}

export function subscribeTeachers(
  onData: (teachers: TeacherMember[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'teachers';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: TeacherMember[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          email: String(data.email ?? ''),
          subjectSpecialty: String(data.subjectSpecialty ?? ''),
          addedBy: String(data.addedBy ?? ''),
          createdAtMs: tsToMs(data.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export interface MergedAcademyBundle {
  notes: StudyNote[];
  notesFromCloud: boolean;
  achievers: TopAchiever[];
  achieversFromCloud: boolean;
  settings: AcademySettings;
  settingsFromCloud: boolean;
  programs: AcademicProgram[];
  faculty: PublicFacultyMember[];
  campusGallery: CampusGalleryItem[];
  facilities: CampusFacility[];
  boardResults: BoardResultEntry[];
  entrySpotlights: EntrySpotlight[];
  testimonials: StudentTestimonial[];
  faqs: AdmissionFaq[];
}

export function mergeById<T extends { id: string }>(
  base: T[],
  cloud: T[],
  cloudActive: boolean,
  local: T[],
  deletedIds: string[],
): T[] {
  const sourceBase = cloudActive && cloud.length > 0 ? cloud : base;
  const map = new Map<string, T>();
  for (const item of sourceBase) {
    if (!deletedIds.includes(item.id)) map.set(item.id, item);
  }
  for (const item of local) {
    if (!deletedIds.includes(item.id)) map.set(item.id, item);
  }
  return Array.from(map.values());
}

/**
 * Subscribe to a unified live stream merging Firestore cloud documents,
 * Master Dev / offline IndexedDB local overlays, and built-in seed defaults.
 */
export function subscribeMergedAcademyBundle(
  onUpdate: (bundle: MergedAcademyBundle) => void,
): () => void {
  let cloudNotes: StudyNote[] = [];
  let notesFromCloud = false;
  let cloudAchievers: TopAchiever[] = [];
  let achieversFromCloud = false;
  let cloudSettings: AcademySettings = DEFAULT_SETTINGS;
  let settingsFromCloud = false;
  let cloudPrograms: AcademicProgram[] = [];
  let programsFromCloud = false;
  let cloudFaculty: PublicFacultyMember[] = [];
  let facultyFromCloud = false;
  let cloudCampusGallery: CampusGalleryItem[] = [];
  let campusGalleryFromCloud = false;
  let cloudFacilities: CampusFacility[] = [];
  let facilitiesFromCloud = false;
  let cloudBoardResults: BoardResultEntry[] = [];
  let boardResultsFromCloud = false;
  let cloudEntrySpotlights: EntrySpotlight[] = [];
  let entrySpotlightsFromCloud = false;
  let cloudTestimonials: StudentTestimonial[] = [];
  let testimonialsFromCloud = false;
  let cloudFaqs: AdmissionFaq[] = [];
  let faqsFromCloud = false;
  let localState: LocalAcademyState = {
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

  let disposed = false;

  const emit = () => {
    if (disposed) return;
    const notes = mergeById(
      SEED_NOTES,
      cloudNotes,
      notesFromCloud,
      localState.notes,
      localState.deletedNoteIds,
    ).sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.createdAtMs - a.createdAtMs);

    const achievers = mergeById(
      SEED_ACHIEVERS,
      cloudAchievers,
      achieversFromCloud,
      localState.achievers,
      localState.deletedAchieverIds,
    ).sort((a, b) => a.sortOrder - b.sortOrder);

    const settings = localState.settings
      ? { ...DEFAULT_SETTINGS, ...(settingsFromCloud ? cloudSettings : {}), ...localState.settings }
      : settingsFromCloud
        ? { ...DEFAULT_SETTINGS, ...cloudSettings }
        : DEFAULT_SETTINGS;

    const programs = mergeById(
      SEED_PROGRAMS,
      cloudPrograms,
      programsFromCloud,
      localState.programs,
      localState.deletedProgramIds,
    ).sort((a, b) => a.sortOrder - b.sortOrder);

    const faculty = mergeById(
      SEED_FACULTY_PROFILES,
      cloudFaculty,
      facultyFromCloud,
      localState.faculty,
      localState.deletedFacultyIds,
    ).sort((a, b) => a.sortOrder - b.sortOrder);

    const campusGallery = mergeById(
      SEED_CAMPUS_GALLERY,
      cloudCampusGallery,
      campusGalleryFromCloud,
      localState.campusGallery,
      localState.deletedGalleryIds,
    ).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    const facilities = mergeById(
      SEED_FACILITIES,
      cloudFacilities,
      facilitiesFromCloud,
      localState.facilities,
      localState.deletedFacilityIds,
    ).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    const boardResults = mergeById(
      SEED_BOARD_RESULTS,
      cloudBoardResults,
      boardResultsFromCloud,
      localState.boardResults,
      localState.deletedBoardResultIds,
    ).sort((a, b) => a.sortOrder - b.sortOrder);

    const entrySpotlights = mergeById(
      SEED_ENTRY_SPOTLIGHTS,
      cloudEntrySpotlights,
      entrySpotlightsFromCloud,
      localState.entrySpotlights,
      localState.deletedSpotlightIds,
    ).sort((a, b) => a.sortOrder - b.sortOrder);

    const testimonials = mergeById(
      SEED_TESTIMONIALS,
      cloudTestimonials,
      testimonialsFromCloud,
      localState.testimonials,
      localState.deletedTestimonialIds,
    ).sort((a, b) => a.sortOrder - b.sortOrder);

    const faqs = mergeById(
      SEED_FAQS,
      cloudFaqs,
      faqsFromCloud,
      localState.faqs,
      localState.deletedFaqIds,
    ).sort((a, b) => a.sortOrder - b.sortOrder);

    onUpdate({
      notes,
      notesFromCloud,
      achievers,
      achieversFromCloud,
      settings,
      settingsFromCloud,
      programs,
      faculty,
      campusGallery,
      facilities,
      boardResults,
      entrySpotlights,
      testimonials,
      faqs,
    });
  };

  void loadLocalState().then((s) => {
    localState = s;
    emit();
  });

  const unsubLocal = subscribeLocalStore(() => {
    void loadLocalState().then((s) => {
      localState = s;
      emit();
    });
  });

  const unsubNotes = subscribeNotes(
    (list, fromCloud) => {
      cloudNotes = list;
      notesFromCloud = fromCloud;
      emit();
    },
    () => emit(),
  );

  const unsubAchievers = subscribeAchievers(
    (list, fromCloud) => {
      cloudAchievers = list;
      achieversFromCloud = fromCloud;
      emit();
    },
    () => emit(),
  );

  const unsubSettings = subscribeAcademySettings(
    (s, fromCloud) => {
      cloudSettings = s;
      settingsFromCloud = fromCloud;
      emit();
    },
    () => emit(),
  );

  const unsubPrograms = subscribePrograms((list, fromCloud) => {
    cloudPrograms = list;
    programsFromCloud = fromCloud;
    emit();
  });

  const unsubFaculty = subscribePublicFaculty((list, fromCloud) => {
    cloudFaculty = list;
    facultyFromCloud = fromCloud;
    emit();
  });

  const unsubGallery = subscribeCampusGallery((list, fromCloud) => {
    cloudCampusGallery = list;
    campusGalleryFromCloud = fromCloud;
    emit();
  });

  const unsubFacilities = subscribeFacilities((list, fromCloud) => {
    cloudFacilities = list;
    facilitiesFromCloud = fromCloud;
    emit();
  });

  const unsubBoard = subscribeBoardResults((list, fromCloud) => {
    cloudBoardResults = list;
    boardResultsFromCloud = fromCloud;
    emit();
  });

  const unsubSpotlights = subscribeEntrySpotlights((list, fromCloud) => {
    cloudEntrySpotlights = list;
    entrySpotlightsFromCloud = fromCloud;
    emit();
  });

  const unsubTestimonials = subscribeTestimonials((list, fromCloud) => {
    cloudTestimonials = list;
    testimonialsFromCloud = fromCloud;
    emit();
  });

  const unsubFaqs = subscribeFaqs((list, fromCloud) => {
    cloudFaqs = list;
    faqsFromCloud = fromCloud;
    emit();
  });

  emit();

  return () => {
    disposed = true;
    unsubLocal();
    unsubNotes();
    unsubAchievers();
    unsubSettings();
    unsubPrograms();
    unsubFaculty();
    unsubGallery();
    unsubFacilities();
    unsubBoard();
    unsubSpotlights();
    unsubTestimonials();
    unsubFaqs();
  };
}

function canUseCloudWrite(): boolean {
  return Boolean(auth.currentUser);
}

function containsLocalOnlyAttachment(input: StudyNoteInput): boolean {
  if (input.attachmentUrl.startsWith('isa-local://')) return true;
  return Boolean(
    input.attachments?.some((att) => att.url.startsWith('isa-local://')),
  );
}

export async function createNote(
  input: StudyNoteInput,
  uid: string,
): Promise<string> {
  const validated = validateNoteInput(input);
  if (!validated.ok || !validated.data) {
    throw new Error(validated.errors.join(' '));
  }

  const now = Date.now();
  const saveLocally = async () => {
    const localId = `local-note-${now}-${Math.random().toString(36).slice(2, 7)}`;
    await saveLocalNote({
      id: localId,
      ...validated.data!,
      authorId: uid,
      createdAtMs: now,
      updatedAtMs: now,
      isLocalOnly: true,
    });
    return localId;
  };

  if (!canUseCloudWrite() || containsLocalOnlyAttachment(validated.data)) {
    return await saveLocally();
  }

  const path = 'notes';
  try {
    const ref = await addDoc(
      collection(db, path),
      stripUndefined({
        ...validated.data,
        authorId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    return ref.id;
  } catch {
    return await saveLocally();
  }
}

export async function updateNote(
  noteId: string,
  input: StudyNoteInput,
  options?: { isLocalOrSeed?: boolean; authorId?: string; createdAtMs?: number },
): Promise<void> {
  const validated = validateNoteInput(input);
  if (!validated.ok || !validated.data) {
    throw new Error(validated.errors.join(' '));
  }

  const now = Date.now();
  const saveLocally = async () => {
    await saveLocalNote({
      id: noteId,
      ...validated.data!,
      authorId: options?.authorId || 'master-dev-admin',
      createdAtMs: options?.createdAtMs || now,
      updatedAtMs: now,
      isLocalOnly: true,
    });
  };

  if (
    !canUseCloudWrite() ||
    options?.isLocalOrSeed ||
    containsLocalOnlyAttachment(validated.data)
  ) {
    await saveLocally();
    return;
  }

  try {
    await updateDoc(
      doc(db, 'notes', noteId),
      stripUndefined({
        ...validated.data,
        updatedAt: serverTimestamp(),
      }),
    );
  } catch {
    await saveLocally();
  }
}

export async function deleteNote(
  noteId: string,
  options?: { isLocalOrSeed?: boolean },
): Promise<void> {
  if (!canUseCloudWrite() || options?.isLocalOrSeed) {
    await removeLocalNote(noteId);
    return;
  }
  try {
    await deleteDoc(doc(db, 'notes', noteId));
    await removeLocalNote(noteId);
  } catch {
    await removeLocalNote(noteId);
  }
}

export async function createAchiever(
  input: TopAchieverInput,
  uid: string,
): Promise<string> {
  const validated = validateAchieverInput(input);
  if (!validated.ok || !validated.data) {
    throw new Error(validated.errors.join(' '));
  }

  const now = Date.now();
  const saveLocally = async () => {
    const localId = `local-achiever-${now}-${Math.random().toString(36).slice(2, 7)}`;
    await saveLocalAchiever({
      id: localId,
      ...validated.data!,
      authorId: uid,
      createdAtMs: now,
      updatedAtMs: now,
      isLocalOnly: true,
    });
    return localId;
  };

  if (!canUseCloudWrite()) {
    return await saveLocally();
  }

  try {
    const ref = await addDoc(
      collection(db, 'achievers'),
      stripUndefined({
        ...validated.data,
        authorId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    return ref.id;
  } catch {
    return await saveLocally();
  }
}

export async function updateAchiever(
  achieverId: string,
  input: TopAchieverInput,
  options?: { isLocalOrSeed?: boolean; authorId?: string; createdAtMs?: number },
): Promise<void> {
  const validated = validateAchieverInput(input);
  if (!validated.ok || !validated.data) {
    throw new Error(validated.errors.join(' '));
  }

  const now = Date.now();
  const saveLocally = async () => {
    await saveLocalAchiever({
      id: achieverId,
      ...validated.data!,
      authorId: options?.authorId || 'master-dev-admin',
      createdAtMs: options?.createdAtMs || now,
      updatedAtMs: now,
      isLocalOnly: true,
    });
  };

  if (!canUseCloudWrite() || options?.isLocalOrSeed) {
    await saveLocally();
    return;
  }

  try {
    await updateDoc(
      doc(db, 'achievers', achieverId),
      stripUndefined({
        ...validated.data,
        updatedAt: serverTimestamp(),
      }),
    );
  } catch {
    await saveLocally();
  }
}

export async function deleteAchiever(
  achieverId: string,
  options?: { isLocalOrSeed?: boolean },
): Promise<void> {
  if (!canUseCloudWrite() || options?.isLocalOrSeed) {
    await removeLocalAchiever(achieverId);
    return;
  }
  try {
    await deleteDoc(doc(db, 'achievers', achieverId));
    await removeLocalAchiever(achieverId);
  } catch {
    await removeLocalAchiever(achieverId);
  }
}

export async function saveAcademySettings(
  input: AcademySettings,
  uid: string,
): Promise<void> {
  const validated = validateSettingsInput(input);
  if (!validated.ok || !validated.data) {
    throw new Error(validated.errors.join(' '));
  }

  const saveLocally = async () => {
    await saveLocalSettings({
      ...validated.data!,
      updatedBy: uid,
      updatedAtMs: Date.now(),
    });
  };

  if (!canUseCloudWrite()) {
    await saveLocally();
    return;
  }

  try {
    await setDoc(
      doc(db, 'settings', 'academy'),
      stripUndefined({
        ...validated.data,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      }),
    );
  } catch {
    await saveLocally();
  }
}

// Public Faculty, Board Results, Testimonials & FAQs CRUD helpers (with offline/Master Dev fallback)
export async function savePublicFacultyProfile(
  member: Omit<PublicFacultyMember, 'id'> & { id?: string },
  uid: string,
): Promise<string> {
  const id =
    member.id || `faculty-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const clean: PublicFacultyMember = {
    id,
    name: member.name.trim().slice(0, 100),
    subject: member.subject.trim().slice(0, 60),
    subjectKey: member.subjectKey,
    role: member.role.trim().slice(0, 100),
    bio: member.bio.trim().slice(0, 800),
    qualification: member.qualification.trim().slice(0, 120) || 'To be added',
    experience: member.experience.trim().slice(0, 120) || 'To be added',
    departmentLabel: member.departmentLabel.trim().slice(0, 80) || 'Faculty',
    imageUrl: member.imageUrl.trim().slice(0, 300000),
    ...(member.tagLabel?.trim()
      ? { tagLabel: member.tagLabel.trim().slice(0, 40) }
      : {}),
    sortOrder: Math.max(0, Math.min(100, Math.round(member.sortOrder || 1))),
  };
  if (!canUseCloudWrite()) {
    await saveLocalFacultyProfile(clean);
    return id;
  }
  try {
    const existingSnap = await getDoc(doc(db, 'faculty', id));
    const { id: _ignored, ...fields } = clean;
    if (existingSnap.exists()) {
      await updateDoc(
        doc(db, 'faculty', id),
        stripUndefined({ ...fields, updatedAt: serverTimestamp() }),
      );
    } else {
      await setDoc(
        doc(db, 'faculty', id),
        stripUndefined({
          ...fields,
          authorId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    }
    return id;
  } catch {
    await saveLocalFacultyProfile(clean);
    return id;
  }
}

export async function deletePublicFacultyProfile(id: string): Promise<void> {
  if (!canUseCloudWrite()) {
    await removeLocalFacultyProfile(id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'faculty', id));
  } finally {
    await removeLocalFacultyProfile(id);
  }
}

export async function saveBoardResultEntry(
  entry: Omit<BoardResultEntry, 'id'> & { id?: string },
  uid: string,
): Promise<string> {
  const id =
    entry.id || `result-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const clean: BoardResultEntry = {
    id,
    studentLabel: entry.studentLabel.trim().slice(0, 100),
    classLevel: entry.classLevel,
    board: entry.board.trim().slice(0, 80),
    marks: entry.marks.trim().slice(0, 40),
    year: entry.year.trim().slice(0, 12),
    recognition: entry.recognition.trim().slice(0, 80),
    sortOrder: Math.max(0, Math.min(1000, Math.round(entry.sortOrder || 1))),
  };
  if (!canUseCloudWrite()) {
    await saveLocalBoardResult(clean);
    return id;
  }
  try {
    const existingSnap = await getDoc(doc(db, 'boardResults', id));
    const { id: _ignored, ...fields } = clean;
    if (existingSnap.exists()) {
      await updateDoc(
        doc(db, 'boardResults', id),
        stripUndefined({
          ...fields,
          updatedAt: serverTimestamp(),
        }),
      );
    } else {
      await setDoc(
        doc(db, 'boardResults', id),
        stripUndefined({
          ...fields,
          authorId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    }
    return id;
  } catch {
    await saveLocalBoardResult(clean);
    return id;
  }
}

export async function deleteBoardResultEntry(id: string): Promise<void> {
  if (!canUseCloudWrite()) {
    await removeLocalBoardResult(id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'boardResults', id));
  } finally {
    await removeLocalBoardResult(id);
  }
}

export async function saveTestimonialItem(
  item: Omit<StudentTestimonial, 'id'> & { id?: string },
  uid: string,
): Promise<string> {
  const id =
    item.id || `story-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const clean: StudentTestimonial = {
    id,
    quote: item.quote.trim().slice(0, 500),
    headline: item.headline.trim().slice(0, 120),
    attributionLabel: item.attributionLabel.trim().slice(0, 100),
    ...(item.summary?.trim() ? { summary: item.summary.trim().slice(0, 400) } : {}),
    ...(item.avatarInitial?.trim()
      ? { avatarInitial: item.avatarInitial.trim().slice(0, 8) }
      : {}),
    ...(item.imageUrl?.trim()
      ? { imageUrl: item.imageUrl.trim().slice(0, 300000) }
      : {}),
    ...(typeof item.featuredOnHome === 'boolean'
      ? { featuredOnHome: item.featuredOnHome }
      : {}),
    ...(item.contextLabel?.trim()
      ? { contextLabel: item.contextLabel.trim().slice(0, 80) }
      : {}),
    sortOrder: Math.max(0, Math.min(100, Math.round(item.sortOrder || 1))),
  };
  if (!canUseCloudWrite()) {
    await saveLocalTestimonial(clean);
    return id;
  }
  try {
    const existingSnap = await getDoc(doc(db, 'testimonials', id));
    const { id: _ignored, ...fields } = clean;
    if (existingSnap.exists()) {
      await updateDoc(
        doc(db, 'testimonials', id),
        stripUndefined({ ...fields, updatedAt: serverTimestamp() }),
      );
    } else {
      await setDoc(
        doc(db, 'testimonials', id),
        stripUndefined({
          ...fields,
          authorId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    }
    return id;
  } catch {
    await saveLocalTestimonial(clean);
    return id;
  }
}

export async function deleteTestimonialItem(id: string): Promise<void> {
  if (!canUseCloudWrite()) {
    await removeLocalTestimonial(id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'testimonials', id));
  } finally {
    await removeLocalTestimonial(id);
  }
}

export async function saveAdmissionFaqItem(
  faq: Omit<AdmissionFaq, 'id'> & { id?: string },
  uid: string,
): Promise<string> {
  const id = faq.id || `faq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const clean: AdmissionFaq = {
    id,
    question: faq.question.trim().slice(0, 200),
    answer: faq.answer.trim().slice(0, 1000),
    sortOrder: Math.max(0, Math.min(100, Math.round(faq.sortOrder || 1))),
  };
  if (!canUseCloudWrite()) {
    await saveLocalFaq(clean);
    return id;
  }
  try {
    const existingSnap = await getDoc(doc(db, 'faqs', id));
    const { id: _ignored, ...fields } = clean;
    if (existingSnap.exists()) {
      await updateDoc(
        doc(db, 'faqs', id),
        stripUndefined({
          ...fields,
          updatedAt: serverTimestamp(),
        }),
      );
    } else {
      await setDoc(
        doc(db, 'faqs', id),
        stripUndefined({
          ...fields,
          authorId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    }
    return id;
  } catch {
    await saveLocalFaq(clean);
    return id;
  }
}

export async function deleteAdmissionFaqItem(id: string): Promise<void> {
  if (!canUseCloudWrite()) {
    await removeLocalFaq(id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'faqs', id));
  } finally {
    await removeLocalFaq(id);
  }
}

export async function saveAcademicProgram(
  program: Omit<AcademicProgram, 'id'> & { id?: string },
  uid: string,
): Promise<string> {
  const id =
    program.id ||
    `program-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const clean: AcademicProgram = {
    id,
    indexLabel: program.indexLabel.trim().slice(0, 60) || 'Pathway',
    title: program.title.trim().slice(0, 80),
    description: program.description.trim().slice(0, 400),
    ctaLabel: program.ctaLabel.trim().slice(0, 60) || 'Explore this pathway',
    programChoice:
      program.programChoice.trim().slice(0, 80) ||
      program.title.trim().slice(0, 80),
    imageUrl: program.imageUrl.trim().slice(0, 300000),
    tags: (Array.isArray(program.tags) ? program.tags : [])
      .map((t) => String(t).trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 6),
    featured: Boolean(program.featured),
    sortOrder: Math.max(0, Math.min(100, Math.round(program.sortOrder || 1))),
  };
  if (!canUseCloudWrite()) {
    await saveLocalProgram(clean);
    return id;
  }
  try {
    const existingSnap = await getDoc(doc(db, 'programs', id));
    const { id: _ignored, ...fields } = clean;
    if (existingSnap.exists()) {
      await updateDoc(
        doc(db, 'programs', id),
        stripUndefined({ ...fields, updatedAt: serverTimestamp() }),
      );
    } else {
      await setDoc(
        doc(db, 'programs', id),
        stripUndefined({
          ...fields,
          authorId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    }
    return id;
  } catch {
    await saveLocalProgram(clean);
    return id;
  }
}

export async function deleteAcademicProgram(id: string): Promise<void> {
  if (!canUseCloudWrite()) {
    await removeLocalProgram(id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'programs', id));
  } finally {
    await removeLocalProgram(id);
  }
}

export async function saveCampusGalleryItem(
  item: Omit<CampusGalleryItem, 'id'> & { id?: string },
  uid: string,
): Promise<string> {
  const id =
    item.id || `gallery-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const clean: CampusGalleryItem = {
    id,
    kicker: item.kicker.trim().slice(0, 80) || 'Campus highlight',
    title: item.title.trim().slice(0, 100),
    modalTitle:
      item.modalTitle.trim().slice(0, 140) || item.title.trim().slice(0, 140),
    imageUrl: item.imageUrl.trim().slice(0, 300000),
    sortOrder: Math.max(0, Math.min(100, Math.round(item.sortOrder || 1))),
  };
  if (!canUseCloudWrite()) {
    await saveLocalCampusGalleryItem(clean);
    return id;
  }
  try {
    const existingSnap = await getDoc(doc(db, 'campusGallery', id));
    const { id: _ignored, ...fields } = clean;
    if (existingSnap.exists()) {
      await updateDoc(
        doc(db, 'campusGallery', id),
        stripUndefined({ ...fields, updatedAt: serverTimestamp() }),
      );
    } else {
      await setDoc(
        doc(db, 'campusGallery', id),
        stripUndefined({
          ...fields,
          authorId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    }
    return id;
  } catch {
    await saveLocalCampusGalleryItem(clean);
    return id;
  }
}

export async function deleteCampusGalleryItem(id: string): Promise<void> {
  if (!canUseCloudWrite()) {
    await removeLocalCampusGalleryItem(id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'campusGallery', id));
  } finally {
    await removeLocalCampusGalleryItem(id);
  }
}

export async function saveCampusFacility(
  item: Omit<CampusFacility, 'id'> & { id?: string },
  uid: string,
): Promise<string> {
  const id =
    item.id || `facility-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const clean: CampusFacility = {
    id,
    icon: item.icon.trim().slice(0, 50) || 'presentation',
    title: item.title.trim().slice(0, 100),
    description: item.description.trim().slice(0, 300),
    sortOrder: Math.max(0, Math.min(100, Math.round(item.sortOrder || 1))),
  };
  if (!canUseCloudWrite()) {
    await saveLocalFacility(clean);
    return id;
  }
  try {
    const existingSnap = await getDoc(doc(db, 'facilities', id));
    const { id: _ignored, ...fields } = clean;
    if (existingSnap.exists()) {
      await updateDoc(
        doc(db, 'facilities', id),
        stripUndefined({ ...fields, updatedAt: serverTimestamp() }),
      );
    } else {
      await setDoc(
        doc(db, 'facilities', id),
        stripUndefined({
          ...fields,
          authorId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    }
    return id;
  } catch {
    await saveLocalFacility(clean);
    return id;
  }
}

export async function deleteCampusFacility(id: string): Promise<void> {
  if (!canUseCloudWrite()) {
    await removeLocalFacility(id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'facilities', id));
  } finally {
    await removeLocalFacility(id);
  }
}

export async function saveEntrySpotlight(
  item: Omit<EntrySpotlight, 'id'> & { id?: string },
  uid: string,
): Promise<string> {
  const id =
    item.id ||
    `spotlight-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const clean: EntrySpotlight = {
    id,
    pathwayBadge: item.pathwayBadge.trim().slice(0, 80) || 'Entry Pathway',
    examTag: item.examTag.trim().slice(0, 30) || 'MDCAT',
    kicker: item.kicker.trim().slice(0, 100) || 'Curiosity · Care · Commitment',
    headline: item.headline.trim().slice(0, 120),
    description: item.description.trim().slice(0, 500),
    footerLabel:
      item.footerLabel.trim().slice(0, 100) || 'Entry-test recognition',
    ctaLabel: item.ctaLabel.trim().slice(0, 60) || 'Explore preparation',
    sortOrder: Math.max(0, Math.min(100, Math.round(item.sortOrder || 1))),
  };
  if (!canUseCloudWrite()) {
    await saveLocalEntrySpotlight(clean);
    return id;
  }
  try {
    const existingSnap = await getDoc(doc(db, 'entrySpotlights', id));
    const { id: _ignored, ...fields } = clean;
    if (existingSnap.exists()) {
      await updateDoc(
        doc(db, 'entrySpotlights', id),
        stripUndefined({ ...fields, updatedAt: serverTimestamp() }),
      );
    } else {
      await setDoc(
        doc(db, 'entrySpotlights', id),
        stripUndefined({
          ...fields,
          authorId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    }
    return id;
  } catch {
    await saveLocalEntrySpotlight(clean);
    return id;
  }
}

export async function deleteEntrySpotlight(id: string): Promise<void> {
  if (!canUseCloudWrite()) {
    await removeLocalEntrySpotlight(id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'entrySpotlights', id));
  } finally {
    await removeLocalEntrySpotlight(id);
  }
}

export async function authorizeTeacherMember(
  teacherUid: string,
  payload: { name: string; email: string; subjectSpecialty: string },
  adminUid: string,
): Promise<void> {
  if (!canUseCloudWrite()) {
    throw new Error(
      'Faculty access requires a live Firebase Admin sign-in (Google Sign-In).',
    );
  }
  const cleanUid = teacherUid.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) {
    throw new Error('Teacher UID must be alphanumeric (1-128 characters).');
  }
  const name = payload.name.trim().slice(0, 100);
  const email = payload.email.trim().slice(0, 120);
  const subjectSpecialty = payload.subjectSpecialty.trim().slice(0, 80);
  if (name.length < 2 || email.length < 3) {
    throw new Error('Teacher name and email are required.');
  }
  const path = `teachers/${cleanUid}`;
  try {
    await setDoc(doc(db, 'teachers', cleanUid), {
      name,
      email,
      subjectSpecialty,
      addedBy: adminUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeTeacherMember(teacherUid: string): Promise<void> {
  const path = `teachers/${teacherUid}`;
  try {
    await deleteDoc(doc(db, 'teachers', teacherUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncSampleDataToFirestore(
  uid: string,
  options: { seedNotes: boolean; seedAchievers: boolean; seedSettings: boolean },
): Promise<void> {
  if (!canUseCloudWrite()) {
    if (options.seedNotes) {
      for (const note of SEED_NOTES) {
        await saveLocalNote({ ...note, isSeed: false, isLocalOnly: true });
      }
    }
    if (options.seedAchievers) {
      for (const a of SEED_ACHIEVERS) {
        await saveLocalAchiever({ ...a, isSeed: false, isLocalOnly: true });
      }
    }
    if (options.seedSettings) {
      await saveLocalSettings(DEFAULT_SETTINGS);
    }
    return;
  }

  const batch = writeBatch(db);
  if (options.seedNotes) {
    for (const note of SEED_NOTES) {
      const ref = doc(db, 'notes', note.id);
      batch.set(
        ref,
        stripUndefined({
          title: note.title,
          subject: note.subject,
          grade: note.grade,
          academicLevel: note.academicLevel,
          teacherName: note.teacherName,
          summary: note.summary,
          content: note.content,
          attachmentUrl: note.attachmentUrl,
          attachments: [],
          resourceType: note.resourceType,
          chapterLabel: note.chapterLabel,
          readTimeMinutes: note.readTimeMinutes,
          featured: note.featured,
          sections: note.sections,
          authorId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    }
  }
  if (options.seedAchievers) {
    for (const achiever of SEED_ACHIEVERS) {
      const ref = doc(db, 'achievers', achiever.id);
      batch.set(
        ref,
        stripUndefined({
          name: achiever.name,
          score: achiever.score,
          session: achiever.session,
          badge: achiever.badge,
          subjectHighlight: achiever.subjectHighlight,
          photoUrl: achiever.photoUrl,
          sortOrder: achiever.sortOrder,
          programCategory: achiever.programCategory,
          achievementCategory: achiever.achievementCategory,
          academicYear: achiever.academicYear,
          isFeatured: achiever.isFeatured,
          authorId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    }
  }
  if (options.seedSettings) {
    const ref = doc(db, 'settings', 'academy');
    batch.set(
      ref,
      stripUndefined({
        ...DEFAULT_SETTINGS,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      }),
    );
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}
