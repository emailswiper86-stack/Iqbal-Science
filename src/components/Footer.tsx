import { ISA_CREST_LOGO_URL } from '../constants/brand';

interface FooterProps {
  campusAddress: string;
  onOpenTeacherPortal: () => void;
}

export function Footer({ campusAddress, onOpenTeacherPortal }: FooterProps) {
  return (
    <footer className="bg-[#040D24] text-white border-t-2 border-amber-500/40 py-10 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-3.5">
          <img
            src={ISA_CREST_LOGO_URL}
            alt="Iqbal Science Academy Official Crest"
            className="w-12 h-12 rounded-full object-cover bg-white ring-2 ring-amber-400 shadow-md shrink-0"
          />
          <div>
            <p className="font-display text-base sm:text-lg font-extrabold text-white">
              Iqbal Science Academy
            </p>
            <p className="text-xs font-bold text-amber-400 tracking-wide">
              Knowledge is Power
            </p>
            <p className="text-xs text-slate-300 mt-0.5">{campusAddress}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs sm:text-sm font-semibold text-slate-200">
          <a
            href="#notes-catalog"
            className="hover:text-amber-300 transition-colors"
          >
            Study Notes
          </a>
          <a
            href="#why-academy"
            className="hover:text-amber-300 transition-colors"
          >
            Why Us
          </a>
          <a
            href="#top-achievers"
            className="hover:text-amber-300 transition-colors"
          >
            Top Achievers
          </a>
          <a
            href="#visit-campus"
            className="hover:text-amber-300 transition-colors"
          >
            Campus Map
          </a>
          <button
            type="button"
            onClick={onOpenTeacherPortal}
            className="text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
          >
            Teacher Portal
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-7 pt-6 border-t border-amber-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-300">
        <p>© {new Date().getFullYear()} Iqbal Science Academy. All rights reserved.</p>
        <p className="text-amber-300/90 font-medium">
          Open Study Notes Portal · 9th, 10th, FSc &amp; Entry Test
        </p>
      </div>
    </footer>
  );
}
