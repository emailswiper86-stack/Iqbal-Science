import { useState } from 'react';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { formatAcademicDate } from '../utils/notesLogic';

interface HeroSectionProps {
  totalNotes: number;
  subjectsCount: number;
  latestUpdatedMs: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onBrowseNotes: () => void;
}

const HERO_CAMPUS_IMAGE = '/src/assets/images/hero_academy_campus_1796651247626.jpg';

export function HeroSection({
  totalNotes,
  subjectsCount,
  latestUpdatedMs,
  searchQuery,
  onSearchChange,
  onBrowseNotes,
}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onBrowseNotes();
  };

  return (
    <section
      id="top"
      className="relative overflow-hidden pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Column: Core Academic Proposition & Instant Search */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col justify-center"
          >
            <p className="text-sm font-semibold text-indigo-600 dark:text-cyan-400 mb-3 tracking-wide">
              Iqbal Science Academy · Okara Campus
            </p>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight leading-[1.12] text-slate-900 dark:text-white text-balance mb-5">
              Master Science with{' '}
              <span className="animate-gradient-text bg-gradient-to-r from-indigo-600 via-cyan-500 to-emerald-500 dark:from-indigo-400 dark:via-cyan-300 dark:to-emerald-400 bg-clip-text text-transparent">
                Structured, Crystal-Clear Notes
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mb-8">
              Open-access study guides, solved board numericals, and entry-test formula sheets prepared by our subject specialists for 9th, 10th, FSc, MDCAT, and ECAT students.
            </p>

            {/* Instant Search Bar */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row gap-3 max-w-2xl mb-8"
            >
              <div className="relative flex-1">
                <label htmlFor="hero-notes-search" className="sr-only">
                  Search study notes by title, topic, or subject
                </label>
                <Search
                  className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="hero-notes-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search topics like Newton's Laws, VSEPR, Mitosis..."
                  className="w-full h-12 pl-12 pr-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
                />
              </div>
              <button
                type="submit"
                className="h-12 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-sm shadow-indigo-600/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <span>Explore Notes</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            {/* Quick Academy Stats */}
            <dl className="grid grid-cols-3 gap-4 sm:gap-8 pt-6 border-t border-slate-200 dark:border-slate-800 max-w-xl">
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Published Notes
                </dt>
                <dd className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                  {totalNotes}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Science Subjects
                </dt>
                <dd className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                  {subjectsCount}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Latest Update
                </dt>
                <dd className="font-display text-base sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-2">
                  {formatAcademicDate(latestUpdatedMs)}
                </dd>
              </div>
            </dl>
          </motion.div>

          {/* Right Column: Academy Campus Image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex"
          >
            <div className="relative w-full min-h-[280px] lg:min-h-[400px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-sm">
              {!imgError ? (
                <img
                  src={HERO_CAMPUS_IMAGE}
                  alt="Students studying science in the sunlit Iqbal Science Academy hall and laboratory"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-indigo-600 to-cyan-600 text-white text-center">
                  <BookOpen className="w-12 h-12 mb-3 opacity-90" aria-hidden="true" />
                  <p className="font-display text-xl font-bold">Iqbal Science Academy</p>
                  <p className="text-sm text-indigo-100 mt-1">9th · 10th · FSc · Entry Test</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent text-white">
                <p className="text-xs font-medium text-cyan-300">
                  9th · 10th · FSc Pre-Medical &amp; Pre-Engineering · MDCAT/ECAT
                </p>
                <p className="font-display text-base font-semibold mt-0.5">
                  Concept-first science education in Okara
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
