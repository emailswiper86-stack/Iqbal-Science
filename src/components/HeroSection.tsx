import { useState } from 'react';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { ISA_CREST_LOGO_URL } from '../constants/brand';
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
      className="relative overflow-hidden bg-gradient-to-br from-[#061336] via-[#091D54] to-[#0D2563] text-white py-8 sm:py-14 lg:py-16 border-b-2 border-amber-500/40"
    >
      {/* Subtle Golden & Royal-Blue Radial Light Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-20 w-80 h-80 rounded-full bg-[#0B4F9F]/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 w-96 h-96 rounded-full bg-amber-500/15 blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Column: Crest Badge, Crisp White Headline, Search, Compact Glass Stats */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col justify-center"
          >
            {/* Institutional Crest + Motto Badge */}
            <div className="flex items-center gap-3 mb-4 sm:mb-5">
              <img
                src={ISA_CREST_LOGO_URL}
                alt="Iqbal Science Academy Official Crest"
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover bg-white ring-2 ring-amber-400 shadow-lg shadow-black/30 shrink-0"
              />
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/60 text-amber-300 text-xs font-bold tracking-wide">
                  Knowledge is Power
                </span>
                <span className="text-xs sm:text-sm font-semibold text-sky-200">
                  Okara Campus
                </span>
              </div>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight leading-[1.12] text-white text-balance mb-3.5 sm:mb-5">
              Master Science with{' '}
              <span className="text-amber-400">
                Structured, Crystal-Clear Notes
              </span>
            </h1>

            <p className="text-sm sm:text-lg text-slate-100 leading-relaxed max-w-2xl mb-5 sm:mb-7">
              Open-access study guides, solved board numericals, and entry-test formula sheets prepared by our subject specialists for 9th, 10th, FSc, MDCAT, and ECAT students.
            </p>

            {/* High-Contrast Search Bar */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 max-w-2xl mb-5 sm:mb-7"
            >
              <div className="relative flex-1">
                <label htmlFor="hero-notes-search" className="sr-only">
                  Search study notes by title, topic, or subject
                </label>
                <Search
                  className="w-5 h-5 text-[#081B4B] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="hero-notes-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search Newton's Laws, VSEPR, Mitosis..."
                  className="w-full h-12 pl-12 pr-4 rounded-2xl border-2 border-white/80 bg-white text-[#0F172A] placeholder:text-slate-500 font-medium shadow-lg shadow-black/25 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <button
                type="submit"
                className="h-12 px-6 rounded-2xl bg-amber-500 hover:bg-amber-400 text-[#061336] text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-lg shadow-black/25 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Explore Notes</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            {/* Compact 3-Column Glass Stat Bar */}
            <dl className="grid grid-cols-3 gap-2.5 sm:gap-4 rounded-2xl bg-white/10 border border-white/20 p-3.5 sm:p-4 text-white backdrop-blur-sm max-w-xl shadow-lg shadow-black/20">
              <div className="min-w-0">
                <dt className="text-[11px] sm:text-xs font-semibold text-sky-200 truncate">
                  Published Notes
                </dt>
                <dd className="font-display text-xl sm:text-2xl font-extrabold text-white tabular-nums mt-0.5">
                  {totalNotes}
                </dd>
              </div>
              <div className="min-w-0 border-x border-white/15 px-2.5 sm:px-4">
                <dt className="text-[11px] sm:text-xs font-semibold text-sky-200 truncate">
                  Subjects
                </dt>
                <dd className="font-display text-xl sm:text-2xl font-extrabold text-amber-300 tabular-nums mt-0.5">
                  {subjectsCount}
                </dd>
              </div>
              <div className="min-w-0 pl-1 sm:pl-2">
                <dt className="text-[11px] sm:text-xs font-semibold text-sky-200 truncate">
                  Latest Update
                </dt>
                <dd className="font-display text-sm sm:text-lg font-extrabold text-emerald-300 tabular-nums mt-1 sm:mt-0.5 truncate">
                  {formatAcademicDate(latestUpdatedMs)}
                </dd>
              </div>
            </dl>
          </motion.div>

          {/* Right Column (Desktop Only so Mobile stays compact & tight above the fold) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="hidden lg:flex lg:col-span-5"
          >
            <div className="relative w-full min-h-[400px] rounded-2xl overflow-hidden border-2 border-amber-400/50 bg-[#081B4B] shadow-2xl shadow-black/40">
              {!imgError ? (
                <img
                  src={HERO_CAMPUS_IMAGE}
                  alt="Students studying science in the sunlit Iqbal Science Academy hall and laboratory"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#081B4B] to-[#0B4F9F] text-white text-center">
                  <BookOpen className="w-12 h-12 mb-3 text-amber-400" aria-hidden="true" />
                  <p className="font-display text-xl font-bold">Iqbal Science Academy</p>
                  <p className="text-sm text-sky-100 mt-1">9th · 10th · FSc · Entry Test</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-[#040D24] via-[#040D24]/75 to-transparent text-white">
                <p className="text-xs font-bold text-amber-300">
                  9th · 10th · FSc Pre-Medical &amp; Pre-Engineering · MDCAT/ECAT
                </p>
                <p className="font-display text-base font-bold mt-0.5">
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
