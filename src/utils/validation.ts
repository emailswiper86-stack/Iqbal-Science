import {
  ACADEMIC_LEVELS,
  ACHIEVER_DISTINCTIONS,
  ACHIEVER_PROGRAMS,
  GRADES,
  RESOURCE_TYPES,
  SUBJECTS,
  type AcademicLevel,
  type AcademySettings,
  type AchieverDistinctionCategory,
  type AchieverProgramCategory,
  type Grade,
  type HeroStatItem,
  type NoteAttachment,
  type ResourceType,
  type StudyNoteInput,
  type Subject,
  type TopAchieverInput,
} from '../types/academy';

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  errors: string[];
}

const ALLOWED_DATA_PREFIXES = [
  'data:image/jpeg;base64,',
  'data:image/jpg;base64,',
  'data:image/png;base64,',
  'data:image/webp;base64,',
  'data:application/pdf;base64,',
  'data:text/plain;base64,',
  'data:text/plain;charset=utf-8,',
  'data:application/msword;base64,',
  'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,',
];

export function isValidSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return true;
  }
  if (trimmed.startsWith('isa-local://')) {
    return true;
  }
  if (ALLOWED_DATA_PREFIXES.some((prefix) => trimmed.startsWith(prefix))) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeAttachments(
  list: NoteAttachment[] | undefined,
): NoteAttachment[] {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 10).map((item) => ({
    name: String(item.name || 'Study Document').trim().slice(0, 200),
    url: String(item.url || '').trim().slice(0, 400000),
    mimeType: String(item.mimeType || 'application/octet-stream')
      .trim()
      .slice(0, 120),
    sizeBytes: Math.max(0, Math.round(Number(item.sizeBytes) || 0)),
  }));
}

import type {
  NoteSection,
} from '../types/academy';

