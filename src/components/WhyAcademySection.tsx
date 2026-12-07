import { ClipboardCheck, FileText, GraduationCap, Lightbulb } from 'lucide-react';
import { motion } from 'motion/react';

const ACADEMY_PILLARS = [
  {
    title: 'Concept-Driven Lectures',
    description:
      'Deep visual and practical clarity connecting textbook theory to real laboratory phenomena.',
    icon: Lightbulb,
    topBar: 'bg-[#0B4F9F]',
    iconBg: 'bg-[#0B4F9F]',
  },
  {
    title: 'Exam-Focused Notes',
    description:
      'Board and Entry Test structured material with derivations, MCQs, and solved numericals.',
    icon: FileText,
    topBar: 'bg-[#F59E0B]',
    iconBg: 'bg-[#D97706]',
  },
  {
    title: 'Regular Assessment Tests',
    description:
      'Weekly chapter-wise tests and cumulative grand exams to track progress before finals.',
    icon: ClipboardCheck,
    topBar: 'bg-[#059669]',
    iconBg: 'bg-[#059669]',
  },
  {
    title: 'Dedicated Mentorship',
    description:
      'Individual academic attention, focused batch sizes, and direct teacher guidance.',
    icon: GraduationCap,
    topBar: 'bg-[#DC2626]',
    iconBg: 'bg-[#DC2626]',
  },
];

export function WhyAcademySection() {
  return (
    <section
      id="why-academy"
      className="py-10 sm:py-14 bg-[#EEF2FF] dark:bg-[#0B1530] border-b-[1.5px] border-[#CBD5E1] dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6 sm:mb-8">
          <div>
            <p className="text-xs font-bold text-[#0B4F9F] dark:text-amber-400 uppercase tracking-wider mb-1">
              Academic Excellence
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#081B4B] dark:text-white tracking-tight">
              Why Iqbal Science Academy
            </h2>
          </div>
          <p className="text-sm font-medium text-[#1E293B] dark:text-slate-200 max-w-md">
            Built around disciplined preparation, conceptual mastery, and consistent board results.
          </p>
        </div>

        {/* 2x2 Tight Grid on Mobile, 4 Columns on Desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {ACADEMY_PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <motion.article
                key={pillar.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{
                  duration: 0.25,
                  delay: idx * 0.05,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="relative overflow-hidden rounded-2xl border-[1.5px] border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg shadow-slate-900/10 hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
              >
                <div className={`h-1 w-full ${pillar.topBar}`} />
                <div className="p-4 sm:p-6 flex-1">
                  <div
                    className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl ${pillar.iconBg} text-white flex items-center justify-center mb-3 sm:mb-4 shadow-md`}
                  >
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-white leading-snug mb-1.5 sm:mb-2">
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#1E293B] dark:text-slate-200 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
