import {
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
    <section id="notes-catalog" className="py-14 sm:py-18">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading & Search */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-semibold text-indigo-600 dark:text-cyan-400 uppercase tracking-wider mb-1">
              Open Study Library
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Browse Study Notes
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
              Filter by subject or class level, read online with math formulas, or download for exam revision.
            </p>
          </div>

          <div className="relative w-full lg:w-80">
            <label htmlFor="catalog-search" className="sr-only">
              Filter notes by keyword
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter by title or topic..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Interactive Pill Filter Bars */}
        <div className="space-y-4 mb-8 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 w-20 shrink-0">
              Subject
            </span>
            <div
              role="group"
              aria-label="Filter by subject"
              className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap"
            >
              {(['All', ...SUBJECTS] as const).map((subj) => {
                const active = selectedSubject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => onSelectSubject(subj)}
                    aria-pressed={active}
                    className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 hover:text-indigo-600 dark:hover:text-indigo-300'
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 w-20 shrink-0">
              Class
            </span>
            <div
              role="group"
              aria-label="Filter by class or grade"
              className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap"
            >
              {(['All', ...GRADES] as const).map((grade) => {
                const active = selectedGrade === grade;
                return (
                  <button
                    key={grade}
                    type="button"
                    onClick={() => onSelectGrade(grade)}
                    aria-pressed={active}
                    className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                      active
                        ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/20'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-cyan-300 dark:hover:border-cyan-700 hover:text-cyan-700 dark:hover:text-cyan-300'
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
        <div className="flex items-center justify-between gap-4 mb-6 text-xs text-slate-500 dark:text-slate-400">
          <p className="tabular-nums">
            Showing <span className="font-semibold text-slate-900 dark:text-white">{notes.length}</span>{' '}
            {notes.length === 1 ? 'study note' : 'study notes'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-cyan-400 font-medium hover:underline cursor-pointer"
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
                className="h-64 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 animate-pulse"
              >
                <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded mb-4" />
                <div className="h-6 w-3/4 bg-slate-200 dark:bg-slate-800 rounded mb-3" />
                <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/70 rounded mb-2" />
                <div className="h-4 w-5/6 bg-slate-100 dark:bg-slate-800/70 rounded" />
              </div>
            ))}
          </div>
        ) : notes.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
            <BookOpen
              className="w-10 h-10 text-slate-400 mx-auto mb-3"
              aria-hidden="true"
            />
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-1">
              No matching study notes found
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-5">
              Try clearing your search term or switching subject and class filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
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
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:-translate-y-1 hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800/70 transition-all duration-200"
                >
                  <div>
                    {/* Subject + Grade Header */}
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg ${style.iconBg} inline-flex items-center justify-center shrink-0`}
                        >
                          <SubjectIcon className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-md border text-xs font-semibold whitespace-nowrap ${style.badgeClass}`}
                        >
                          {note.subject}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0 tabular-nums">
                        {note.grade}
                      </span>
                    </div>

                    {/* Title & Summary */}
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-snug mb-2 group-hover:text-indigo-600 dark:group-hover:text-cyan-400 transition-colors">
                      {note.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3 mb-5">
                      {note.summary}
                    </p>
                  </div>

                  <div>
                    {/* Metadata Row */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {note.teacherName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatAcademicDate(note.createdAtMs)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{readMinutes} min read</span>
                      {note.attachmentUrl && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                            <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                            PDF
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenNote(note)}
                      className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      Read Notes
                    </button>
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