function sanitizeSections(
  rawSections: NoteSection[] | undefined,
): NoteSection[] | undefined {
  if (!Array.isArray(rawSections) || rawSections.length === 0) {
    return undefined;
  }
  const cleaned = rawSections
    .slice(0, 20)
    .filter((s) => s && typeof s === 'object')
    .map((s) => ({
      title: String(s.title || 'Section').trim().slice(0, 160),
      subtitle: String(s.subtitle || '').trim().slice(0, 200),
      html: String(s.html || '').trim().slice(0, 15000),
    }))
    .filter((s) => s.title.length > 0 || s.html.length > 0);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function validateNoteInput(
  raw: StudyNoteInput,
): ValidationResult<StudyNoteInput> {
  const errors: string[] = [];
  const title = raw.title.trim().slice(0, 160);
  const teacherName =
    raw.teacherName.trim().slice(0, 100) || 'Iqbal Science Academy Faculty';
  const summary = raw.summary.trim().slice(0, 400);
  const content = raw.content.trim().slice(0, 40000);
  const attachmentUrl = raw.attachmentUrl.trim().slice(0, 400000);
  const attachments = sanitizeAttachments(raw.attachments);
  const sections = sanitizeSections(raw.sections);
  const chapterLabel = raw.chapterLabel?.trim().slice(0, 60);
  const academicLevel = ACADEMIC_LEVELS.includes(
    raw.academicLevel as AcademicLevel,
  )
    ? (raw.academicLevel as AcademicLevel)
    : undefined;
  const resourceType = RESOURCE_TYPES.includes(raw.resourceType as ResourceType)
    ? raw.resourceType
    : 'Chapter Notes';
  const readTimeMinutes =
    typeof raw.readTimeMinutes === 'number' &&
    Number.isFinite(raw.readTimeMinutes)
      ? Math.max(1, Math.min(180, Math.round(raw.readTimeMinutes)))
      : undefined;

  if (title.length < 2) errors.push('Title must be at least 2 characters.');
  if (!SUBJECTS.includes(raw.subject as Subject)) {
    errors.push('Please select a valid subject.');
  }
  if (!GRADES.includes(raw.grade as Grade)) {
    errors.push('Please select a valid class/grade.');
  }
  if (attachmentUrl && !isValidSafeUrl(attachmentUrl)) {
    errors.push('Attachment URL must start with https:// or http://.');
  }
  for (const att of attachments) {
    if (!att.url || !isValidSafeUrl(att.url)) {
      errors.push(`Invalid attachment file URL for ${att.name}.`);
    }
  }
  if (
    !content &&
    !attachmentUrl &&
    attachments.length === 0 &&
    (!sections || sections.length === 0)
  ) {
    errors.push(
      'Please upload at least one study file, paste a PDF link, or enter note content.',
    );
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    data: {
      title,
      subject: raw.subject,
      grade: raw.grade,
      ...(academicLevel ? { academicLevel } : {}),
      teacherName,
      summary,
      content,
      attachmentUrl: attachmentUrl || (attachments[0]?.url ?? ''),
      attachments,
      resourceType,
      ...(chapterLabel ? { chapterLabel } : {}),
      ...(readTimeMinutes ? { readTimeMinutes } : {}),
      ...(typeof raw.featured === 'boolean' ? { featured: raw.featured } : {}),
      ...(sections ? { sections } : {}),
    },
  };
}

export function validateAchieverInput(
  raw: TopAchieverInput,
): ValidationResult<TopAchieverInput> {
  const errors: string[] = [];
  const name = raw.name.trim().slice(0, 100);
  const score = raw.score.trim().slice(0, 40);
  const session = raw.session.trim().slice(0, 80);
  const badge = raw.badge.trim().slice(0, 60);
  const subjectHighlight = raw.subjectHighlight.trim().slice(0, 80);
  const photoUrl = raw.photoUrl.trim().slice(0, 300000);
  const sortOrder = Math.max(
    0,
    Math.min(1000, Math.round(Number(raw.sortOrder) || 0)),
  );
  const programCategory = ACHIEVER_PROGRAMS.includes(
    raw.programCategory as AchieverProgramCategory,
  )
    ? raw.programCategory
    : undefined;
  const achievementCategory = ACHIEVER_DISTINCTIONS.includes(
    raw.achievementCategory as AchieverDistinctionCategory,
  )
    ? raw.achievementCategory
    : undefined;
  const academicYear = raw.academicYear?.trim().slice(0, 12);

  if (name.length < 2) errors.push('Student name must be at least 2 characters.');
  if (score.length < 1) errors.push('Marks or score is required.');
  if (session.length < 2) errors.push('Session or class is required.');
  if (badge.length < 2) errors.push('Achievement badge label is required.');
  if (photoUrl && !isValidSafeUrl(photoUrl)) {
    errors.push('Photo URL must be a valid https:// URL or uploaded image.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    data: {
      name,
      score,
      session,
      badge,
      subjectHighlight,
      photoUrl,
      sortOrder,
      ...(programCategory ? { programCategory } : {}),
      ...(achievementCategory ? { achievementCategory } : {}),
      ...(academicYear ? { academicYear } : {}),
      ...(typeof raw.isFeatured === 'boolean'
        ? { isFeatured: raw.isFeatured }
        : {}),
    },
  };
}

function sanitizeHeroStats(
  stats: HeroStatItem[] | undefined,
): HeroStatItem[] | undefined {
  if (!Array.isArray(stats)) return undefined;
  const cleaned = stats
    .slice(0, 4)
    .map((item) => ({
      value: String(item?.value || '').trim().slice(0, 24),
      label: String(item?.label || '').trim().slice(0, 60),
    }))
    .filter((item) => item.value.length > 0 && item.label.length > 0);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function validateSettingsInput(
  raw: AcademySettings,
): ValidationResult<AcademySettings> {
  const errors: string[] = [];
  const academyName = raw.academyName?.trim().slice(0, 100);
  const tagline = raw.tagline?.trim().slice(0, 80);
  const logoUrl = raw.logoUrl?.trim().slice(0, 300000) ?? '';
  const admissionsEmail = raw.admissionsEmail?.trim().slice(0, 120);
  const phoneNumber = raw.phoneNumber?.trim().slice(0, 40);
  const announcementText = raw.announcementText.trim().slice(0, 280);
  const campusAddress = raw.campusAddress.trim().slice(0, 200);
  const classTimings = raw.classTimings.trim().slice(0, 140);
  const whatsappNumber = raw.whatsappNumber.trim().slice(0, 24);
  const mapEmbedUrl = raw.mapEmbedUrl.trim().slice(0, 600);
  const mapsDirectionsUrl = raw.mapsDirectionsUrl.trim().slice(0, 600);
  const heroStats = sanitizeHeroStats(raw.heroStats);

  if (campusAddress.length < 3) {
    errors.push('Campus address must be at least 3 characters.');
  }
  if (classTimings.length < 3) {
    errors.push('Class timings must be at least 3 characters.');
  }
  if (whatsappNumber.length < 7) {
    errors.push('WhatsApp number must be at least 7 characters.');
  }
  if (logoUrl && !isValidSafeUrl(logoUrl)) {
    errors.push('Uploaded logo must be a valid image.');
  }
  if (mapEmbedUrl && !isValidSafeUrl(mapEmbedUrl)) {
    errors.push('Google Maps Embed URL must be a valid https:// URL.');
  }
  if (mapsDirectionsUrl && !isValidSafeUrl(mapsDirectionsUrl)) {
    errors.push('Google Maps Directions URL must be a valid https:// URL.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    data: {
      ...(academyName ? { academyName } : {}),
      ...(tagline ? { tagline } : {}),
      logoUrl,
      ...(admissionsEmail ? { admissionsEmail } : {}),
      ...(phoneNumber ? { phoneNumber } : {}),
      announcementText,
      announcementActive: Boolean(raw.announcementActive),
      campusAddress,
      classTimings,
      whatsappNumber,
      mapEmbedUrl,
      mapsDirectionsUrl,
      ...(typeof raw.heroStatsApproved === 'boolean'
        ? { heroStatsApproved: raw.heroStatsApproved }
        : {}),
      ...(heroStats ? { heroStats } : {}),
    },
  };
}
