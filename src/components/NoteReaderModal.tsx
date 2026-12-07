import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Link2,
  Maximize,
  Maximize2,
  MessageCircle,
  Minimize2,
  Printer,
  QrCode,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  formatBytes,
  isImageMimeOrName,
  isPdfMimeOrName,
  isTextMimeOrName,
  isWordMimeOrName,
  readTextFromUrlOrData,
  resolveAttachmentUrl,
} from '../lib/storageService';
import type { NoteAttachment, StudyNote } from '../types/academy';
import {
  buildNoteShareUrl,
  buildWhatsAppUrl,
  estimateReadTimeMinutes,
  formatAcademicDate,
} from '../utils/notesLogic';
import { SUBJECT_STYLES } from '../utils/subjectStyles';
import { MarkdownViewer } from './MarkdownViewer';

interface NoteReaderModalProps {
  note: StudyNote | null;
  whatsappNumber: string;
  onClose: () => void;
}

function inferAttachmentNameFromUrl(url: string, fallbackTitle: string): string {
  if (url.startsWith('data:application/pdf')) return `${fallbackTitle}.pdf`;
  if (url.startsWith('data:image/')) return `${fallbackTitle}.jpg`;
  if (url.startsWith('data:text/')) return `${fallbackTitle}.txt`;
  try {
    const parsed = new URL(url);
    const seg = parsed.pathname.split('/').filter(Boolean).pop();
    if (seg) return decodeURIComponent(seg);
  } catch {
    // Ignore non-HTTP URLs
  }
  return `${fallbackTitle}.pdf`;
}

function dataUrlToBlobUrl(dataUrl: string): string | null {
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return null;
    const header = dataUrl.slice(0, commaIdx);
    const body = dataUrl.slice(commaIdx + 1);
    const mimeMatch = header.match(/data:([^;]+)/);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return URL.createObjectURL(new Blob([bytes], { type: mime }));
  } catch {
    return null;
  }
}

