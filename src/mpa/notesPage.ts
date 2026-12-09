import {
  fetchNoteById,
  subscribeMergedAcademyBundle,
} from '../lib/academyService';
import {
  formatBytes,
  readTextFromUrlOrData,
  resolveRenderableUrl,
  triggerAttachmentDownload,
  triggerTextContentDownload,
} from '../lib/storageService';
import type { NoteAttachment, StudyNote } from '../types/academy';
import {
  deriveNoteCardMeta,
  filterAndSortMpaNotes,
} from '../utils/mpaFilters';
import { extractNoteIdFromSearch } from '../utils/notesLogic';
import {
  buildGoogleDocsViewerUrl,
  buildNoteTextExport,
  buildReaderPages,
  canUseGoogleDocsViewer,
  clampImageZoom,
  clampReaderFontSize,
  isImageZoomPage,
  normalizeNoteAttachments,
  resolveActiveDownloadTarget,
  type ReaderPageDescriptor,
} from '../utils/readerEngine';
import { mountTeacherPortal, updatePortalBundle } from './portalMount';
import {
  applySharedBranding,
  escapeHtml,
  initSharedShell,
  refreshLucideIcons,
  refreshReveals,
} from './sharedShell';

interface CoverTheme {
  cover: string;
  cover2: string;
  accent: string;
  light: string;
  icon: string;
  svg: string;
}

const SEED_COVERS: Record<string, CoverTheme> = {
  'cell-structure': {
    cover: '#176B70',
    cover2: '#082B45',
    accent: '#A7D5B8',
    light: '#F2F6EB',
    icon: 'dna',
    svg: '<svg viewBox="0 0 160 110" fill="none" aria-hidden="true"><circle cx="79" cy="55" r="39" stroke="currentColor" stroke-width="1.3"/><circle cx="79" cy="55" r="27" stroke="currentColor" stroke-dasharray="3 4"/><path d="M60 34c19-20 44 7 27 22-17 15-4 30 13 19 15-10 8-26-5-28-17-3-23 18-6 28" stroke="currentColor" stroke-width="2"/><circle cx="79" cy="55" r="6" fill="currentColor" opacity=".65"/><path d="M118 25l13-9M28 79l-13 9M120 82l14 8" stroke="currentColor"/></svg>',
  },
  'chemical-bonding': {
    cover: '#245C9B',
    cover2: '#101E43',
    accent: '#83C5EF',
    light: '#EFF6FC',
    icon: 'atom',
    svg: '<svg viewBox="0 0 160 110" fill="none" aria-hidden="true"><path d="M33 55c0-26 94-26 94 0s-94 26-94 0Z" stroke="currentColor" stroke-width="1.4"/><path d="M48 24c24 9 40 53 64 62M112 24C88 33 72 77 48 86" stroke="currentColor" stroke-width="1.3"/><circle cx="80" cy="55" r="7" fill="currentColor"/><circle cx="39" cy="55" r="5" fill="currentColor"/><circle cx="121" cy="55" r="5" fill="currentColor"/></svg>',
  },
  'laws-of-motion': {
    cover: '#285A9E',
    cover2: '#101F43',
    accent: '#9AC7F1',
    light: '#F0F5FC',
    icon: 'orbit',
    svg: '<svg viewBox="0 0 160 110" fill="none" aria-hidden="true"><path d="M17 84h126M26 84V24M26 84l18-10" stroke="currentColor" stroke-width="1.5"/><path d="M36 73c19-1 25-35 44-35 16 0 23 18 43-17" stroke="currentColor" stroke-width="2"/><path d="M111 21l12 0-1 12" stroke="currentColor" stroke-width="1.4"/><circle cx="80" cy="38" r="5" fill="currentColor"/></svg>',
  },
  trigonometry: {
    cover: '#906D2B',
    cover2: '#2D2532',
    accent: '#F0D58C',
    light: '#FFF8E7',
    icon: 'function-square',
    svg: '<svg viewBox="0 0 160 110" fill="none" aria-hidden="true"><path d="M25 85h108M39 85V17M39 85l77-57" stroke="currentColor" stroke-width="1.4"/><path d="M39 85h34a34 34 0 0 0-34-34" stroke="currentColor" stroke-width="1.5"/><path d="M73 85V51" stroke="currentColor" stroke-dasharray="3 3"/><path d="M73 51l43-23" stroke="currentColor" stroke-width="1.3"/></svg>',
  },
  'human-physiology': {
    cover: '#236D62',
    cover2: '#082D3C',
    accent: '#E4B96D',
    light: '#F3F3E9',
    icon: 'heart-pulse',
    svg: '<svg viewBox="0 0 160 110" fill="none" aria-hidden="true"><path d="M80 91S20 54 39 29c12-15 31-7 41 8 10-15 29-23 41-8 19 25-41 62-41 62Z" stroke="currentColor" stroke-width="1.5"/><path d="M21 57h24l9-14 14 28 12-20 8 6h51" stroke="currentColor" stroke-width="1.4"/></svg>',
  },
  'mole-concept': {
    cover: '#3C6485',
    cover2: '#172B4A',
    accent: '#E4C06E',
    light: '#F4F5F0',
    icon: 'test-tube',
    svg: '<svg viewBox="0 0 160 110" fill="none" aria-hidden="true"><path d="M63 17h34M72 17v31L44 87a8 8 0 0 0 7 12h58a8 8 0 0 0 7-12L88 48V17" stroke="currentColor" stroke-width="1.5"/><path d="M56 78h48M67 64h27" stroke="currentColor" stroke-width="1.2"/><circle cx="73" cy="75" r="3" fill="currentColor"/></svg>',
  },
  'physics-formula': {
    cover: '#345B9B',
    cover2: '#111F3C',
    accent: '#F0D07D',
    light: '#F1F5FA',
    icon: 'sigma',
    svg: '<svg viewBox="0 0 160 110" fill="none" aria-hidden="true"><path d="M25 80h110M35 80V22M35 80l26-16 27-13 40-36" stroke="currentColor" stroke-width="1.4"/><path d="M45 63l14 1M75 49l14 1M111 22l17-5-5 16" stroke="currentColor" stroke-width="1.5"/><circle cx="61" cy="64" r="4" fill="currentColor"/><circle cx="88" cy="51" r="4" fill="currentColor"/></svg>',
  },
  'english-comprehension': {
    cover: '#626E7E',
    cover2: '#232D3C',
    accent: '#E9D39B',
    light: '#F6F4ED',
    icon: 'book-a',
    svg: '<svg viewBox="0 0 160 110" fill="none" aria-hidden="true"><path d="M24 27c22-7 39-3 56 8v60c-17-11-34-15-56-8V27ZM136 27c-22-7-39-3-56 8v60c17-11 34-15 56-8V27Z" stroke="currentColor" stroke-width="1.5"/><path d="M34 43c13-3 23-1 34 4M34 55c13-3 23-1 34 4M92 47c11-5 21-7 34-4M92 59c11-5 21-7 34-4" stroke="currentColor" stroke-width="1.2"/></svg>',
  },
};

