import type { NoteAttachment, NoteSection, StudyNote } from '../types/academy';
import { buildReaderSectionsFromNote } from './mpaFilters';

export type AttachmentKind = 'pdf' | 'image' | 'text' | 'word' | 'other';

export interface ReaderPageDescriptor {
  id: string;
  kind: AttachmentKind | 'section';
  title: string;
  subtitle: string;
  html?: string;
  attachment?: NoteAttachment;
  pageNumber?: number;
  totalOfKind?: number;
}

export function detectAttachmentKind(
  att: Pick<NoteAttachment, 'mimeType' | 'name' | 'url'>,
): AttachmentKind {
  const mime = (att.mimeType || '').toLowerCase();
  const name = (att.name || '').toLowerCase();
  const url = (att.url || '').toLowerCase();

  if (
    mime === 'application/pdf' ||
    /\.pdf($|\?)/i.test(name) ||
    url.startsWith('data:application/pdf') ||
    /\.pdf($|\?)/i.test(url)
  ) {
    return 'pdf';
  }

  if (
    mime.startsWith('image/') ||
    /\.(jpe?g|png|webp|gif|bmp)($|\?)/i.test(name) ||
    url.startsWith('data:image/') ||
    /\.(jpe?g|png|webp|gif)($|\?)/i.test(url)
  ) {
    return 'image';
  }

  if (
    mime === 'application/msword' ||
    mime ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    /\.(docx?)($|\?)/i.test(name) ||
    url.startsWith('data:application/msword') ||
    url.startsWith(
      'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ) ||
    /\.(docx?)($|\?)/i.test(url)
  ) {
    return 'word';
  }

  if (
    mime.startsWith('text/') ||
    /\.txt($|\?)/i.test(name) ||
    url.startsWith('data:text/') ||
    /\.txt($|\?)/i.test(url)
  ) {
    return 'text';
  }

  return 'other';
}

export function normalizeNoteAttachments(
  note: Pick<StudyNote, 'title' | 'attachmentUrl' | 'attachments'>,
): NoteAttachment[] {
  if (note.attachments && note.attachments.length > 0) {
    return note.attachments.filter((a) => Boolean(a && a.url));
  }
  if (note.attachmentUrl && note.attachmentUrl.trim()) {
    const url = note.attachmentUrl.trim();
    let mimeType = 'application/octet-stream';
    if (url.startsWith('data:')) {
      const semi = url.indexOf(';');
      const comma = url.indexOf(',');
      const end = semi !== -1 && (comma === -1 || semi < comma) ? semi : comma;
      if (end > 5) {
        mimeType = url.slice(5, end);
      }
    } else if (/\.pdf($|\?)/i.test(url)) {
      mimeType = 'application/pdf';
    } else if (/\.txt($|\?)/i.test(url)) {
      mimeType = 'text/plain';
    } else if (/\.docx($|\?)/i.test(url)) {
      mimeType =
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    } else if (/\.doc($|\?)/i.test(url)) {
      mimeType = 'application/msword';
    } else if (/\.(jpe?g|png|webp|gif)($|\?)/i.test(url)) {
      mimeType = 'image/jpeg';
    }
    return [
      {
        name: `${note.title} Study File`,
        url,
        mimeType,
        sizeBytes: 0,
      },
    ];
  }
  return [];
}

function buildTextSectionsOnly(note: StudyNote): NoteSection[] {
  const withoutAttachmentPlaceholders: StudyNote = {
    ...note,
    attachmentUrl: '',
    attachments: [],
  };
  const hasExplicitSections = Boolean(note.sections && note.sections.length > 0);
  const hasContent = Boolean(note.content && note.content.trim().length > 0);
  if (!hasExplicitSections && !hasContent) {
    return [];
  }
  return buildReaderSectionsFromNote(withoutAttachmentPlaceholders).filter(
    (sec) => !sec.html.includes('data-note-attachments="true"'),
  );
}

export function buildReaderPages(note: StudyNote): ReaderPageDescriptor[] {
  const pages: ReaderPageDescriptor[] = [];
  const attachments = normalizeNoteAttachments(note);
  const textSections = buildTextSectionsOnly(note);

  textSections.forEach((sec, idx) => {
    pages.push({
      id: `section-${idx + 1}`,
      kind: 'section',
      title: sec.title,
      subtitle: sec.subtitle || note.summary || `${note.subject} · ${note.grade}`,
      html: sec.html,
    });
  });

  if (attachments.length > 0) {
    const kinds = attachments.map((att) => detectAttachmentKind(att));
    const counts: Record<AttachmentKind, number> = {
      pdf: 0,
      image: 0,
      text: 0,
      word: 0,
      other: 0,
    };
    for (const k of kinds) {
      counts[k] += 1;
    }

    const seen: Record<AttachmentKind, number> = {
      pdf: 0,
      image: 0,
      text: 0,
      word: 0,
      other: 0,
    };

    attachments.forEach((att, index) => {
      const kind = kinds[index];
      seen[kind] += 1;
      const num = seen[kind];
      const total = counts[kind];

      let title = att.name || 'Study Document';
      let subtitle = note.summary || `${note.subject} · ${note.grade}`;

      if (kind === 'image') {
        title = `Page ${num}`;
        subtitle =
          total > 1
            ? `${att.name || 'Handwritten scan'} · Page ${num} of ${total}`
            : att.name || 'Scanned study note';
      } else if (kind === 'pdf') {
        title = total > 1 ? `PDF Document ${num}` : 'PDF Document';
        subtitle = att.name || 'Embedded PDF study guide';
      } else if (kind === 'text') {
        title = total > 1 ? `Text Note ${num}` : 'Text Document';
        subtitle = att.name || 'Plain text study notes';
      } else if (kind === 'word') {
        title = total > 1 ? `Word Document ${num}` : 'Word Document';
        subtitle = att.name || 'Microsoft Word study document';
      }

      pages.push({
        id: `att-${index + 1}`,
        kind,
        title,
        subtitle,
        attachment: att,
        pageNumber: kind === 'image' ? num : undefined,
        totalOfKind: total,
      });
    });
  }

  if (pages.length === 0) {
    pages.push({
      id: 'section-fallback',
      kind: 'section',
      title: note.title,
      subtitle: note.summary || `${note.subject} · ${note.grade}`,
      html: `<p>${escapeSimpleHtml(
        note.summary || 'Study guide prepared by Iqbal Science Academy.',
      )}</p>`,
    });
  }

  return pages;
}

function escapeSimpleHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function canUseGoogleDocsViewer(resolvedUrl: string): boolean {
  if (!resolvedUrl) return false;
  try {
    const parsed = new URL(resolvedUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function buildGoogleDocsViewerUrl(resolvedUrl: string): string {
  return `https://docs.google.com/gview?url=${encodeURIComponent(
    resolvedUrl,
  )}&embedded=true`;
}

export function clampReaderFontSize(nextSize: number): number {
  if (!Number.isFinite(nextSize)) return 15;
  return Math.max(12, Math.min(21, Math.round(nextSize)));
}

export function clampImageZoom(nextZoom: number): number {
  if (!Number.isFinite(nextZoom)) return 100;
  return Math.max(75, Math.min(250, Math.round(nextZoom)));
}

export function isImageZoomPage(kind: ReaderPageDescriptor['kind']): boolean {
  return kind === 'image';
}

export function resolveActiveDownloadTarget(
  note: StudyNote,
  currentPage: ReaderPageDescriptor | undefined,
): {
  mode: 'attachment' | 'text-export';
  filename: string;
  attachment?: NoteAttachment;
} {
  if (currentPage?.attachment) {
    return {
      mode: 'attachment',
      filename: currentPage.attachment.name || `${note.title}`,
      attachment: currentPage.attachment,
    };
  }
  const attachments = normalizeNoteAttachments(note);
  if (attachments.length > 0) {
    return {
      mode: 'attachment',
      filename: attachments[0].name || `${note.title}`,
      attachment: attachments[0],
    };
  }
  const safeSlug = note.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return {
    mode: 'text-export',
    filename: `${safeSlug || 'isa-study-note'}.txt`,
  };
}

function stripHtmlToPlainText(html: string): string {
  return html
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<\/li>/gi, '')
    .replace(/<\/(p|h1|h2|h3|h4|div|ul|ol)>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildNoteTextExport(
  note: StudyNote,
  pages: ReaderPageDescriptor[],
): string {
  const header = [
    `IQBAL SCIENCE ACADEMY — STUDY NOTES`,
    `Title: ${note.title}`,
    `Subject: ${note.subject} | Class: ${note.grade}`,
    `Author: ${note.teacherName}`,
    note.summary ? `Summary: ${note.summary}` : '',
    '='.repeat(48),
  ]
    .filter(Boolean)
    .join('\n');

  const sectionBlocks = pages
    .filter((p) => p.kind === 'section' && p.html)
    .map((p, i) => `## ${i + 1}. ${p.title}\n\n${stripHtmlToPlainText(p.html || '')}`);

  if (sectionBlocks.length === 0 && note.content) {
    sectionBlocks.push(note.content.trim());
  }

  return `${header}\n\n${sectionBlocks.join('\n\n')}\n`;
}
