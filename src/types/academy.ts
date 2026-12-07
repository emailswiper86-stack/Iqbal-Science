export const SUBJECTS = [
  'Physics',
  'Chemistry',
  'Biology',
  'Mathematics',
  'Computer Science',
] as const;

export type Subject = (typeof SUBJECTS)[number];

export const GRADES = [
  '9th',
  '10th',
  '1st Year',
  '2nd Year',
  'Entry Test',
] as const;

export type Grade = (typeof GRADES)[number];

export interface NoteAttachment {
  name: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

export interface StudyNote {
  id: string;
  title: string;
  subject: Subject;
  grade: Grade;
  teacherName: string;
  summary: string;
  content: string;
  attachmentUrl: string;
  attachments?: NoteAttachment[];
  authorId: string;
  createdAtMs: number;
  updatedAtMs: number;
  isSeed?: boolean;
  isLocalOnly?: boolean;
}

export interface StudyNoteInput {
  title: string;
  subject: Subject;
  grade: Grade;
  teacherName: string;
  summary: string;
  content: string;
  attachmentUrl: string;
  attachments?: NoteAttachment[];
}

export interface TopAchiever {
  id: string;
  name: string;
  score: string;
  session: string;
  badge: string;
  subjectHighlight: string;
  photoUrl: string;
  sortOrder: number;
  authorId: string;
  createdAtMs: number;
  updatedAtMs: number;
  isSeed?: boolean;
  isLocalOnly?: boolean;
}

export interface TopAchieverInput {
  name: string;
  score: string;
  session: string;
  badge: string;
  subjectHighlight: string;
  photoUrl: string;
  sortOrder: number;
}

export interface AcademySettings {
  announcementText: string;
  announcementActive: boolean;
  campusAddress: string;
  classTimings: string;
  whatsappNumber: string;
  mapEmbedUrl: string;
  mapsDirectionsUrl: string;
  updatedBy?: string;
  updatedAtMs?: number;
}

export interface TeacherMember {
  id: string;
  name: string;
  email: string;
  subjectSpecialty: string;
  addedBy: string;
  createdAtMs: number;
}

export interface TeacherSessionUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  isMasterDev?: boolean;
}

export type ThemeMode = 'light' | 'dark';
