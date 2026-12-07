import {
  ArrowRight,
  Atom,
  BookOpen,
  Calculator,
  Cpu,
  Dna,
  FileDown,
  FlaskConical,
  Search,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  GRADES,
  SUBJECTS,
  type Grade,
  type StudyNote,
  type Subject,
} from '../types/academy';
import { estimateReadTimeMinutes, formatAcademicDate } from '../utils/notesLogic';
import { SUBJECT_STYLES } from '../utils/subjectStyles';

interface NotesCatalogSectionProps {
  notes: StudyNote[];
  loading: boolean;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedSubject: 'All' | Subject;
  onSelectSubject: (subject: 'All' | Subject) => void;
  selectedGrade: 'All' | Grade;
  onSelectGrade: (grade: 'All' | Grade) => void;
  onOpenNote: (note: StudyNote) => void;
}

const SUBJECT_ICONS: Record<Subject, typeof Atom> = {
  Physics: Atom,
  Chemistry: FlaskConical,
  Biology: Dna,
  Mathematics: Calculator,
  'Computer Science': Cpu,
};

export function NotesCatalogSection({
  notes,
  loading,
  searchQuery,
  onSearchChange,
  selectedSubject,
  onSelectSubject,
  selectedGrade,
  onSelectGrade,
  onOpenNote,
}: NotesCatalogSectionProps) {
  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedSubject !== 'All' ||
    selectedGrade !== 'All';

  const resetFilters = () => {
    onSearchChange('');
    onSelectSubject('All');
    onSelectGrade('All');
  };

  return (
    <section
      id="notes-catalog"
      className="py-12 sm:py-16 bg-[#F1F5F9] dark:bg-slate-950"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading & Search */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
          <div>
            <p className="text-xs font-bold text-[#0B4F9F] dark:text-amber-400 uppercase tracking-wider mb-1">
              Open Study Library
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#081B4B] dark:text-white tracking-tight">
              Browse Study Notes
            </h2>
            <p className="text-sm font-medium text-[#1E293B] dark:text-slate-200 mt-1.5">
              Filter by subject or class level, read online with math formulas, or download for exam revision.
            </p>
          </div>

          <div className="relative w-full lg:w-80">
            <label htmlFor="catalog-search" className="sr-only">
              Filter notes by keyword
            </label>
            <Search
              className="w-4 h-4 text-[#081B4B] dark:text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter by title or topic..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-[#0F172A] dark:text-slate-100 placeholder:text-slate-500 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
            />
          </div>
        </div>

        {/* Single-Row Horizontally Scrollable Pill Filter Bars */}
        <div className="space-y-3.5 mb-7 pb-5 border-b-[1.5px] border-[#CBD5E1] dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <span className="text-xs font-bold text-[#081B4B] dark:text-amber-300 w-20 shrink-0">
              Subject
            </span>
            <div
              role="group"
              aria-label="Filter by subject"
              className="flex items-center gap-2 overflow-x-auto whitespace-nowrap no-scrollbar pb-1 sm:pb-0"
            >
              {(['All', ...SUBJECTS] as const).map((subj) => {
                const active = selectedSubject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => onSelectSubject(subj)}
                    aria-pressed={active}
                    className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 border-[1.5px] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9F] ${
                      active
                        ? 'bg-[#081B4B] border-[#081B4B] text-amber-300 shadow-md shadow-[#081B4B]/20'
                        : 'bg-white dark:bg-slate-900 border-[#CBD5E1] dark:border-slate-700 text-[#0F172A] dark:text-slate-100 hover:border-[#0B4F9F] dark:hover:border-amber-400'
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <span className="text-xs font-bold text-[#081B4B] dark:text-amber-300 w-20 shrink-0">
              Class
            </span>
            <div
              role="group"
              aria-label="Filter by class or grade"
              className="flex items-center gap-2 overflow-x-auto whitespace-nowrap no-scrollbar pb-1 sm:pb-0"
            >
              {(['All', ...GRADES] as const).map((grade) => {
                const active = selectedGrade === grade;
                return (
                  <button
                    key={grade}
                    type="button"
                    onClick={() => onSelectGrade(grade)}
                    aria-pressed={active}
                    className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 border-[1.5px] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9F] ${
                      active
                        ? 'bg-[#0B4F9F] border-[#0B4F9F] text-white shadow-md shadow-[#0B4F9F]/25'
                        : 'bg-white dark:bg-slate-900 border-[#CBD5E1] dark:border-slate-700 text-[#0F172A] dark:text-slate-100 hover:border-[#0B4F9F] dark:hover:border-amber-400'
                    }`}
                  >
                    {grade === 'All' ? 'All Classes' : grade}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active Count + Clear */}
        <div className="flex items-center justify-between gap-4 mb-6 text-xs text-[#1E293B] dark:text-slate-200 font-medium">
          <p className="tabular-nums">
            Showing{' '}
            <span className="font-extrabold text-[#081B4B] dark:text-amber-300">
              {notes.length}
            </span>{' '}
            {notes.length === 1 ? 'study note' : 'study notes'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-[#0B4F9F] dark:text-amber-400 font-bold hover:underline cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Reset filters
            </button>
          )}
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-64 rounded-2xl border-[1.5px] border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 p-6 animate-pulse"
              >
                <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded mb-4" />
                <div className="h-6 w-3/4 bg-slate-200 dark:bg-slate-800 rounded mb-3" />
                <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded mb-2" />
                <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        ) : notes.length === 0 ? (
          <div className="rounded-2xl border-[1.5px] border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center shadow-lg shadow-slate-900/10">
            <BookOpen
              className="w-10 h-10 text-[#0B4F9F] dark:text-amber-400 mx-auto mb-3"
              aria-hidden="true"
            />
            <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white mb-1">
              No matching study notes found
            </h3>
            <p className="text-sm text-[#1E293B] dark:text-slate-200 mb-5">
              Try clearing your search term or switching subject and class filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#081B4B] to-[#0B4F9F] text-white text-sm font-bold shadow-md transition-colors cursor-pointer"
            >
              Show All Notes
            </button>
          </div>
        ) : (
          <div
            data-testid="notes-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {notes.map((note, idx) => {
              const style = SUBJECT_STYLES[note.subject];
              const SubjectIcon = SUBJECT_ICONS[note.subject] || BookOpen;
              const readMinutes = estimateReadTimeMinutes(note.content);

              return (
                <motion.article
                  key={note.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.25,
                    delay: Math.min(idx * 0.04, 0.24),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="group relative overflow-hidden flex flex-col justify-between rounded-2xl border-[1.5px] border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg shadow-slate-900/10 hover:-translate-y-1 hover:border-[#0B4F9F] dark:hover:border-amber-400 transition-all duration-200"
                >
                  {/* Bold 4px Subject Color Top Bar */}
                  <div className={`h-1 w-full ${style.topBarClass}`} />

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      {/* Subject + Grade Header */}
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-9 h-9 rounded-xl ${style.iconBg} inline-flex items-center justify-center shrink-0`}
                          >
                            <SubjectIcon className="w-4 h-4" aria-hidden="true" />
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-md border text-xs font-bold whitespace-nowrap ${style.badgeClass}`}
                          >
                            {note.subject}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-[#081B4B] dark:text-amber-300 bg-[#EEF2FF] dark:bg-[#0D2563] px-2.5 py-1 rounded-md border border-[#CBD5E1] dark:border-slate-700 whitespace-nowrap shrink-0 tabular-nums">
                          {note.grade}
                        </span>
                      </div>

                      {/* Title & High-Contrast Summary */}
                      <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white leading-snug mb-2 group-hover:text-[#0B4F9F] dark:group-hover:text-amber-300 transition-colors">
                        {note.title}
                      </h3>
                      <p className="text-sm text-[#1E293B] dark:text-slate-200 leading-relaxed line-clamp-3 mb-5">
                        {note.summary ||
                          'Attached study document ready to view and download in the interactive student reader.'}
                      </p>
                    </div>

                    <div>
                      {/* High-Contrast Metadata Row */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#334155] dark:text-slate-300 font-medium pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
                        <span className="font-bold text-[#0F172A] dark:text-white">
                          {note.teacherName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatAcademicDate(note.createdAtMs)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{readMinutes} min read</span>
                        {(note.attachments?.length || note.attachmentUrl) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#059669] dark:text-emerald-400 font-bold">
                              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                              {note.attachments && note.attachments.length > 1
                                ? `${note.attachments.length} Files`
                                : note.attachments?.[0]?.mimeType.startsWith('image/')
                                  ? 'Photo'
                                  : 'PDF / File'}
                            </span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenNote(note)}
                        className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#081B4B] to-[#0B4F9F] text-white text-sm font-semibold border-[1.5px] border-transparent hover:border-amber-400 inline-flex items-center justify-center gap-2 shadow-md shadow-[#081B4B]/20 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                      >
                        <span>Read Notes</span>
                        <ArrowRight className="w-4 h-4 text-amber-300" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
