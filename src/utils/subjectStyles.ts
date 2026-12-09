import type { Subject } from '../types/academy';

export interface SubjectVisualStyle {
  topBarClass: string;
  badgeClass: string;
  accentText: string;
  iconBg: string;
  ringClass: string;
}

export const SUBJECT_STYLES: Record<Subject, SubjectVisualStyle> = {
  Physics: {
    topBarClass: 'bg-[#0B4F9F]',
    badgeClass:
      'bg-[#0B4F9F] text-white border-[#0B4F9F] dark:bg-[#0B4F9F] dark:text-white dark:border-[#1E6BC9]',
    accentText: 'text-[#0B4F9F] dark:text-sky-400',
    iconBg: 'bg-[#0B4F9F] text-white shadow-sm shadow-[#0B4F9F]/30',
    ringClass: 'focus-visible:ring-[#0B4F9F]',
  },
  Mathematics: {
    topBarClass: 'bg-[#4338CA]',
    badgeClass:
      'bg-[#4338CA] text-white border-[#4338CA] dark:bg-[#4338CA] dark:text-white dark:border-indigo-500',
    accentText: 'text-[#4338CA] dark:text-indigo-400',
    iconBg: 'bg-[#4338CA] text-white shadow-sm shadow-[#4338CA]/30',
    ringClass: 'focus-visible:ring-[#4338CA]',
  },
  Chemistry: {
    topBarClass: 'bg-[#D97706]',
    badgeClass:
      'bg-[#D97706] text-white border-[#D97706] dark:bg-[#D97706] dark:text-white dark:border-amber-500',
    accentText: 'text-[#B45309] dark:text-amber-400',
    iconBg: 'bg-[#D97706] text-white shadow-sm shadow-[#D97706]/30',
    ringClass: 'focus-visible:ring-[#D97706]',
  },
  Biology: {
    topBarClass: 'bg-[#059669]',
    badgeClass:
      'bg-[#059669] text-white border-[#059669] dark:bg-[#059669] dark:text-white dark:border-emerald-500',
    accentText: 'text-[#047857] dark:text-emerald-400',
    iconBg: 'bg-[#059669] text-white shadow-sm shadow-[#059669]/30',
    ringClass: 'focus-visible:ring-[#059669]',
  },
  English: {
    topBarClass: 'bg-[#475569]',
    badgeClass:
      'bg-[#475569] text-white border-[#475569] dark:bg-[#475569] dark:text-white dark:border-slate-500',
    accentText: 'text-[#334155] dark:text-slate-300',
    iconBg: 'bg-[#475569] text-white shadow-sm shadow-[#475569]/30',
    ringClass: 'focus-visible:ring-[#475569]',
  },
  'Computer Science': {
    topBarClass: 'bg-[#DC2626]',
    badgeClass:
      'bg-[#DC2626] text-white border-[#DC2626] dark:bg-[#DC2626] dark:text-white dark:border-red-500',
    accentText: 'text-[#B91C1C] dark:text-red-400',
    iconBg: 'bg-[#DC2626] text-white shadow-sm shadow-[#DC2626]/30',
    ringClass: 'focus-visible:ring-[#DC2626]',
  },
};
