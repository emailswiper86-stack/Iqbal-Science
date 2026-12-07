import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Link2,
  MessageCircle,
  Printer,
  QrCode,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { StudyNote } from '../types/academy';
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

export function NoteReaderModal({
  note,
  whatsappNumber,
  onClose,
}: NoteReaderModalProps) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    if (!note) return;
    setCopied(false);
    setShowQr(false);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [note, onClose]);

  if (!note) {
    return null;
  }

  const shareUrl = buildNoteShareUrl(
    `${window.location.origin}${window.location.pathname}`,
    note.id,
  );
  const whatsappUrl = buildWhatsAppUrl(whatsappNumber, note.title);
  const style = SUBJECT_STYLES[note.subject];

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-reader-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 lg:p-6"
      onClick={onClose}
    >
      <div
        className="relative w-full h-full sm:h-auto sm:max-h-[92vh] max-w-4xl bg-white dark:bg-slate-900 sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/95">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-md border text-xs font-semibold ${style.badgeClass}`}
            >
              {note.subject}
            </span>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {note.grade}
            </span>
            <span className="text-xs text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {estimateReadTimeMinutes(note.content)} min read
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print / Save as PDF</span>
            </button>

            {note.attachmentUrl && (
              <a
                href={note.attachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download PDF</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                  <span>Copied Link</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Share Link</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowQr((prev) => !prev)}
              aria-expanded={showQr}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                showQr
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Generate QR Code</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close note reader"
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scannable QR Code Popover Banner */}
        {showQr && (
          <div className="no-print border-b border-slate-200 dark:border-slate-800 bg-indigo-50/70 dark:bg-indigo-950/30 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-white rounded-xl border border-slate-200 shadow-sm shrink-0">
                <QRCodeSVG
                  value={shareUrl}
                  size={104}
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

        {/* Printable Study Note Body */}
        <div
          id="printable-note-sheet"
          className="flex-1 overflow-y-auto px-5 sm:px-10 py-8"
        >
          <div className="max-w-3xl mx-auto">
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
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
                {note.summary}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Prepared by {note.teacherName}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  Posted {formatAcademicDate(note.createdAtMs)}
                </span>
              </div>
            </header>

            <MarkdownViewer content={note.content} />
          </div>
        </div>

        {/* Bottom Action Footer with WhatsApp */}
        <div className="no-print px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/95 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Need clarification on any concept or numerical in this sheet?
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
