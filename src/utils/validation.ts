import {
  GRADES,
  SUBJECTS,
  type AcademySettings,
  type Grade,
  type StudyNoteInput,
  type Subject,
  type TopAchieverInput,
} from '../types/academy';

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  errors: string[];
}

export function isValidSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateNoteInput(raw: StudyNoteInput): ValidationResult<StudyNoteInput> {
  const errors: string[] = [];
  const title = raw.title.trim().slice(0, 160);
  const teacherName = raw.teacherName.trim().slice(0, 100);
  const summary = raw.summary.trim().slice(0, 400);
  const content = raw.content.trim().slice(0, 40000);
  const attachmentUrl = raw.attachmentUrl.trim().slice(0, 500);

  if (title.length < 2) errors.push('Title must be at least 2 characters.');
  if (!SUBJECTS.includes(raw.subject as Subject)) errors.push('Please select a valid subject.');
  if (!GRADES.includes(raw.grade as Grade)) errors.push('Please select a valid class/grade.');
  if (teacherName.length < 2) errors.push('Teacher name must be at least 2 characters.');
  if (summary.length < 5) errors.push('Short summary must be at least 5 characters.');
  if (content.length < 10) errors.push('Note content must be at least 10 characters.');
  if (attachmentUrl && !isValidSafeUrl(attachmentUrl)) {
    errors.push('Attachment URL must start with https:// or http://.');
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
      teacherName,
      summary,
      content,
      attachmentUrl,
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
  const photoUrl = raw.photoUrl.trim().slice(0, 500);
  const sortOrder = Math.max(0, Math.min(1000, Math.round(Number(raw.sortOrder) || 0)));

  if (name.length < 2) errors.push('Student name must be at least 2 characters.');
  if (score.length < 1) errors.push('Marks or score is required.');
  if (session.length < 2) errors.push('Session or class is required.');
  if (badge.length < 2) errors.push('Achievement badge label is required.');
  if (photoUrl && !isValidSafeUrl(photoUrl)) {
    errors.push('Photo URL must be a valid https:// URL or local asset path.');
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
    },
  };
}

export function validateSettingsInput(
  raw: AcademySettings,
): ValidationResult<AcademySettings> {
  const errors: string[] = [];
  const announcementText = raw.announcementText.trim().slice(0, 280);
  const campusAddress = raw.campusAddress.trim().slice(0, 200);
  const classTimings = raw.classTimings.trim().slice(0, 140);
  const whatsappNumber = raw.whatsappNumber.trim().slice(0, 24);
  const mapEmbedUrl = raw.mapEmbedUrl.trim().slice(0, 600);
  const mapsDirectionsUrl = raw.mapsDirectionsUrl.trim().slice(0, 600);

  if (campusAddress.length < 3) errors.push('Campus address must be at least 3 characters.');
  if (classTimings.length < 3) errors.push('Class timings must be at least 3 characters.');
  if (whatsappNumber.length < 7) errors.push('WhatsApp number must be at least 7 characters.');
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
      announcementText,
      announcementActive: Boolean(raw.announcementActive),
      campusAddress,
      classTimings,
      whatsappNumber,
      mapEmbedUrl,
      mapsDirectionsUrl,
    },
  };
}
