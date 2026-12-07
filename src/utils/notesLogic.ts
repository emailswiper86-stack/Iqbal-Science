import type { Grade, StudyNote, Subject } from '../types/academy';

export interface NoteFilterOptions {
  query: string;
  subject: 'All' | Subject;
  grade: 'All' | Grade;
}

export function filterNotes(
  notes: StudyNote[],
  options: NoteFilterOptions,
): StudyNote[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  return notes.filter((note) => {
    if (options.subject !== 'All' && note.subject !== options.subject) {
      return false;
    }
    if (options.grade !== 'All' && note.grade !== options.grade) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }

    const haystack = [
      note.title,
      note.summary,
      note.subject,
      note.grade,
      note.teacherName,
      note.content,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function sortNotesByNewest(notes: StudyNote[]): StudyNote[] {
  return [...notes].sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export function sanitizePhoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

export function buildWhatsAppUrl(phone: string, noteTitle?: string): string {
  const digits = sanitizePhoneDigits(phone);
  const message = noteTitle
    ? `Assalam-o-Alaikum, I am a student at Iqbal Science Academy and have a question about the study notes: "${noteTitle}".`
    : `Assalam-o-Alaikum, I would like information about admissions and classes at Iqbal Science Academy.`;

  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function buildNoteShareUrl(originWithPath: string, noteId: string): string {
  try {
    const url = new URL(originWithPath);
    url.searchParams.set('note', noteId);
    return url.toString();
  } catch {
    const cleanBase = originWithPath.split('?')[0];
    return `${cleanBase}?note=${encodeURIComponent(noteId)}`;
  }
}

export function estimateReadTimeMinutes(content: string): number {
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 180));
}

export function formatAcademicDate(timestampMs: number): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) {
    return 'Recently updated';
  }
  return new Intl.DateTimeFormat('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(timestampMs));
}

export function extractNoteIdFromSearch(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const id = params.get('note');
    return id && id.trim().length > 0 ? id.trim() : null;
  } catch {
    return null;
  }
}
