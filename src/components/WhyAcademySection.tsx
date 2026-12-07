import { ClipboardCheck, FileText, GraduationCap, Lightbulb } from 'lucide-react';
import { motion } from 'motion/react';

const ACADEMY_PILLARS = [
  {
    title: 'Concept-Driven Lectures',
    description:
      'Deep visual and practical clarity that connects textbook theory directly to real laboratory phenomena.',
    icon: Lightbulb,
    gradient: 'from-indigo-600 to-cyan-500',
  },
  {
    title: 'Exam-Focused Notes',
    description:
      'Board and Entry Test structured material with derivations, MCQs, and solved past-paper numericals.',
    icon: FileText,
    gradient: 'from-cyan-500 to-emerald-500',
  },
  {
    title: 'Regular Assessment Tests',
    description:
      'Weekly chapter-wise tests and cumulative grand exams to measure progress before finals.',
    icon: ClipboardCheck,
    gradient: 'from-emerald-500 to-teal-600',
  },
  {
    title: 'Dedicated Mentorship',
    description:
      'Individual academic attention, small batch sizes, and direct teacher guidance for every student.',
    icon: GraduationCap,
    gradient: 'from-amber-500 to-orange-500',
  },
];

export function WhyAcademySection() {
  return (
    <section
      id="why-academy"
      className="py-10 sm:py-14 border-y border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-indigo-600 dark:text-cyan-400 uppercase tracking-wider mb-1">
              Academic Excellence
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Why Iqbal Science Academy
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
            Built around disciplined preparation, conceptual mastery, and consistent board results.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {ACADEMY_PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <motion.article
                key={pillar.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{
                  duration: 0.3,
                  delay: idx * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
              >
                <div
                  className={`w-11 h-11 rounded-xl bg-gradient-to-br ${pillar.gradient} text-white flex items-center justify-center mb-4 shadow-sm`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-2">
                  {pillar.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pillar.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