export function NoteReaderModal({
  note,
  whatsappNumber,
  onClose,
}: NoteReaderModalProps) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [fitToWidth, setFitToWidth] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewTab, setViewTab] = useState<'files' | 'markdown'>('files');

  // Resolved attachment URLs & text previews
  const [resolvedMap, setResolvedMap] = useState<Record<string, string>>({});
  const [textPreviewMap, setTextPreviewMap] = useState<Record<string, string>>(
    {},
  );
  const [loadingFiles, setLoadingFiles] = useState(false);

  // Pan & pinch state for images
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null,
  );
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(100);

  const normalizedAttachments: NoteAttachment[] = useMemo(() => {
    if (!note) return [];
    const list: NoteAttachment[] = [...(note.attachments ?? [])];
    if (
      note.attachmentUrl &&
      !list.some((att) => att.url === note.attachmentUrl)
    ) {
      list.unshift({
        name: inferAttachmentNameFromUrl(note.attachmentUrl, note.title),
        url: note.attachmentUrl,
        mimeType: note.attachmentUrl.startsWith('data:image/')
          ? 'image/jpeg'
          : 'application/pdf',
        sizeBytes: 0,
      });
    }
    return list;
  }, [note]);

  const hasAttachments = normalizedAttachments.length > 0;
  const hasMarkdown = Boolean(note?.content?.trim());

  useEffect(() => {
    if (!note) return;
    setCopied(false);
    setShowQr(false);
    setIsFullScreen(false);
    setZoomPercent(100);
    setFitToWidth(true);
    setActiveIndex(0);
    setPan({ x: 0, y: 0 });
    setViewTab(hasAttachments ? 'files' : 'markdown');

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [note, hasAttachments, onClose]);

  useEffect(() => {
    if (!note || normalizedAttachments.length === 0) {
      setResolvedMap({});
      setTextPreviewMap({});
      return;
    }

    let cancelled = false;
    const createdBlobUrls: string[] = [];
    setLoadingFiles(true);

    (async () => {
      const nextResolved: Record<string, string> = {};
      const nextTexts: Record<string, string> = {};

      for (const att of normalizedAttachments) {
        try {
          const resolved = await resolveAttachmentUrl(att.url);
          if (!resolved) continue;

          if (
            isPdfMimeOrName(att.mimeType, att.name) &&
            resolved.startsWith('data:application/pdf')
          ) {
            const blobUrl = dataUrlToBlobUrl(resolved);
            if (blobUrl) {
              createdBlobUrls.push(blobUrl);
              nextResolved[att.url] = blobUrl;
            } else {
              nextResolved[att.url] = resolved;
            }
          } else {
            nextResolved[att.url] = resolved;
          }

          if (isTextMimeOrName(att.mimeType, att.name)) {
            const txt = await readTextFromUrlOrData(att.url);
            nextTexts[att.url] = txt;
          }
        } catch {
          // Ignore individual file resolution errors
        }
      }

      if (!cancelled) {
        setResolvedMap(nextResolved);
        setTextPreviewMap(nextTexts);
        setLoadingFiles(false);
      } else {
        createdBlobUrls.forEach((u) => URL.revokeObjectURL(u));
      }
    })();

    return () => {
      cancelled = true;
      createdBlobUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [note, normalizedAttachments]);

  // Reset pan/zoom when switching file page
  useEffect(() => {
    setPan({ x: 0, y: 0 });
  }, [activeIndex]);

  if (!note) {
    return null;
  }

  const shareUrl = buildNoteShareUrl(
    `${window.location.origin}${window.location.pathname}`,
    note.id,
  );
  const whatsappUrl = buildWhatsAppUrl(whatsappNumber, note.title);
  const style = SUBJECT_STYLES[note.subject];

  const activeAttachment =
    normalizedAttachments[activeIndex] ?? normalizedAttachments[0] ?? null;
  const activeUrl = activeAttachment
    ? resolvedMap[activeAttachment.url] || activeAttachment.url
    : '';
  const activeIsImage = activeAttachment
    ? isImageMimeOrName(activeAttachment.mimeType, activeAttachment.name)
    : false;
  const activeIsPdf = activeAttachment
    ? isPdfMimeOrName(activeAttachment.mimeType, activeAttachment.name)
    : false;
  const activeIsText = activeAttachment
    ? isTextMimeOrName(activeAttachment.mimeType, activeAttachment.name)
    : false;
  const activeIsWord = activeAttachment
    ? isWordMimeOrName(activeAttachment.mimeType, activeAttachment.name)
    : false;
  const isPublicHttpUrl =
    activeUrl.startsWith('https://') || activeUrl.startsWith('http://');

  const handleZoomIn = () => {
    setFitToWidth(false);
    setZoomPercent((prev) => Math.min(300, prev + 25));
  };

  const handleZoomOut = () => {
    setFitToWidth(false);
    setZoomPercent((prev) => Math.max(50, prev - 25));
  };

  const handleResetZoom = () => {
    setFitToWidth(false);
    setZoomPercent(100);
    setPan({ x: 0, y: 0 });
  };

  const handleFitWidth = () => {
    setFitToWidth(true);
    setZoomPercent(100);
    setPan({ x: 0, y: 0 });
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownload = async () => {
    if (activeAttachment && activeUrl) {
      const link = document.createElement('a');
      link.href = activeUrl;
      link.download = activeAttachment.name || `${note.title}`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }

    // Fallback: download text/markdown note directly as a clean .txt study sheet
    const contentBlob = new Blob(
      [
        `${note.title}\nIqbal Science Academy · ${note.subject} · ${note.grade}\nPrepared by ${note.teacherName}\n\n${note.summary ? `${note.summary}\n\n` : ''}${note.content}`,
      ],
      { type: 'text/plain;charset=utf-8' },
    );
    const url = URL.createObjectURL(contentBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${note.title.replace(/[^a-zA-Z0-9_-]+/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleImageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    setFitToWidth(false);
    const delta = e.deltaY < 0 ? 15 : -15;
    setZoomPercent((prev) => Math.max(50, Math.min(300, prev + delta)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartDistRef.current = dist;
      pinchStartZoomRef.current = zoomPercent;
      dragStartRef.current = null;
      setIsDragging(false);
    } else if (pointersRef.current.size === 1) {
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      setIsDragging(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartDistRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const ratio = dist / Math.max(1, pinchStartDistRef.current);
      setFitToWidth(false);
      setZoomPercent(
        Math.max(50, Math.min(300, Math.round(pinchStartZoomRef.current * ratio))),
      );
      return;
    }

    if (pointersRef.current.size === 1 && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      setPan({
        x: dragStartRef.current.panX + dx,
        y: dragStartRef.current.panY + dy,
      });
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartDistRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      dragStartRef.current = null;
      setIsDragging(false);
    }
  };

  const showFilesView = hasAttachments && (viewTab === 'files' || !hasMarkdown);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-reader-title"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm ${
        isFullScreen ? 'p-0' : 'p-0 sm:p-4 lg:p-6'
      }`}
      onClick={onClose}
    >
      <div
        data-testid="student-document-viewer"
        data-fullscreen={isFullScreen ? 'true' : 'false'}
        className={`relative bg-white dark:bg-slate-900 border border-slate-700/40 shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ${
          isFullScreen
            ? 'w-screen h-screen max-w-none max-h-none rounded-none'
            : 'w-full h-full sm:h-[92vh] max-w-5xl sm:rounded-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sleek Dark-Navy Top Viewer Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3 bg-[#061336] text-white border-b border-amber-400/25">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span
              className={`px-2.5 py-0.5 rounded-md border text-xs font-bold ${style.badgeClass}`}
            >
              {note.subject}
            </span>
            <span className="text-xs font-bold text-amber-300">
              {note.grade}
            </span>
            <span className="text-xs text-slate-400 hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-slate-300 hidden sm:inline truncate max-w-[200px]">
              {hasAttachments
                ? `${normalizedAttachments.length} ${normalizedAttachments.length === 1 ? 'File' : 'Files'}`
                : `${estimateReadTimeMinutes(note.content)} min read`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Zoom Controls */}
            <div className="inline-flex items-center rounded-xl bg-white/10 border border-white/15 p-0.5">
              <button
                type="button"
                onClick={handleZoomOut}
                aria-label="Zoom out"
                title="Zoom Out (-)"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-200 hover:bg-white/15 hover:text-amber-300 transition-colors cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span
                data-testid="viewer-zoom-level"
                className="px-2 text-xs font-bold tabular-nums text-amber-300 min-w-[48px] text-center"
              >
                {fitToWidth && activeIsPdf ? 'Fit' : `${zoomPercent}%`}
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                aria-label="Zoom in"
                title="Zoom In (+)"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-200 hover:bg-white/15 hover:text-amber-300 transition-colors cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                aria-label="Reset zoom to 100%"
                title="Reset (100%)"
                className="px-2 h-8 inline-flex items-center gap-1 rounded-lg text-[11px] font-semibold text-slate-200 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span className="hidden md:inline">100%</span>
              </button>
              <button
                type="button"
                onClick={handleFitWidth}
                aria-label="Fit to width"
                title="Fit to Width"
                className={`px-2 h-8 inline-flex items-center gap-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  fitToWidth
                    ? 'bg-amber-400 text-[#061336]'
                    : 'text-slate-200 hover:bg-white/15'
                }`}
              >
                <Maximize className="w-3 h-3" aria-hidden="true" />
                <span className="hidden md:inline">Fit Width</span>
              </button>
            </div>

            {/* One-Click Download */}
            <button
              type="button"
              onClick={handleDownload}
              aria-label="Download study note"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#061336] text-xs font-bold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Download</span>
            </button>

            {/* Print */}
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print study note"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Print</span>
            </button>

            {/* Share Link */}
            <button
              type="button"
              onClick={handleCopyShareLink}
              aria-label="Copy share link"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="hidden md:inline">Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Share</span>
                </>
              )}
            </button>

            {/* QR Code */}
            <button
              type="button"
              onClick={() => setShowQr((prev) => !prev)}
              aria-expanded={showQr}
              aria-label="Generate QR Code"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                showQr
                  ? 'border-amber-400 bg-amber-400 text-[#061336]'
                  : 'border-white/20 bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">QR</span>
            </button>

            {/* Full-Screen Toggle */}
            <button
              type="button"
              onClick={() => setIsFullScreen((prev) => !prev)}
              aria-label={
                isFullScreen ? 'Exit full screen' : 'Toggle full screen'
              }
              title={isFullScreen ? 'Exit Full Screen' : 'Full Screen (100vw x 100vh)'}
              className={`w-9 h-9 inline-flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                isFullScreen
                  ? 'border-amber-400 bg-amber-400 text-[#061336]'
                  : 'border-white/20 bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              {isFullScreen ? (
                <Minimize2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close note reader"
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/10 hover:bg-rose-500/80 text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Sub-header Mode Tabs when both Attachments and Typed Notes exist */}
        {hasAttachments && hasMarkdown && (
          <div className="no-print px-4 sm:px-6 py-2 bg-[#0D2563] text-white flex items-center justify-between gap-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewTab('files')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  viewTab === 'files'
                    ? 'bg-amber-400 text-[#061336]'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                Document Viewer ({normalizedAttachments.length})
              </button>
              <button
                type="button"
                onClick={() => setViewTab('markdown')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  viewTab === 'markdown'
                    ? 'bg-amber-400 text-[#061336]'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                Written Notes
              </button>
            </div>
            <p className="text-[11px] text-slate-300 truncate hidden sm:block">
              {note.title}
            </p>
          </div>
        )}

        {/* Scannable QR Code Popover Banner */}
        {showQr && (
          <div className="no-print border-b border-slate-200 dark:border-slate-800 bg-indigo-50/70 dark:bg-indigo-950/30 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-white rounded-xl border border-slate-200 shadow-sm shrink-0">
                <QRCodeSVG
                  value={shareUrl}
                  size={96}
                  level="M"
                  includeMargin={false}
                />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Scan to open this study note on mobile
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 break-all max-w-md font-mono">
                  {shareUrl}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowQr(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Hide QR
            </button>
          </div>
        )}

        {/* Main Viewer Body */}
        {showFilesView && activeAttachment ? (
          <div className="flex-1 flex flex-col overflow-hidden bg-slate-100 dark:bg-slate-950">
            {/* Compact Title + Multi-Page Controls Strip */}
            <div className="no-print px-4 sm:px-6 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="note-reader-title"
                  className="font-display text-sm sm:text-base font-extrabold text-[#081B4B] dark:text-white truncate"
                >
                  {note.title}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {activeAttachment.name}
                  {activeAttachment.sizeBytes > 0
                    ? ` · ${formatBytes(activeAttachment.sizeBytes)}`
                    : ''}{' '}
                  · {note.teacherName}
                </p>
              </div>

              {normalizedAttachments.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                    aria-label="Previous page"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                    Page {activeIndex + 1} of {normalizedAttachments.length}
                  </span>
                  <button
                    type="button"
                    disabled={activeIndex >= normalizedAttachments.length - 1}
                    onClick={() =>
                      setActiveIndex((i) =>
                        Math.min(normalizedAttachments.length - 1, i + 1),
                      )
                    }
                    aria-label="Next page"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            {/* Interactive Canvas Area */}
            <div className="flex-1 overflow-auto relative flex items-center justify-center p-2 sm:p-4">
              {loadingFiles ? (
                <div className="text-sm font-semibold text-slate-500 dark:text-slate-400 animate-pulse">
                  Loading study document...
                </div>
              ) : activeIsImage ? (
                <div
                  data-testid="image-pan-zoom-stage"
                  onWheel={handleImageWheel}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUpOrCancel}
                  onPointerCancel={handlePointerUpOrCancel}
                  className={`w-full h-full flex items-center justify-center overflow-hidden select-none touch-none ${
                    isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                >
                  <img
                    src={activeUrl}
                    alt={`${note.title} — ${activeAttachment.name}`}
                    draggable={false}
                    style={{
                      transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoomPercent / 100})`,
                      transition: isDragging ? 'none' : 'transform 120ms ease-out',
                      width: fitToWidth ? '100%' : 'auto',
                      maxHeight: fitToWidth ? '100%' : 'none',
                    }}
                    className="object-contain rounded-lg shadow-lg bg-white"
                  />
                </div>
              ) : activeIsPdf ? (
                <div className="w-full h-full flex flex-col bg-slate-800 rounded-xl overflow-hidden border border-slate-700">
                  <div
                    className="flex-1 w-full overflow-auto"
                    style={{
                      zoom: fitToWidth ? 1 : zoomPercent / 100,
                    }}
                  >
                    <iframe
                      title={`${note.title} PDF Preview`}
                      src={`${activeUrl}#view=FitH`}
                      className="w-full h-full min-h-[480px] border-0 bg-white"
                    />
                  </div>
                  <div className="no-print px-4 py-2 bg-[#061336] text-xs text-slate-200 flex items-center justify-between gap-2">
                    <span>
                      PDF embedded preview · Use toolbar zoom or download for offline study.
                    </span>
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="text-amber-300 font-bold hover:underline cursor-pointer shrink-0"
                    >
                      Download PDF
                    </button>
                  </div>
                </div>
              ) : activeIsText ? (
                <div className="w-full h-full overflow-y-auto p-4 sm:p-8">
                  <div
                    className="max-w-3xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm"
                    style={{ fontSize: `${Math.round(14 * (zoomPercent / 100))}px` }}
                  >
                    <pre className="whitespace-pre-wrap font-sans leading-relaxed text-slate-800 dark:text-slate-100">
                      {textPreviewMap[activeAttachment.url] ||
                        'Text document loaded — click Download to save a copy.'}
                    </pre>
                  </div>
                </div>
              ) : activeIsWord && isPublicHttpUrl ? (
                <div className="w-full h-full flex flex-col bg-white rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                  <iframe
                    title={`${note.title} Word Document Preview`}
                    src={`https://docs.google.com/gview?url=${encodeURIComponent(activeUrl)}&embedded=true`}
                    className="w-full h-full min-h-[480px] border-0"
                  />
                </div>
              ) : (
                <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center shadow-lg">
                  <div className="w-14 h-14 rounded-2xl bg-[#081B4B] text-amber-400 mx-auto mb-4 flex items-center justify-center">
                    <FileText className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-1">
                    {activeAttachment.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                    {activeIsWord
                      ? 'Word document ready for instant download and viewing in Microsoft Word or Google Docs.'
                      : 'Document file ready for instant download.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#081B4B] to-[#0B4F9F] text-amber-300 text-sm font-bold shadow-md cursor-pointer"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Download File</span>
                  </button>
                </div>
              )}
            </div>

            {/* Thumbnail Strip for Multi-Page / Multi-File Attachments */}
            {normalizedAttachments.length > 1 && (
              <div className="no-print px-4 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
                {normalizedAttachments.map((att, idx) => {
                  const thumbUrl = resolvedMap[att.url] || att.url;
                  const isImg = isImageMimeOrName(att.mimeType, att.name);
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={`${att.name}-${idx}`}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-semibold shrink-0 transition-all cursor-pointer ${
                        active
                          ? 'border-[#0B4F9F] bg-indigo-50 dark:bg-indigo-950/60 text-[#081B4B] dark:text-amber-300 ring-2 ring-amber-400/50'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isImg ? (
                        <img
                          src={thumbUrl}
                          alt={att.name}
                          className="w-7 h-7 rounded object-cover"
                        />
                      ) : (
                        <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span className="max-w-[120px] truncate">{att.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Printable Markdown Study Note Body */
          <div
            id="printable-note-sheet"
            className="flex-1 overflow-y-auto px-5 sm:px-10 py-8"
          >
            <div
              className="mx-auto transition-all"
              style={{
                maxWidth: fitToWidth ? '100%' : '48rem',
                fontSize: `${Math.round(16 * (zoomPercent / 100))}px`,
              }}
            >
              <header className="pb-6 mb-6 border-b border-slate-200 dark:border-slate-800">
                <p className="text-xs font-semibold text-indigo-600 dark:text-cyan-400 mb-2">
                  Iqbal Science Academy · {note.subject} · {note.grade}
                </p>
                <h2
                  id="note-reader-title"
                  className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-3"
                >
                  {note.title}
                </h2>
                {note.summary && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
                    {note.summary}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Prepared by {note.teacherName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Posted {formatAcademicDate(note.createdAtMs)}
                  </span>
                </div>
              </header>

              {note.content.trim() ? (
                <MarkdownViewer content={note.content} />
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Use the Document Viewer tab above to inspect and download the attached files.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Bottom Action Footer with WhatsApp */}
        <div className="no-print px-5 sm:px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/95 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {activeIsImage
              ? 'Tip: Scroll or pinch to zoom, and drag to pan handwritten note pages.'
              : 'Need clarification on any concept or numerical in this sheet?'}
          </p>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Ask Teacher on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