const SUBJECT_COVERS: Record<string, CoverTheme> = {
  Biology: SEED_COVERS['cell-structure'],
  Chemistry: SEED_COVERS['chemical-bonding'],
  Physics: SEED_COVERS['laws-of-motion'],
  Mathematics: SEED_COVERS['trigonometry'],
  English: SEED_COVERS['english-comprehension'],
  'Computer Science': {
    cover: '#1D5282',
    cover2: '#0B1E38',
    accent: '#78C2F4',
    light: '#EFF6FC',
    icon: 'cpu',
    svg: '<svg viewBox="0 0 160 110" fill="none" aria-hidden="true"><rect x="46" y="25" width="68" height="60" rx="4" stroke="currentColor" stroke-width="1.5"/><rect x="62" y="40" width="36" height="30" rx="2" stroke="currentColor" stroke-width="1.2"/><path d="M32 42h14M32 55h14M32 68h14M114 42h14M114 55h14M114 68h14" stroke="currentColor" stroke-width="1.4"/></svg>',
  },
};

function getCoverTheme(note: StudyNote): CoverTheme {
  return (
    SEED_COVERS[note.id] ||
    SUBJECT_COVERS[note.subject] ||
    SEED_COVERS['cell-structure']
  );
}

function getResourceIcon(type: string): string {
  switch (type) {
    case 'Solved Exercises':
      return 'list-checks';
    case 'Revision Notes':
      return 'refresh-cw';
    case 'Formula Sheet':
      return 'file-spreadsheet';
    case 'MCQ Practice':
      return 'check-square';
    default:
      return 'file-text';
  }
}

