import type { Subject } from '../types/academy';

export interface SubjectVisualStyle {
  badgeClass: string;
  accentText: string;
  iconBg: string;
  ringClass: string;
}

export const SUBJECT_STYLES: Record<Subject, SubjectVisualStyle> = {
  Physics: {
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70',
    accentText: 'text-indigo-600 dark:text-indigo-400',
    iconBg: 'bg-gradient-to-br from-indigo-600 to-cyan-500 text-white',
    ringClass: 'focus-visible:ring-indigo-500',
  },
  Chemistry: {
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    accentText: 'text-amber-600 dark:text-amber-400',
    iconBg: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white',
    ringClass: 'focus-visible:ring-amber-500',
  },
  Biology: {
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white',
    ringClass: 'focus-visible:ring-emerald-500',
  },
  Mathematics: {
    badgeClass:
      'bg-cyan-50 text-cyan-800 border-cyan-200/80 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/70',
    accentText: 'text-cyan-700 dark:text-cyan-300',
    iconBg: 'bg-gradient-to-br from-cyan-500 to-indigo-600 text-white',
    ringClass: 'focus-visible:ring-cyan-500',
  },
  'Computer Science': {
    badgeClass:
      'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700',
    accentText: 'text-indigo-600 dark:text-cyan-400',
    iconBg: 'bg-gradient-to-br from-slate-800 to-indigo-600 text-white',
    ringClass: 'focus-visible:ring-indigo-500',
  },
};
