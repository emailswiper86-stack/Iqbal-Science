import { useState } from 'react';
import { Lock, Menu, Moon, Sun, UserCheck, X } from 'lucide-react';
import { ISA_CREST_LOGO_URL } from '../constants/brand';
import type { ThemeMode } from '../types/academy';

interface NavbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenTeacherPortal: () => void;
  isTeacherSignedIn: boolean;
}

const NAV_ITEMS = [
  { label: 'Study Notes', href: '#notes-catalog' },
  { label: 'Why Us', href: '#why-academy' },
  { label: 'Achievers', href: '#top-achievers' },
  { label: 'Campus', href: '#visit-campus' },
];

export function Navbar({
  theme,
  onToggleTheme,
  onOpenTeacherPortal,
  isTeacherSignedIn,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b-[1.5px] border-[#CBD5E1] dark:border-slate-800 bg-white/95 dark:bg-[#061336]/95 backdrop-blur-md shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Circular ISA Crest + Single-line brand wordmark */}
        <a
          href="#top"
          className="flex items-center gap-2.5 sm:gap-3 whitespace-nowrap shrink-0 group"
        >
          <img
            src={ISA_CREST_LOGO_URL}
            alt="Iqbal Science Academy Official Crest"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover bg-white ring-2 ring-amber-500 shadow-sm shrink-0"
          />
          <span className="font-display text-base sm:text-xl font-extrabold tracking-tight text-[#081B4B] dark:text-white group-hover:text-[#0B4F9F] dark:group-hover:text-amber-400 transition-colors whitespace-nowrap">
            Iqbal Science Academy
          </span>
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#0F172A] dark:text-slate-100"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#0B4F9F] dark:hover:border-amber-400 hover:text-[#0B4F9F] dark:hover:text-amber-300 transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Theme toggle + Teacher Portal CTA + Mobile menu trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="w-10 h-10 inline-flex items-center justify-center rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-slate-700 bg-[#F1F5F9] dark:bg-[#0D2563] text-[#081B4B] dark:text-amber-300 hover:border-[#0B4F9F] dark:hover:border-amber-400 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9F]"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-[#081B4B]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenTeacherPortal}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 bg-gradient-to-r from-[#081B4B] to-[#0B4F9F] text-white border border-amber-400/35 hover:border-amber-400 shadow-md shadow-[#081B4B]/20 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {isTeacherSignedIn ? (
              <UserCheck className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            )}
            <span>{isTeacherSignedIn ? 'Teacher Dashboard' : 'Teacher Portal'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden w-11 h-11 inline-flex items-center justify-center rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-[#0D2563] text-[#081B4B] dark:text-white hover:border-[#0B4F9F] transition-colors cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#CBD5E1] dark:border-slate-800 bg-white dark:bg-[#061336] px-4 py-4 space-y-2 shadow-lg">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-sm font-bold text-[#081B4B] dark:text-white hover:bg-[#EEF2FF] dark:hover:bg-[#0D2563] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="pt-2 border-t border-[#CBD5E1] dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenTeacherPortal();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-[#081B4B] to-[#0B4F9F] text-white border border-amber-400/40 shadow-md transition-colors cursor-pointer"
            >
              {isTeacherSignedIn ? (
                <UserCheck className="w-4 h-4 text-amber-300" aria-hidden="true" />
              ) : (
                <Lock className="w-4 h-4 text-amber-300" aria-hidden="true" />
              )}
              <span>{isTeacherSignedIn ? 'Teacher Dashboard' : 'Teacher Portal'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
