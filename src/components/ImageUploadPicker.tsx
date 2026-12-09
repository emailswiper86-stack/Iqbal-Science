import { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, UploadCloud, X } from 'lucide-react';
import { uploadCompressedImage } from '../lib/storageService';

interface ImageUploadPickerProps {
  id: string;
  label: string;
  value: string;
  folder: string;
  shape?: 'circle' | 'landscape';
  helperText?: string;
  buttonLabel?: string;
  onChange: (nextUrl: string) => void;
  onUploaded?: () => void;
  onError?: (err: unknown) => void;
}

export function ImageUploadPicker({
  id,
  label,
  value,
  folder,
  shape = 'circle',
  helperText = 'Drag & drop a JPG, PNG, or WEBP image or browse from your device (auto-resized).',
  buttonLabel,
  onChange,
  onUploaded,
  onError,
}: ImageUploadPickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      onError?.(new Error('Please select a JPG, PNG, or WEBP image file.'));
      return;
    }

    setProgress(10);
    try {
      const url = await uploadCompressedImage(file, folder, (pct) => {
        setProgress(pct);
      });
      onChange(url);
      onUploaded?.();
    } catch (err) {
      onError?.(err);
    } finally {
      setProgress(null);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const hasImage = Boolean(value && value.trim().length > 0);
  const resolvedButtonLabel =
    buttonLabel || (hasImage ? 'Change Image' : 'Upload Image');

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
      >
        {label}
      </label>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          void handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`flex items-center gap-3.5 p-3 rounded-2xl border-2 border-dashed transition-colors ${
          dragActive
            ? 'border-[#0B4F9F] bg-indigo-50/80 dark:bg-indigo-950/40'
            : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60'
        }`}
      >
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          onChange={(e) => void handleFile(e.target.files?.[0])}
          className="sr-only"
        />

        <div
          className={`bg-slate-200 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center ${
            shape === 'circle'
              ? 'w-14 h-14 rounded-full ring-2 ring-amber-400'
              : 'w-20 h-14 rounded-xl ring-1 ring-slate-300 dark:ring-slate-700'
          }`}
        >
          {hasImage ? (
            <img
              src={value}
              alt={`${label} preview`}
              className="w-full h-full object-cover"
            />
          ) : shape === 'circle' ? (
            <Camera className="w-5 h-5 text-slate-400" aria-hidden="true" />
          ) : (
            <ImageIcon className="w-5 h-5 text-slate-400" aria-hidden="true" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={progress !== null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#081B4B] hover:bg-[#0D2563] text-amber-300 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{progress !== null ? `Uploading ${progress}%` : resolvedButtonLabel}</span>
            </button>
            {hasImage && (
              <button
                type="button"
                onClick={() => onChange('')}
                aria-label={`Remove ${label}`}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <X className="w-3 h-3" aria-hidden="true" />
                <span>Remove</span>
              </button>
            )}
          </div>

          {progress !== null ? (
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          ) : (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {helperText}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
