export const SUBJECTS = [
  'Physics',
  'Chemistry',
  'Biology',
  'Mathematics',
  'English',
  'Computer Science',
] as const;

export type Subject = (typeof SUBJECTS)[number];

export const GRADES = [
  '9th',
  '10th',
  '11th',
  '12th',
  '1st Year',
  '2nd Year',
  'MDCAT',
  'ECAT',
  'Entry Test',
] as const;

export type Grade = (typeof GRADES)[number];

export const RESOURCE_TYPES = [
  'Chapter Notes',
  'Revision Notes',
  'Solved Exercises',
  'Formula Sheet',
  'MCQ Practice',
] as const;

export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const ACHIEVER_PROGRAMS = [
  'matric',
  'intermediate',
  'mdcat',
  'ecat',
] as const;

export type AchieverProgramCategory = (typeof ACHIEVER_PROGRAMS)[number];

export const ACHIEVER_DISTINCTIONS = [
  'merit',
  'position',
  'entry',
  'progress',
] as const;

export type AchieverDistinctionCategory =
  (typeof ACHIEVER_DISTINCTIONS)[number];

export interface NoteAttachment {
  name: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

export interface NoteSection {
  title: string;
  subtitle: string;
  html: string;
}

export const ACADEMIC_LEVELS = [
  'Matriculation',
  'Intermediate',
  'Entry Test',
] as const;

export type AcademicLevel = (typeof ACADEMIC_LEVELS)[number];

export interface StudyNote {
  id: string;
  title: string;
  subject: Subject;
  grade: Grade;
  academicLevel?: AcademicLevel;
  teacherName: string;
  summary: string;
  content: string;
  attachmentUrl: string;
  attachments?: NoteAttachment[];
  resourceType?: ResourceType;
  chapterLabel?: string;
  readTimeMinutes?: number;
  featured?: boolean;
  sections?: NoteSection[];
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
  academicLevel?: AcademicLevel;
  teacherName: string;
  summary: string;
  content: string;
  attachmentUrl: string;
  attachments?: NoteAttachment[];
  resourceType?: ResourceType;
  chapterLabel?: string;
  readTimeMinutes?: number;
  featured?: boolean;
  sections?: NoteSection[];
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
  programCategory?: AchieverProgramCategory;
  achievementCategory?: AchieverDistinctionCategory;
  academicYear?: string;
  isFeatured?: boolean;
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
  programCategory?: AchieverProgramCategory;
  achievementCategory?: AchieverDistinctionCategory;
  academicYear?: string;
  isFeatured?: boolean;
}

export interface HeroStatItem {
  value: string;
  label: string;
}

export interface AcademySettings {
  academyName?: string;
  tagline?: string;
  logoUrl?: string;
  admissionsEmail?: string;
  phoneNumber?: string;
  announcementText: string;
  announcementActive: boolean;
  campusAddress: string;
  classTimings: string;
  whatsappNumber: string;
  mapEmbedUrl: string;
  mapsDirectionsUrl: string;
  heroStatsApproved?: boolean;
  heroStats?: HeroStatItem[];
  updatedBy?: string;
  updatedAtMs?: number;
}

export interface AcademicProgram {
  id: string;
  indexLabel: string;
  title: string;
  description: string;
  ctaLabel: string;
  programChoice: string;
  imageUrl: string;
  tags: string[];
  featured?: boolean;
  sortOrder: number;
}

export interface PublicFacultyMember {
  id: string;
  name: string;
  subject: string;
  subjectKey:
    | 'biology'
    | 'chemistry'
    | 'physics'
    | 'mathematics'
    | 'english'
    | 'entry-test';
  role: string;
  bio: string;
  qualification: string;
  experience: string;
  departmentLabel: string;
  imageUrl: string;
  tagLabel?: string;
  sortOrder: number;
}

export interface BoardResultEntry {
  id: string;
  studentLabel: string;
  classLevel: '9th' | '10th' | '11th' | '12th';
  board: string;
  marks: string;
  year: string;
  recognition: string;
  sortOrder: number;
}

export interface EntrySpotlight {
  id: string;
  pathwayBadge: string;
  examTag: string;
  kicker: string;
  headline: string;
  description: string;
  footerLabel: string;
  ctaLabel: string;
  sortOrder: number;
}

export interface StudentTestimonial {
  id: string;
  quote: string;
  headline: string;
  attributionLabel: string;
  summary?: string;
  avatarInitial?: string;
  imageUrl?: string;
  featuredOnHome?: boolean;
  contextLabel?: string;
  sortOrder: number;
}

export interface AdmissionFaq {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
}

export interface CampusGalleryItem {
  id: string;
  kicker: string;
  title: string;
  modalTitle: string;
  imageUrl: string;
  sortOrder?: number;
}

export interface CampusFacility {
  id: string;
  icon: string;
  title: string;
  description: string;
  sortOrder?: number;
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
