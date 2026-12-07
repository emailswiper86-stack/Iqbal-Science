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
      className="bg-[#040D24] border-b border-amber-500/40 text-white text-xs sm:text-sm"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <Megaphone className="w-4 h-4 shrink-0 text-amber-400" aria-hidden="true" />
          <p className="font-medium leading-snug text-white">{text}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss announcement"
          className="p-1.5 rounded-lg text-amber-300 hover:bg-white/10 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
