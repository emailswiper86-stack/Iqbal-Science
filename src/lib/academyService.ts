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
  removeLocalAchiever,
  removeLocalNote,
  saveLocalAchiever,
  saveLocalNote,
  saveLocalSettings,
} from './localFallbackStore';
import { DEFAULT_SETTINGS, SEED_ACHIEVERS, SEED_NOTES } from '../data/seedData';
import type {
  AcademySettings,
  NoteAttachment,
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
      const list: StudyNote[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          subject: data.subject,
          grade: data.grade,
          teacherName: String(data.teacherName ?? ''),
          summary: String(data.summary ?? ''),
          content: String(data.content ?? ''),
          attachmentUrl: String(data.attachmentUrl ?? ''),
          attachments: parseAttachments(data.attachments),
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

export function subscribeAchievers(
  onData: (achievers: TopAchiever[], isFromCloud: boolean) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'achievers';
  const q = query(
    collection(db, path),
    orderBy('sortOrder', 'asc'),
    limit(24),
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
    const ref = await addDoc(collection(db, path), {
      ...validated.data,
      authorId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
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
    await updateDoc(doc(db, 'notes', noteId), {
      ...validated.data,
      updatedAt: serverTimestamp(),
    });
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
    const ref = await addDoc(collection(db, 'achievers'), {
      ...validated.data,
      authorId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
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
    await updateDoc(doc(db, 'achievers', achieverId), {
      ...validated.data,
      updatedAt: serverTimestamp(),
    });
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
    await setDoc(doc(db, 'settings', 'academy'), {
      ...validated.data,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch {
    await saveLocally();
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
      batch.set(ref, {
        title: note.title,
        subject: note.subject,
        grade: note.grade,
        teacherName: note.teacherName,
        summary: note.summary,
        content: note.content,
        attachmentUrl: note.attachmentUrl,
        attachments: [],
        authorId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }
  if (options.seedAchievers) {
    for (const achiever of SEED_ACHIEVERS) {
      const ref = doc(db, 'achievers', achiever.id);
      batch.set(ref, {
        name: achiever.name,
        score: achiever.score,
        session: achiever.session,
        badge: achiever.badge,
        subjectHighlight: achiever.subjectHighlight,
        photoUrl: achiever.photoUrl,
        sortOrder: achiever.sortOrder,
        authorId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }
  if (options.seedSettings) {
    const ref = doc(db, 'settings', 'academy');
    batch.set(ref, {
      ...DEFAULT_SETTINGS,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}
