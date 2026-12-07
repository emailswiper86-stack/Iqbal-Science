import { Clock, MapPin, MessageCircle, Navigation } from 'lucide-react';
import type { AcademySettings } from '../types/academy';
import { buildWhatsAppUrl } from '../utils/notesLogic';

interface CampusMapSectionProps {
  settings: AcademySettings;
}

export function CampusMapSection({ settings }: CampusMapSectionProps) {
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber);

  return (
    <section
      id="visit-campus"
      className="py-14 sm:py-18 bg-[#E2E8F0] dark:bg-[#0B1530]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-bold text-[#0B4F9F] dark:text-amber-400 uppercase tracking-wider mb-1">
            Campus &amp; Admissions
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#081B4B] dark:text-white tracking-tight">
            Visit Our Campus
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Deep Navy Header + High-Contrast Campus Card */}
          <div className="lg:col-span-5 rounded-2xl overflow-hidden border-[1.5px] border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg shadow-slate-900/10 flex flex-col justify-between">
            <div>
              {/* Deep Navy & Torch Gold Card Header */}
              <div className="bg-gradient-to-r from-[#061336] to-[#0D2563] border-b-2 border-amber-400 px-6 py-5 text-white">
                <h3 className="font-display text-lg sm:text-xl font-extrabold text-white">
                  Iqbal Science Academy — Main Campus
                </h3>
                <p className="text-xs sm:text-sm font-medium text-amber-300 mt-1">
                  Matric Science · FSc Pre-Medical &amp; Pre-Engineering · MDCAT/ECAT
                </p>
              </div>

              <div className="p-6 space-y-5">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#0B4F9F] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#081B4B] dark:text-amber-400 uppercase tracking-wide">
                      Campus Address
                    </p>
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-white mt-0.5 leading-snug">
                      {settings.campusAddress}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#D97706] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#081B4B] dark:text-amber-400 uppercase tracking-wide">
                      Daily Class Timings
                    </p>
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-white mt-0.5 tabular-nums">
                      {settings.classTimings}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#059669] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#081B4B] dark:text-amber-400 uppercase tracking-wide">
                      Admissions &amp; WhatsApp Desk
                    </p>
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-white mt-0.5 tabular-nums">
                      {settings.whatsappNumber}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 pb-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[160px] min-h-[44px] px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-[#059669]/25 transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp Campus</span>
              </a>

              <a
                href={settings.mapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[150px] min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B4F9F] hover:bg-[#083D7D] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-[#0B4F9F]/25 transition-colors"
              >
                <Navigation className="w-4 h-4 text-amber-300" aria-hidden="true" />
                <span>Get Directions</span>
              </a>
            </div>
          </div>

          {/* Right Column: Interactive Google Map Iframe */}
          <div className="lg:col-span-7 min-h-[340px] lg:min-h-[420px] rounded-2xl overflow-hidden border-[1.5px] border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg shadow-slate-900/10 relative">
            <iframe
              title="Iqbal Science Academy Okara Campus Location Map"
              src={settings.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full min-h-[340px] border-0"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </section>
  );
}
