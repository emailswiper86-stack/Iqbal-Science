import type {
  BoardResultEntry,
  Grade,
  NoteSection,
  PublicFacultyMember,
  ResourceType,
  StudyNote,
  TopAchiever,
} from '../types/academy';
import { estimateReadTimeMinutes } from './notesLogic';

export type AcademicLevelLabel = 'Matriculation' | 'Intermediate' | 'Entry Test';

export function normalizeNoteLevel(grade: Grade | string): AcademicLevelLabel {
  const g = grade.trim();
  if (g === '9th' || g === '10th') {
    return 'Matriculation';
  }
  if (g === '11th' || g === '12th' || g === '1st Year' || g === '2nd Year') {
    return 'Intermediate';
  }
  return 'Entry Test';
}

export function normalizeNoteClass(grade: Grade | string): string {
  const g = grade.trim();
  if (g === '1st Year') return '11th';
  if (g === '2nd Year') return '12th';
  return g;
}

export interface MpaNoteCardMeta {
  level: AcademicLevelLabel;
  classLabel: string;
  resourceType: ResourceType;
  chapterLabel: string;
  readTimeMinutes: number;
}

export function deriveNoteCardMeta(note: StudyNote): MpaNoteCardMeta {
  const level = note.academicLevel || normalizeNoteLevel(note.grade);
  const classLabel = normalizeNoteClass(note.grade);
  const resourceType: ResourceType = note.resourceType || 'Chapter Notes';
  const chapterLabel =
    note.chapterLabel ||
    (level === 'Entry Test' ? 'Revision series' : `${note.grade} Notes`);
  const readTimeMinutes =
    note.readTimeMinutes ||
    (note.sections && note.sections.length > 0
      ? Math.max(8, note.sections.length * 3)
      : estimateReadTimeMinutes(note.content || note.summary));
  return {
    level,
    classLabel,
    resourceType,
    chapterLabel,
    readTimeMinutes,
  };
}

export interface MpaNoteFilterCriteria {
  query: string;
  levels: string[];
  subjects: string[];
  types: string[];
  classValue: string;
  sort: 'featured' | 'az' | 'subject' | 'level';
}

export function filterAndSortMpaNotes(
  notes: StudyNote[],
  criteria: MpaNoteFilterCriteria,
): StudyNote[] {
  const q = criteria.query.trim().toLowerCase();
  const filtered = notes.filter((note) => {
    const meta = deriveNoteCardMeta(note);
    if (criteria.levels.length > 0 && !criteria.levels.includes(meta.level)) {
      return false;
    }
    if (
      criteria.subjects.length > 0 &&
      !criteria.subjects.includes(note.subject)
    ) {
      return false;
    }
    if (
      criteria.types.length > 0 &&
      !criteria.types.includes(meta.resourceType)
    ) {
      return false;
    }
    if (criteria.classValue && meta.classLabel !== criteria.classValue) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      note.title,
      note.subject,
      meta.level,
      meta.classLabel,
      note.grade,
      meta.resourceType,
      note.summary,
      note.teacherName,
      note.chapterLabel || '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  const indexed = new Map<string, number>();
  notes.forEach((n, idx) => indexed.set(n.id, idx));

  return [...filtered].sort((a, b) => {
    if (criteria.sort === 'az') {
      return a.title.localeCompare(b.title);
    }
    if (criteria.sort === 'subject') {
      return (
        a.subject.localeCompare(b.subject) || a.title.localeCompare(b.title)
      );
    }
    if (criteria.sort === 'level') {
      return (
        deriveNoteCardMeta(a).level.localeCompare(deriveNoteCardMeta(b).level) ||
        a.title.localeCompare(b.title)
      );
    }
    return (
      Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
      (indexed.get(a.id) ?? 0) - (indexed.get(b.id) ?? 0)
    );
  });
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatInlineMarkdown(text: string): string {
  const escaped = escapeHtml(text);
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function markdownBlockToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }
    if (line.startsWith('### ')) {
      closeList();
      out.push(`<h3>${formatInlineMarkdown(line.slice(4))}</h3>`);
      continue;
    }
    if (line.startsWith('> ')) {
      closeList();
      out.push(
        `<div class="paper-callout">${formatInlineMarkdown(line.slice(2))}</div>`,
      );
      continue;
    }
    if (line.startsWith('- ') || line.startsWith('* ') || /^\d+\.\s/.test(line)) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      const itemText = line.replace(/^(-|\*|\d+\.)\s+/, '');
      out.push(`<li>${formatInlineMarkdown(itemText)}</li>`);
      continue;
    }
    closeList();
    out.push(`<p>${formatInlineMarkdown(line)}</p>`);
  }

  closeList();
  return out.join('');
}

