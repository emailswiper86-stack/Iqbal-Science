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
      className="relative overflow-hidden py-14 sm:py-18 bg-gradient-to-br from-[#061336] via-[#081B4B] to-[#0D2563] text-white border-y-2 border-amber-500/40"
    >
      {/* Subtle Golden & Royal Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 w-96 h-96 rounded-full bg-amber-500/12 blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <p className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">
              Honor Roll &amp; Academic Distinction
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Our Pride — Top Board &amp; Entry Test Achievers
            </h2>
          </div>
          <p className="text-sm font-medium text-slate-200 max-w-md">
            Consistent merit positions across BISE board examinations, MDCAT, and ECAT admissions.
          </p>
        </div>

        {/* Horizontal Swipe on Mobile, 3-Column Grid on Desktop */}
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 no-scrollbar md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:pb-0">
          {achievers.map((achiever, idx) => (
            <motion.article
              key={achiever.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{
                duration: 0.25,
                delay: idx * 0.06,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="min-w-[82vw] sm:min-w-[340px] md:min-w-0 snap-center shrink-0 rounded-2xl border-[1.5px] border-amber-400/45 bg-slate-900/85 text-white p-6 shadow-xl shadow-black/30 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-4 mb-5">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-amber-400 bg-gradient-to-br from-[#081B4B] to-[#0B4F9F] text-white flex items-center justify-center shrink-0 shadow-md">
                    {achiever.photoUrl ? (
                      <img
                        src={achiever.photoUrl}
                        alt={achiever.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-display text-xl font-bold text-amber-300">
                        {achiever.name
                          .split(' ')
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join('')}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold text-white truncate">
                      {achiever.name}
                    </h3>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 bg-amber-500/15 border border-amber-400/50 px-2.5 py-0.5 rounded-md mt-1">
                      <Award className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                      <span>{achiever.badge}</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs font-semibold text-sky-200">
                  {achiever.session}
                </p>
                {achiever.subjectHighlight && (
                  <p className="text-sm font-medium text-slate-100 mt-1">
                    {achiever.subjectHighlight}
                  </p>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-amber-400/20 flex items-baseline justify-between">
                <span className="text-xs font-semibold text-slate-200">
                  Obtained Score
                </span>
                <span className="font-display text-xl font-extrabold text-amber-400 tabular-nums">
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
