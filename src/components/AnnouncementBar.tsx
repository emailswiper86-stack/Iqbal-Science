import { Megaphone, X } from 'lucide-react';

interface AnnouncementBarProps {
  text: string;
  active: boolean;
  dismissed: boolean;
  onDismiss: () => void;
}

export function AnnouncementBar({
  text,
  active,
  dismissed,
  onDismiss,
}: AnnouncementBarProps) {
  if (!active || dismissed || !text.trim()) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Academy notice"
      className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-cyan-600 text-white text-xs sm:text-sm"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <Megaphone className="w-4 h-4 shrink-0 text-amber-300" aria-hidden="true" />
          <p className="font-medium leading-snug">{text}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss announcement"
          className="p-1.5 rounded-lg hover:bg-white/15 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
