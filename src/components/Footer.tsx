interface FooterProps {
  campusAddress: string;
  onOpenTeacherPortal: () => void;
}

export function Footer({ campusAddress, onOpenTeacherPortal }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="font-display text-base font-bold text-slate-900 dark:text-white">
            Iqbal Science Academy
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {campusAddress}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
          <a href="#notes-catalog" className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors">
            Study Notes
          </a>
          <a href="#why-academy" className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors">
            Why Us
          </a>
          <a href="#top-achievers" className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors">
            Top Achievers
          </a>
          <a href="#visit-campus" className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors">
            Campus Map
          </a>
          <button
            type="button"
            onClick={onOpenTeacherPortal}
            className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
          >
            Teacher Portal
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 pt-6 border-t border-slate-100 dark:border-slate-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-500">
        <p>© {new Date().getFullYear()} Iqbal Science Academy. All rights reserved.</p>
        <p>Open Study Notes Portal · 9th, 10th, FSc &amp; Entry Test</p>
      </div>
    </footer>
  );
}