export function buildReaderSectionsFromNote(note: StudyNote): NoteSection[] {
  const sections: NoteSection[] = [];
  const hasCustomSections = Boolean(note.sections && note.sections.length > 0);

  if (hasCustomSections && note.sections) {
    sections.push(...note.sections);
  } else {
    const raw = (note.content || '').replace(/\r\n/g, '\n').trim();

    if (raw) {
      const parts = raw.split(/\n(?=##\s+)/g);
      for (const part of parts) {
        const trimmed = part.trim();
        if (!trimmed) continue;
        if (trimmed.startsWith('## ')) {
          const newlineIdx = trimmed.indexOf('\n');
          const heading =
            newlineIdx === -1
              ? trimmed.slice(3).trim()
              : trimmed.slice(3, newlineIdx).trim();
          const body =
            newlineIdx === -1 ? '' : trimmed.slice(newlineIdx + 1).trim();
          sections.push({
            title: heading,
            subtitle: note.summary || `${note.subject} · ${note.grade}`,
            html: markdownBlockToHtml(body) || '<p>Review this section carefully.</p>',
          });
        } else {
          const cleanBody = trimmed.startsWith('# ')
            ? trimmed.slice(trimmed.indexOf('\n') + 1).trim()
            : trimmed;
          sections.push({
            title: 'Overview & Core Concepts',
            subtitle: note.summary || `${note.subject} · ${note.grade}`,
            html:
              markdownBlockToHtml(cleanBody) ||
              `<p>${escapeHtml(note.summary || note.title)}</p>`,
          });
        }
      }
    }
  }

  const attachments = note.attachments?.length
    ? note.attachments
    : note.attachmentUrl
      ? [
          {
            name: `${note.title} Study File`,
            url: note.attachmentUrl,
            mimeType: 'application/octet-stream',
            sizeBytes: 0,
          },
        ]
      : [];

  const alreadyHasAttachmentSlot = sections.some((sec) =>
    sec.html.includes('data-note-attachments="true"'),
  );

  if (attachments.length > 0 && !alreadyHasAttachmentSlot) {
    sections.push({
      title: 'Attached Study Materials',
      subtitle: 'Files and downloads published by the instructor',
      html: `<p>This resource includes ${attachments.length} attached study ${
        attachments.length === 1 ? 'file' : 'files'
      } prepared for ${escapeHtml(note.grade)} ${escapeHtml(note.subject)}.</p><div data-note-attachments="true"></div>`,
    });
  }

  if (sections.length === 0) {
    sections.push({
      title: note.title,
      subtitle: note.summary || `${note.subject} · ${note.grade}`,
      html: `<p>${escapeHtml(note.summary || 'Study guide prepared by Iqbal Science Academy.')}</p>`,
    });
  }

  return sections;
}

export function deriveAchieverCategories(achiever: TopAchiever): {
  program: 'matric' | 'intermediate' | 'mdcat' | 'ecat';
  achievement: 'merit' | 'position' | 'entry' | 'progress';
  year: string;
} {
  if (achiever.programCategory && achiever.achievementCategory) {
    return {
      program: achiever.programCategory,
      achievement: achiever.achievementCategory,
      year:
        achiever.academicYear ||
        achiever.session.match(/20\d{2}/)?.[0] ||
        '2026',
    };
  }
  const text = `${achiever.session} ${achiever.subjectHighlight} ${achiever.badge}`.toLowerCase();
  let program: 'matric' | 'intermediate' | 'mdcat' | 'ecat' = 'intermediate';
  if (text.includes('mdcat')) program = 'mdcat';
  else if (text.includes('ecat')) program = 'ecat';
  else if (text.includes('matric') || text.includes('9th') || text.includes('10th')) {
    program = 'matric';
  }

  let achievement: 'merit' | 'position' | 'entry' | 'progress' = 'merit';
  if (text.includes('position') || text.includes('topper')) achievement = 'position';
  else if (program === 'mdcat' || program === 'ecat' || text.includes('entry')) {
    achievement = 'entry';
  } else if (text.includes('progress') || text.includes('distinction')) {
    achievement = 'progress';
  }

  return {
    program,
    achievement,
    year:
      achiever.academicYear ||
      achiever.session.match(/20\d{2}/)?.[0] ||
      '2026',
  };
}

export function filterAchieverWallCards(
  achievers: TopAchiever[],
  programFilter: string,
  achievementFilter: string,
): TopAchiever[] {
  return achievers.filter((item) => {
    const cats = deriveAchieverCategories(item);
    const progMatch = programFilter === 'all' || cats.program === programFilter;
    const achMatch =
      achievementFilter === 'all' || cats.achievement === achievementFilter;
    return progMatch && achMatch;
  });
}

export function filterBoardResults(
  rows: BoardResultEntry[],
  criteria: { query: string; classFilter: string; yearFilter: string },
): BoardResultEntry[] {
  const term = criteria.query.trim().toLowerCase();
  return rows.filter((row) => {
    const haystack = [
      row.studentLabel,
      row.classLevel,
      row.board,
      row.marks,
      row.year,
      row.recognition,
    ]
      .join(' ')
      .toLowerCase();
    const matchTerm = !term || haystack.includes(term);
    const matchClass =
      criteria.classFilter === 'all' || row.classLevel === criteria.classFilter;
    const matchYear =
      criteria.yearFilter === 'all' || row.year === criteria.yearFilter;
    return matchTerm && matchClass && matchYear;
  });
}

export function filterFacultyMembers(
  members: PublicFacultyMember[],
  subjectFilter: string,
): PublicFacultyMember[] {
  if (!subjectFilter || subjectFilter === 'all') {
    return members;
  }
  return members.filter((m) => m.subjectKey === subjectFilter);
}

export function isVerifiedExternalUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