function bootstrapNotesPage(): void {
  initSharedShell();
  mountTeacherPortal();

  const searchInput = document.getElementById(
    'resourceSearch',
  ) as HTMLInputElement | null;
  const classFilter = document.getElementById(
    'classFilter',
  ) as HTMLSelectElement | null;
  const sortSelect = document.getElementById(
    'sortSelect',
  ) as HTMLSelectElement | null;
  const resultCount = document.getElementById('resultCount');
  const emptyState = document.getElementById('emptyState');
  const activeFilters = document.getElementById('activeFilters');
  const resourceGrid = document.getElementById('resourceGrid');
  const filterPanel = document.getElementById('filterPanel');
  const filterOpen = document.getElementById('filterOpen');
  const filterClose = document.getElementById('filterClose');
  const clearFilters = document.getElementById('clearFilters');

  const overlay = document.getElementById('readerOverlay');
  const dialog = overlay?.querySelector<HTMLElement>('.reader-dialog') ?? null;
  const paperWrap = document.getElementById('readerPaperWrap');
  const paper = document.getElementById('readerPaper');
  const paperContent = document.getElementById('paperContent');
  const tocList = document.getElementById('tocList');
  const readerToc = document.getElementById('readerToc');
  const readerTools = overlay?.querySelector<HTMLElement>('.reader-tools') ?? null;
  const readerInfo = overlay?.querySelector<HTMLElement>('.reader-info') ?? null;
  const closeReaderBtn = document.getElementById('closeReader');
  const prevSectionBtn = document.getElementById(
    'prevSection',
  ) as HTMLButtonElement | null;
  const nextSectionBtn = document.getElementById(
    'nextSection',
  ) as HTMLButtonElement | null;
  const fontDownBtn = document.getElementById(
    'fontDown',
  ) as HTMLButtonElement | null;
  const fontUpBtn = document.getElementById(
    'fontUp',
  ) as HTMLButtonElement | null;
  const mobileTocToggle = document.getElementById('mobileTocToggle');
  const fullscreenBtn = document.getElementById(
    'fullscreenReader',
  ) as HTMLButtonElement | null;

  // Inject crisp "Download File" buttons into .reader-tools and .reader-info without mutating notes.html
  let readerDownloadBtn = document.getElementById(
    'readerDownloadBtn',
  ) as HTMLButtonElement | null;
  if (!readerDownloadBtn && readerTools) {
    readerDownloadBtn = document.createElement('button');
    readerDownloadBtn.id = 'readerDownloadBtn';
    readerDownloadBtn.type = 'button';
    readerDownloadBtn.className = 'tool-button reader-download-btn';
    readerDownloadBtn.setAttribute('aria-label', 'Download file');
    readerDownloadBtn.title = 'Download file';
    readerDownloadBtn.innerHTML =
      '<i data-lucide="download"></i><span>Download File</span>';
    if (fullscreenBtn && fullscreenBtn.parentElement === readerTools) {
      readerTools.insertBefore(readerDownloadBtn, fullscreenBtn);
    } else {
      readerTools.appendChild(readerDownloadBtn);
    }
  }

  let readerSideDownloadBtn = document.getElementById(
    'readerSideDownloadBtn',
  ) as HTMLButtonElement | null;
  if (!readerSideDownloadBtn && readerInfo) {
    const block = document.createElement('div');
    block.className = 'info-block reader-info-download';
    readerSideDownloadBtn = document.createElement('button');
    readerSideDownloadBtn.id = 'readerSideDownloadBtn';
    readerSideDownloadBtn.type = 'button';
    readerSideDownloadBtn.className = 'reader-side-download';
    readerSideDownloadBtn.innerHTML =
      '<i data-lucide="download"></i><span>Download File</span>';
    block.appendChild(readerSideDownloadBtn);
    readerInfo.appendChild(block);
  }

  let allNotes: StudyNote[] = [];
  let subjectShortcut = '';
  let activeNote: StudyNote | null = null;
  let activePages: ReaderPageDescriptor[] = [];
  let activePageIdx = 0;
  let previousFocus: HTMLElement | null = null;
  let baseFontSize = 15;
  let imageZoomPercent = 100;
  let deepLinkNoteId = extractNoteIdFromSearch(window.location.search);
  let renderToken = 0;
  let openRequestToken = 0;
  let activeObjectUrls: string[] = [];

  const cleanupObjectUrls = () => {
    for (const url of activeObjectUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore already revoked URLs
      }
    }
    activeObjectUrls = [];
  };

  const selectedValues = (name: string): string[] =>
    Array.from(
      document.querySelectorAll<HTMLInputElement>(
        `input[name="${name}"]:checked`,
      ),
    ).map((input) => input.value);

  const syncSubjectTiles = (activeSubject: string) => {
    document
      .querySelectorAll<HTMLButtonElement>('.subject-tile')
      .forEach((tile) => {
        const isActive = tile.dataset.subject === activeSubject;
        tile.classList.toggle('active', isActive);
        tile.setAttribute('aria-pressed', String(isActive));
      });
  };

  const renderActiveChips = (
    levels: string[],
    subjects: string[],
    types: string[],
    classVal: string,
    query: string,
  ) => {
    if (!activeFilters) return;
    activeFilters.innerHTML = '';
    const chips: Array<{ label: string; remove: () => void }> = [
      ...levels.map((v) => ({
        label: v,
        remove: () => {
          const el = document.querySelector<HTMLInputElement>(
            `input[name="level"][value="${CSS.escape(v)}"]`,
          );
          if (el) el.checked = false;
        },
      })),
      ...subjects.map((v) => ({
        label: v,
        remove: () => {
          const el = document.querySelector<HTMLInputElement>(
            `input[name="subject"][value="${CSS.escape(v)}"]`,
          );
          if (el) el.checked = false;
          if (subjectShortcut === v) {
            subjectShortcut = '';
            syncSubjectTiles('');
          }
        },
      })),
      ...types.map((v) => ({
        label: v,
        remove: () => {
          const el = document.querySelector<HTMLInputElement>(
            `input[name="type"][value="${CSS.escape(v)}"]`,
          );
          if (el) el.checked = false;
        },
      })),
    ];

    if (classVal) {
      chips.push({
        label: classVal,
        remove: () => {
          if (classFilter) classFilter.value = '';
        },
      });
    }
    if (query.trim()) {
      chips.push({
        label: `“${query.trim()}”`,
        remove: () => {
          if (searchInput) searchInput.value = '';
        },
      });
    }

    for (const chip of chips) {
      const span = document.createElement('span');
      span.className = 'filter-chip';
      span.textContent = chip.label;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', `Remove ${chip.label} filter`);
      btn.innerHTML = '<i data-lucide="x"></i>';
      btn.addEventListener('click', () => {
        chip.remove();
        renderLibrary();
      });
      span.appendChild(btn);
      activeFilters.appendChild(span);
    }
    refreshLucideIcons(activeFilters);
  };

  const renderFeaturedEditorial = () => {
    const featuredNote =
      allNotes.find((n) => n.featured) || allNotes[0] || null;
    if (!featuredNote) return;

    const meta = deriveNoteCardMeta(featuredNote);
    const section = document.querySelector<HTMLElement>('.featured-section');
    if (!section) return;

    const badge = section.querySelector<HTMLElement>('.featured-badge');
    if (badge) {
      badge.textContent = `Featured resource · ${featuredNote.subject}`;
    }
    const coverTop = section.querySelector<HTMLElement>('.featured-cover-top');
    if (coverTop) {
      coverTop.innerHTML = `<span>ISA · ${escapeHtml(
        featuredNote.subject,
      )}</span><span>Vol. 01</span>`;
    }
    const coverSmall = section.querySelector<HTMLElement>('.featured-cover small');
    if (coverSmall) {
      coverSmall.textContent = featuredNote.title;
    }
    const coverBottom = section.querySelector<HTMLElement>(
      '.featured-cover-bottom',
    );
    if (coverBottom) {
      coverBottom.innerHTML = `<span>${escapeHtml(meta.level)}</span><span>${escapeHtml(
        meta.chapterLabel,
      )}</span>`;
    }
    const copyDesc = section.querySelector<HTMLElement>(
      '.featured-copy .section-copy',
    );
    if (copyDesc && featuredNote.summary) {
      copyDesc.textContent = featuredNote.summary;
    }
    const factVals = section.querySelectorAll<HTMLElement>(
      '.featured-fact strong',
    );
    if (factVals[0]) {
      factVals[0].textContent = `${meta.level} · ${meta.classLabel}`;
    }
    if (factVals[1]) factVals[1].textContent = featuredNote.subject;
    if (factVals[2]) factVals[2].textContent = meta.resourceType;

    const openBtn = section.querySelector<HTMLButtonElement>('[data-open-reader]');
    if (openBtn) {
      openBtn.setAttribute('data-open-reader', featuredNote.id);
    }
  };

  const renderLibrary = () => {
    if (!resourceGrid || !emptyState) return;
    const query = searchInput?.value || '';
    const levels = selectedValues('level');
    const subjects = selectedValues('subject');
    const types = selectedValues('type');
    const classValue = classFilter?.value || '';
    const sort =
      (sortSelect?.value as 'featured' | 'az' | 'subject' | 'level') ||
      'featured';

    const filtered = filterAndSortMpaNotes(allNotes, {
      query,
      levels,
      subjects,
      types,
      classValue,
      sort,
    });

    resourceGrid
      .querySelectorAll('.resource-card')
      .forEach((node) => node.remove());

    for (const note of filtered) {
      const meta = deriveNoteCardMeta(note);
      const theme = getCoverTheme(note);
      const attachments = normalizeNoteAttachments(note);
      const isFeaturedCard = Boolean(note.featured) && sort === 'featured';

      const article = document.createElement('article');
      article.className = `resource-card${isFeaturedCard ? ' featured' : ''}`;
      article.dataset.id = note.id;
      article.dataset.subject = note.subject;
      article.dataset.level = meta.level;
      article.dataset.class = meta.classLabel;
      article.dataset.type = meta.resourceType;
      article.dataset.title = note.title;

      const attBadge =
        attachments.length > 0
          ? `<span><i data-lucide="paperclip"></i>${attachments.length} file${
              attachments.length === 1 ? '' : 's'
            }</span>`
          : '';

      article.innerHTML = `
        <div class="cover" style="--cover:${theme.cover};--cover2:${theme.cover2};--cover-accent:${theme.accent};--cover-light:${theme.light}">
          <div class="cover-top"><span>ISA · ${escapeHtml(
            note.subject.toUpperCase(),
          )}</span><span class="cover-seal"><i data-lucide="${theme.icon}"></i></span></div>
          <div class="cover-art">${theme.svg}</div>
          <h3 class="cover-title">${escapeHtml(note.title)}</h3>
          <div class="cover-bottom"><span>${escapeHtml(
            meta.chapterLabel,
          )}</span><span>${
            note.isSeed ? 'Study edition' : escapeHtml(meta.classLabel)
          }</span></div>
        </div>
        <div class="resource-info">
          <div class="resource-meta"><span class="resource-tag">${escapeHtml(
            note.subject,
          )}</span><span class="resource-tag level">${escapeHtml(
            meta.level,
          )} · ${escapeHtml(meta.classLabel)}</span></div>
          <h3>${escapeHtml(note.title)}</h3>
          <p>${escapeHtml(note.summary)}</p>
          <div class="resource-details">
            <span><i data-lucide="${getResourceIcon(
              meta.resourceType,
            )}"></i>${escapeHtml(meta.resourceType)}</span>
            <span><i data-lucide="clock-3"></i>${meta.readTimeMinutes} min read</span>
            ${attBadge}
          </div>
          <button class="read-link" type="button" data-open-reader="${escapeHtml(
            note.id,
          )}">Read notes <i data-lucide="arrow-up-right"></i></button>
        </div>
      `;
      resourceGrid.insertBefore(article, emptyState);
    }

    if (resultCount) {
      resultCount.textContent = String(filtered.length).padStart(2, '0');
    }
    emptyState.classList.toggle('show', filtered.length === 0);
    renderActiveChips(levels, subjects, types, classValue, query);
    refreshLucideIcons(resourceGrid);
  };

  const syncDownloadButtons = () => {
    if (!activeNote) return;
    const currentPage = activePages[activePageIdx];
    const target = resolveActiveDownloadTarget(activeNote, currentPage);
    const labelText =
      target.mode === 'attachment' ? 'Download File' : 'Download Notes (.txt)';
    if (readerDownloadBtn) {
      const span = readerDownloadBtn.querySelector('span');
      if (span) span.textContent = labelText;
      readerDownloadBtn.title = `Download ${target.filename}`;
      readerDownloadBtn.setAttribute('aria-label', `Download ${target.filename}`);
    }
    if (readerSideDownloadBtn) {
      const span = readerSideDownloadBtn.querySelector('span');
      if (span) span.textContent = labelText;
      readerSideDownloadBtn.title = `Download ${target.filename}`;
    }
  };

  const handleReaderDownload = async () => {
    if (!activeNote) return;
    const currentPage = activePages[activePageIdx];
    const target = resolveActiveDownloadTarget(activeNote, currentPage);
    if (target.mode === 'attachment' && target.attachment) {
      const ok = await triggerAttachmentDownload(
        target.attachment.url,
        target.filename,
        target.attachment.mimeType,
      );
      if (!ok) {
        const exportTxt = buildNoteTextExport(activeNote, activePages);
        triggerTextContentDownload(exportTxt, `${activeNote.title}.txt`);
      }
      return;
    }
    const exportTxt = buildNoteTextExport(activeNote, activePages);
    triggerTextContentDownload(exportTxt, target.filename);
  };

  readerDownloadBtn?.addEventListener('click', () => {
    void handleReaderDownload();
  });
  readerSideDownloadBtn?.addEventListener('click', () => {
    void handleReaderDownload();
  });

  const syncZoomAndFontControls = () => {
    const currentPage = activePages[activePageIdx];
    const imageMode = Boolean(currentPage && isImageZoomPage(currentPage.kind));
    if (fontDownBtn) {
      fontDownBtn.setAttribute(
        'aria-label',
        imageMode ? 'Zoom out image' : 'Decrease text size',
      );
      fontDownBtn.title = imageMode ? 'Zoom out image' : 'Decrease text size';
    }
    if (fontUpBtn) {
      fontUpBtn.setAttribute(
        'aria-label',
        imageMode ? 'Zoom in image' : 'Increase text size',
      );
      fontUpBtn.title = imageMode ? 'Zoom in image' : 'Increase text size';
    }
    if (imageMode && paperContent) {
      const img = paperContent.querySelector<HTMLImageElement>('.reader-scan-img');
      if (img) {
        img.style.width = `${imageZoomPercent}%`;
        img.classList.toggle('is-zoomed', imageZoomPercent > 100);
      }
      const zoomBadge = paperContent.querySelector<HTMLElement>('[data-zoom-pct]');
      if (zoomBadge) {
        zoomBadge.textContent = `${imageZoomPercent}%`;
      }
    }
  };

  const syncFullscreenButtonState = () => {
    if (!fullscreenBtn || !overlay) return;
    const isNativeFs = Boolean(document.fullscreenElement);
    const isCssFs = overlay.classList.contains('reader-css-fullscreen');
    const isActive = isNativeFs || isCssFs;
    fullscreenBtn.classList.toggle('is-active', isActive);
    fullscreenBtn.setAttribute('aria-pressed', String(isActive));
    fullscreenBtn.title = isActive ? 'Exit fullscreen' : 'Toggle fullscreen';
    fullscreenBtn.innerHTML = isActive
      ? '<i data-lucide="minimize"></i>'
      : '<i data-lucide="maximize"></i>';
    refreshLucideIcons(fullscreenBtn);
  };

  const attachAttachmentActionListeners = (
    container: HTMLElement,
    attachment: NoteAttachment,
  ) => {
    container
      .querySelectorAll<HTMLElement>('[data-page-download]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          void triggerAttachmentDownload(
            attachment.url,
            attachment.name,
            attachment.mimeType,
          );
        });
      });

    container
      .querySelectorAll<HTMLElement>('[data-zoom-step]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const step = btn.getAttribute('data-zoom-step');
          if (step === 'reset') {
            imageZoomPercent = 100;
          } else {
            const delta = Number(step) || 0;
            imageZoomPercent = clampImageZoom(imageZoomPercent + delta);
          }
          syncZoomAndFontControls();
        });
      });

    const scanImg = container.querySelector<HTMLImageElement>('.reader-scan-img');
    if (scanImg) {
      scanImg.addEventListener('dblclick', () => {
        imageZoomPercent = imageZoomPercent === 100 ? 150 : 100;
        syncZoomAndFontControls();
      });

      let lastTapTime = 0;
      scanImg.addEventListener(
        'touchend',
        () => {
          const now = Date.now();
          if (now - lastTapTime < 320 && now - lastTapTime > 0) {
            imageZoomPercent = 100;
            syncZoomAndFontControls();
            lastTapTime = 0;
          } else {
            lastTapTime = now;
          }
        },
        { passive: true },
      );
    }
  };

  const hydrateDocumentPage = async (
    slot: HTMLElement,
    page: ReaderPageDescriptor,
    note: StudyNote,
    token: number,
  ) => {
    const att = page.attachment;
    if (!att) return;

    slot.innerHTML =
      '<div style="font:9px var(--mono);color:#6B7D8B;letter-spacing:.08em;text-transform:uppercase;padding:18px 0">Loading document…</div>';

    const resolved = await resolveRenderableUrl(att.url, att.mimeType);
    if (token !== renderToken) {
      if (resolved.objectUrl) URL.revokeObjectURL(resolved.objectUrl);
      return;
    }
    if (resolved.objectUrl) {
      activeObjectUrls.push(resolved.objectUrl);
    }

    const sizeText = att.sizeBytes ? ` · ${formatBytes(att.sizeBytes)}` : '';
    const safeName = escapeHtml(att.name || page.title || 'Study Document');

    if (!resolved.renderUrl) {
      slot.innerHTML = `
        <div class="paper-callout">
          <strong>${safeName}</strong>${escapeHtml(sizeText)}<br>
          <small>This attachment is cached locally on the device where it was uploaded and is unavailable on this browser.</small>
        </div>
      `;
      return;
    }

    if (page.kind === 'pdf') {
      slot.innerHTML = `
        <div class="reader-doc-bar">
          <div class="reader-doc-meta">
            <strong>${safeName}</strong>
            <span>PDF Document${escapeHtml(sizeText)}</span>
          </div>
          <div class="reader-doc-actions">
            <a class="reader-inline-btn secondary" href="${escapeHtml(
              resolved.renderUrl,
            )}" target="_blank" rel="noopener noreferrer">Open in Tab</a>
            <button class="reader-inline-btn" type="button" data-page-download="true">Download PDF</button>
          </div>
        </div>
        <div class="reader-pdf-shell">
          <object class="reader-pdf-frame" data="${escapeHtml(
            resolved.renderUrl,
          )}" type="application/pdf" aria-label="${safeName}">
            <div class="reader-doc-fallback">
              <span class="reader-doc-badge">PDF Study Document</span>
              <h4>${safeName}</h4>
              <p>Your current browser prefers opening PDF files in its native full-screen viewer rather than embedding inline.</p>
              <div class="reader-doc-actions" style="justify-content:center">
                <a class="reader-inline-btn secondary" href="${escapeHtml(
                  resolved.renderUrl,
                )}" target="_blank" rel="noopener noreferrer">Open PDF Full View</a>
                <button class="reader-inline-btn" type="button" data-page-download="true">Download PDF</button>
              </div>
            </div>
          </object>
          <div class="reader-pdf-mobile-hint">
            <span>On mobile browsers that restrict inline PDFs, open directly below:</span>
            <a class="reader-inline-btn secondary" href="${escapeHtml(
              resolved.renderUrl,
            )}" target="_blank" rel="noopener noreferrer">Open PDF Full View</a>
          </div>
        </div>
      `;
      attachAttachmentActionListeners(slot, att);
      return;
    }

    if (page.kind === 'image') {
      slot.innerHTML = `
        <div class="reader-doc-bar">
          <div class="reader-doc-meta">
            <strong>${escapeHtml(page.title)} · ${safeName}</strong>
            <span>Handwritten / Scanned Page${escapeHtml(sizeText)} · Zoom: <strong data-zoom-pct>${imageZoomPercent}%</strong></span>
          </div>
          <div class="reader-doc-actions">
            <button class="reader-inline-btn secondary" type="button" data-zoom-step="-25">−</button>
            <button class="reader-inline-btn secondary" type="button" data-zoom-step="reset">Reset 100%</button>
            <button class="reader-inline-btn secondary" type="button" data-zoom-step="25">+</button>
            <button class="reader-inline-btn" type="button" data-page-download="true">Download</button>
          </div>
        </div>
        <div class="reader-image-stage">
          <img class="reader-scan-img${
            imageZoomPercent > 100 ? ' is-zoomed' : ''
          }" src="${escapeHtml(
            resolved.renderUrl,
          )}" alt="${safeName}" style="width:${imageZoomPercent}%">
        </div>
      `;
      attachAttachmentActionListeners(slot, att);
      syncZoomAndFontControls();
      return;
    }

    if (page.kind === 'text') {
      let textContent = '';
      try {
        textContent = await readTextFromUrlOrData(
          resolved.rawResolvedUrl || att.url,
        );
      } catch {
        textContent = '';
      }
      if (token !== renderToken) return;

      slot.innerHTML = `
        <div class="reader-doc-bar">
          <div class="reader-doc-meta">
            <strong>${safeName}</strong>
            <span>Text Document${escapeHtml(sizeText)}</span>
          </div>
          <div class="reader-doc-actions">
            <button class="reader-inline-btn" type="button" data-page-download="true">Download .txt</button>
          </div>
        </div>
        <pre class="reader-txt-pre">${escapeHtml(
          textContent || 'Unable to decode text preview. Use Download .txt above.',
        )}</pre>
      `;
      attachAttachmentActionListeners(slot, att);
      return;
    }

    if (page.kind === 'word') {
      const canEmbedGview = canUseGoogleDocsViewer(resolved.rawResolvedUrl);
      if (canEmbedGview) {
        const gviewUrl = buildGoogleDocsViewerUrl(resolved.rawResolvedUrl);
        slot.innerHTML = `
          <div class="reader-doc-bar">
            <div class="reader-doc-meta">
              <strong>${safeName}</strong>
              <span>Microsoft Word Document${escapeHtml(sizeText)}</span>
            </div>
            <div class="reader-doc-actions">
              <a class="reader-inline-btn secondary" href="${escapeHtml(
                resolved.rawResolvedUrl,
              )}" target="_blank" rel="noopener noreferrer">Open Raw File</a>
              <button class="reader-inline-btn" type="button" data-page-download="true">Download Word File</button>
            </div>
          </div>
          <div class="reader-pdf-shell">
            <iframe class="reader-doc-frame" src="${escapeHtml(
              gviewUrl,
            )}" title="${safeName}"></iframe>
            <div class="reader-pdf-mobile-hint">
              <span>If the embedded preview takes a moment to render, download a copy directly:</span>
              <button class="reader-inline-btn secondary" type="button" data-page-download="true">Download ${safeName}</button>
            </div>
          </div>
        `;
      } else {
        const extLabel = /\.doc$/i.test(att.name || '') ? 'DOC' : 'DOCX';
        slot.innerHTML = `
          <div class="reader-doc-fallback">
            <span class="reader-doc-badge">Microsoft Word · ${extLabel}</span>
            <h4>${safeName}</h4>
            <p>${escapeHtml(
              note.summary ||
                'This Word document is stored locally for fast offline access. Download to open it in Microsoft Word, LibreOffice, or Google Docs.',
            )}${sizeText ? ` (${escapeHtml(sizeText.slice(3))})` : ''}</p>
            <div class="reader-doc-actions" style="justify-content:center">
              <button class="reader-inline-btn" type="button" data-page-download="true">Download & Open ${extLabel}</button>
            </div>
          </div>
        `;
      }
      attachAttachmentActionListeners(slot, att);
      return;
    }

    slot.innerHTML = `
      <div class="paper-callout" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div><strong>${safeName}</strong>${escapeHtml(sizeText)}</div>
        <button class="reader-inline-btn" type="button" data-page-download="true">Download File</button>
      </div>
    `;
    attachAttachmentActionListeners(slot, att);
  };

  const updateReaderView = () => {
    if (!activeNote || !paperContent || !tocList) return;
    const page = activePages[activePageIdx];
    if (!page) return;

    const meta = deriveNoteCardMeta(activeNote);
    cleanupObjectUrls();
    renderToken += 1;
    const currentToken = renderToken;

    if (page.kind === 'section') {
      paperContent.innerHTML = `
        <div class="paper-chapter">${String(activePageIdx + 1).padStart(
          2,
          '0',
        )} / ${activePages.length} · ${escapeHtml(activeNote.subject)}</div>
        <h2 class="paper-title" id="readerDialogTitle">${escapeHtml(
          activeNote.title,
        )}</h2>
        <p class="paper-subtitle">${escapeHtml(page.subtitle)}</p>
        <div class="paper-rule"></div>
        <div class="paper-content academic-prose"><h3>${escapeHtml(
          page.title,
        )}</h3>${page.html || ''}</div>
      `;
    } else {
      paperContent.innerHTML = `
        <div class="paper-chapter">${String(activePageIdx + 1).padStart(
          2,
          '0',
        )} / ${activePages.length} · ${escapeHtml(activeNote.subject)}</div>
        <h2 class="paper-title" id="readerDialogTitle">${escapeHtml(
          activeNote.title,
        )}</h2>
        <p class="paper-subtitle">${escapeHtml(page.subtitle)}</p>
        <div class="paper-rule"></div>
        <div class="paper-content" data-document-slot="true"></div>
      `;
      const docSlot = paperContent.querySelector<HTMLElement>(
        '[data-document-slot="true"]',
      );
      if (docSlot) {
        void hydrateDocumentPage(docSlot, page, activeNote, currentToken);
      }
    }

    const resNameEl = document.getElementById('readerResourceName');
    if (resNameEl) {
      resNameEl.textContent = `${activeNote.subject} / ${activeNote.title}`;
    }
    const paperSubEl = document.getElementById('paperSubject');
    if (paperSubEl) paperSubEl.textContent = activeNote.subject;
    const infoSubEl = document.getElementById('infoSubject');
    if (infoSubEl) infoSubEl.textContent = activeNote.subject;
    const infoLevelEl = document.getElementById('infoLevel');
    if (infoLevelEl) {
      infoLevelEl.textContent = `${meta.level} · ${meta.classLabel}`;
    }
    const infoTypeEl = document.getElementById('infoType');
    if (infoTypeEl) infoTypeEl.textContent = meta.resourceType;

    const pageStr = `${String(activePageIdx + 1).padStart(2, '0')} / ${String(
      activePages.length,
    ).padStart(2, '0')}`;
    const paperPageEl = document.getElementById('paperPage');
    if (paperPageEl) paperPageEl.textContent = pageStr;
    const curSecEl = document.getElementById('currentSection');
    if (curSecEl) {
      curSecEl.textContent = String(activePageIdx + 1).padStart(2, '0');
    }
    const totSecEl = document.getElementById('totalSections');
    if (totSecEl) {
      totSecEl.textContent = String(activePages.length).padStart(2, '0');
    }

    const percent = Math.round(
      ((activePageIdx + 1) / Math.max(1, activePages.length)) * 100,
    );
    const pctEl = document.getElementById('progressPercent');
    if (pctEl) pctEl.textContent = `· ${percent}%`;

    const isImageNote = activePages.some((p) => p.kind === 'image');
    const unitLabel = isImageNote ? 'Page' : 'Section';
    const progLabelEl = overlay?.querySelector<HTMLElement>(
      '.reader-progress-label',
    );
    if (progLabelEl?.firstChild?.nodeType === Node.TEXT_NODE) {
      progLabelEl.firstChild.textContent = `${unitLabel} `;
    }
    const nextSpan = nextSectionBtn?.querySelector('span');
    if (nextSpan) {
      nextSpan.textContent = isImageNote ? 'Next page' : 'Next section';
    }
    const infoProgEl = document.getElementById('infoProgress');
    if (infoProgEl) {
      infoProgEl.textContent = `${unitLabel} ${activePageIdx + 1} of ${
        activePages.length
      }`;
    }
    const sideProgEl = document.getElementById('sideProgress');
    if (sideProgEl) sideProgEl.style.width = `${percent}%`;

    if (prevSectionBtn) prevSectionBtn.disabled = activePageIdx === 0;
    if (nextSectionBtn) {
      nextSectionBtn.disabled = activePageIdx >= activePages.length - 1;
    }

    tocList.querySelectorAll<HTMLButtonElement>('.toc-button').forEach((btn, idx) => {
      const isCurrent = idx === activePageIdx;
      btn.classList.toggle('active', isCurrent);
      btn.setAttribute('aria-current', isCurrent ? 'step' : 'false');
    });

    syncZoomAndFontControls();
    syncDownloadButtons();

    if (paperWrap) paperWrap.scrollTop = 0;
  };

  const applyNoteToReader = (note: StudyNote, resetPosition: boolean) => {
    if (!tocList || !paper) return;
    activeNote = note;
    activePages = buildReaderPages(note);
    if (resetPosition) {
      activePageIdx = 0;
      imageZoomPercent = 100;
      baseFontSize = 15;
      paper.style.fontSize = `${baseFontSize}px`;
    } else if (activePageIdx >= activePages.length) {
      activePageIdx = Math.max(0, activePages.length - 1);
    }

    tocList.innerHTML = '';
    activePages.forEach((pg, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toc-button';
      btn.innerHTML = `<span>${String(index + 1).padStart(
        2,
        '0',
      )}</span><b>${escapeHtml(pg.title)}</b>`;
      btn.addEventListener('click', () => {
        activePageIdx = index;
        imageZoomPercent = 100;
        updateReaderView();
        readerToc?.classList.remove('mobile-open');
      });
      tocList.appendChild(btn);
    });

    updateReaderView();
  };

  const openReader = async (noteId: string) => {
    if (!overlay || !paper || !tocList || !paperContent) return;

    openRequestToken += 1;
    const reqToken = openRequestToken;
    const cached = allNotes.find((n) => n.id === noteId) ?? null;

    if (!overlay.classList.contains('open')) {
      previousFocus = document.activeElement as HTMLElement | null;
    }

    if (cached) {
      applyNoteToReader(cached, true);
    } else {
      activeNote = null;
      activePages = [];
      tocList.innerHTML = '';
      paperContent.innerHTML = `
        <div class="paper-chapter">Loading Resource</div>
        <h2 class="paper-title" id="readerDialogTitle">Opening Study Notes…</h2>
        <div class="paper-rule"></div>
        <p class="paper-subtitle">Fetching latest notes and study attachments from Iqbal Science Academy.</p>
      `;
    }

    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    syncFullscreenButtonState();
    closeReaderBtn?.focus();
    refreshLucideIcons(overlay);

    const url = new URL(window.location.href);
    url.searchParams.set('note', noteId);
    window.history.replaceState({}, '', url.toString());

    const fresh = await fetchNoteById(noteId);
    if (reqToken !== openRequestToken || !overlay.classList.contains('open')) {
      return;
    }
    if (fresh) {
      const hasChanges =
        !cached ||
        !activeNote ||
        fresh.updatedAtMs !== cached.updatedAtMs ||
        fresh.content !== cached.content ||
        (fresh.attachments?.length ?? 0) !== (cached.attachments?.length ?? 0);
      if (hasChanges) {
        applyNoteToReader(fresh, !cached);
      }
    } else if (!cached) {
      paperContent.innerHTML = `
        <div class="paper-chapter">Not Found</div>
        <h2 class="paper-title" id="readerDialogTitle">Resource Unavailable</h2>
        <div class="paper-rule"></div>
        <p class="paper-subtitle">This study note could not be loaded or may have been removed.</p>
      `;
    }
  };

  const closeReader = () => {
    if (!overlay || !overlay.classList.contains('open')) return;
    openRequestToken += 1;
    renderToken += 1;
    cleanupObjectUrls();
    overlay.classList.remove('open');
    overlay.classList.remove('reader-css-fullscreen');
    overlay.setAttribute('aria-hidden', 'true');
    if (!filterPanel?.classList.contains('mobile-open')) {
      document.body.style.overflow = '';
    }
    readerToc?.classList.remove('mobile-open');
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    }
    syncFullscreenButtonState();
    previousFocus?.focus?.();

    const url = new URL(window.location.href);
    if (url.searchParams.has('note')) {
      url.searchParams.delete('note');
      window.history.replaceState({}, '', url.toString());
    }
  };

  // Wire filters
  searchInput?.addEventListener('input', renderLibrary);
  classFilter?.addEventListener('change', renderLibrary);
  sortSelect?.addEventListener('change', renderLibrary);
  document
    .querySelectorAll<HTMLInputElement>(
      'input[name="level"], input[name="subject"], input[name="type"]',
    )
    .forEach((input) => input.addEventListener('change', renderLibrary));

  document
    .querySelectorAll<HTMLButtonElement>('.subject-tile')
    .forEach((tile) => {
      tile.addEventListener('click', () => {
        const value = tile.dataset.subject || '';
        subjectShortcut = subjectShortcut === value ? '' : value;
        syncSubjectTiles(subjectShortcut);
        document
          .querySelectorAll<HTMLInputElement>('input[name="subject"]')
          .forEach((input) => {
            input.checked = Boolean(
              subjectShortcut && input.value === subjectShortcut,
            );
          });
        renderLibrary();
        document.getElementById('library')?.scrollIntoView({ behavior: 'smooth' });
      });
    });

  clearFilters?.addEventListener('click', () => {
    document
      .querySelectorAll<HTMLInputElement>('#filterPanel input[type="checkbox"]')
      .forEach((input) => {
        input.checked = false;
      });
    if (searchInput) searchInput.value = '';
    if (classFilter) classFilter.value = '';
    subjectShortcut = '';
    syncSubjectTiles('');
    renderLibrary();
  });

  const closeFiltersDrawer = () => {
    filterPanel?.classList.remove('mobile-open');
    if (!overlay?.classList.contains('open')) {
      document.body.style.overflow = '';
    }
  };

  filterOpen?.addEventListener('click', () => {
    filterPanel?.classList.add('mobile-open');
    document.body.style.overflow = 'hidden';
  });
  filterClose?.addEventListener('click', closeFiltersDrawer);

  // Delegated reader trigger clicks (cards + featured button + deep links)
  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const trigger = target?.closest<HTMLElement>('[data-open-reader]');
    if (!trigger) return;
    const noteId = trigger.getAttribute('data-open-reader');
    if (noteId) void openReader(noteId);
  });

  closeReaderBtn?.addEventListener('click', closeReader);
  overlay?.addEventListener('click', (event) => {
    if (event.target === overlay) closeReader();
  });
  prevSectionBtn?.addEventListener('click', () => {
    if (activePageIdx > 0) {
      activePageIdx -= 1;
      imageZoomPercent = 100;
      updateReaderView();
    }
  });
  nextSectionBtn?.addEventListener('click', () => {
    if (activePageIdx < activePages.length - 1) {
      activePageIdx += 1;
      imageZoomPercent = 100;
      updateReaderView();
    }
  });
  fontDownBtn?.addEventListener('click', () => {
    if (!paper) return;
    const currentPage = activePages[activePageIdx];
    if (currentPage && isImageZoomPage(currentPage.kind)) {
      imageZoomPercent = clampImageZoom(imageZoomPercent - 25);
      syncZoomAndFontControls();
      return;
    }
    baseFontSize = clampReaderFontSize(baseFontSize - 1);
    paper.style.fontSize = `${baseFontSize}px`;
  });
  fontUpBtn?.addEventListener('click', () => {
    if (!paper) return;
    const currentPage = activePages[activePageIdx];
    if (currentPage && isImageZoomPage(currentPage.kind)) {
      imageZoomPercent = clampImageZoom(imageZoomPercent + 25);
      syncZoomAndFontControls();
      return;
    }
    baseFontSize = clampReaderFontSize(baseFontSize + 1);
    paper.style.fontSize = `${baseFontSize}px`;
  });
  mobileTocToggle?.addEventListener('click', () => {
    readerToc?.classList.toggle('mobile-open');
  });

  fullscreenBtn?.addEventListener('click', async () => {
    if (!overlay || !dialog) return;
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        overlay.classList.remove('reader-css-fullscreen');
      }
      syncFullscreenButtonState();
      return;
    }
    if (overlay.classList.contains('reader-css-fullscreen')) {
      overlay.classList.remove('reader-css-fullscreen');
      syncFullscreenButtonState();
      return;
    }
    if (document.fullscreenEnabled && typeof dialog.requestFullscreen === 'function') {
      try {
        await dialog.requestFullscreen();
        syncFullscreenButtonState();
        return;
      } catch {
        // Fall through to full-viewport CSS fullscreen mode
      }
    }
    overlay.classList.add('reader-css-fullscreen');
    syncFullscreenButtonState();
  });

  document.addEventListener('fullscreenchange', syncFullscreenButtonState);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeFiltersDrawer();
    }
    if (!overlay || !overlay.classList.contains('open')) return;
    if (event.key === 'Escape') {
      closeReader();
      return;
    }
    if (event.key === 'ArrowRight' && !event.altKey && !event.ctrlKey) {
      if (activePageIdx < activePages.length - 1) {
        activePageIdx += 1;
        imageZoomPercent = 100;
        updateReaderView();
      }
    }
    if (event.key === 'ArrowLeft' && !event.altKey && !event.ctrlKey) {
      if (activePageIdx > 0) {
        activePageIdx -= 1;
        imageZoomPercent = 100;
        updateReaderView();
      }
    }
    if (event.key === 'Tab') {
      const focusable = Array.from(
        overlay.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], input, select',
        ),
      ).filter((el) => el.offsetWidth || el.offsetHeight);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  subscribeMergedAcademyBundle((bundle) => {
    updatePortalBundle(bundle);
    applySharedBranding(bundle.settings);
    allNotes = bundle.notes;
    renderFeaturedEditorial();
    renderLibrary();
    refreshReveals();

    if (deepLinkNoteId) {
      const idToOpen = deepLinkNoteId;
      deepLinkNoteId = null;
      void openReader(idToOpen);
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapNotesPage, {
    once: true,
  });
} else {
  bootstrapNotesPage();
}

