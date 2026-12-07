import {
  GRADES,
  SUBJECTS,
  type AcademySettings,
  type Grade,
  type NoteAttachment,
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
  if (!content && !attachmentUrl && attachments.length === 0) {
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
      teacherName,
      summary,
      content,
      attachmentUrl: attachmentUrl || (attachments[0]?.url ?? ''),
      attachments,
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

  if (campusAddress.length < 3) {
    errors.push('Campus address must be at least 3 characters.');
  }
  if (classTimings.length < 3) {
    errors.push('Class timings must be at least 3 characters.');
  }
  if (whatsappNumber.length < 7) {
    errors.push('WhatsApp number must be at least 7 characters.');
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
