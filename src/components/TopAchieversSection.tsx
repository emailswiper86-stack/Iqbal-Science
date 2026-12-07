import { Award } from 'lucide-react';
import { motion } from 'motion/react';
import type { TopAchiever } from '../types/academy';

interface TopAchieversSectionProps {
  achievers: TopAchiever[];
}

export function TopAchieversSection({ achievers }: TopAchieversSectionProps) {
  return (
    <section
      id="top-achievers"
      className="py-14 sm:py-18 border-t border-slate-200/80 dark:border-slate-800/80 bg-white/75 dark:bg-slate-900/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-1">
              Academic Honors
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Our Pride — Top Board &amp; Entry Test Achievers
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
            Consistent merit positions across BISE board examinations, MDCAT, and ECAT admissions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {achievers.map((achiever, idx) => (
            <motion.article
              key={achiever.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{
                duration: 0.3,
                delay: idx * 0.06,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-4 mb-5">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-gradient-to-br from-indigo-600 to-cyan-500 text-white flex items-center justify-center shrink-0">
                    {achiever.photoUrl ? (
                      <img
                        src={achiever.photoUrl}
                        alt={achiever.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-display text-xl font-bold">
                        {achiever.name
                          .split(' ')
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join('')}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white truncate">
                      {achiever.name}
                    </h3>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800/70 px-2.5 py-0.5 rounded-md mt-1">
                      <Award className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{achiever.badge}</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {achiever.session}
                </p>
                {achiever.subjectHighlight && (
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
                    {achiever.subjectHighlight}
                  </p>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-baseline justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Obtained Score
                </span>
                <span className="font-display text-xl font-extrabold text-indigo-600 dark:text-cyan-400 tabular-nums">
                  {achiever.score}
                </span>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
