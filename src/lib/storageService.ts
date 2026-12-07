import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from './firebase';
import { getLocalBlob, saveLocalBlob } from './localFallbackStore';
import type { NoteAttachment } from '../types/academy';

export function isImageMimeOrName(mimeType: string, name: string): boolean {
  if (mimeType.startsWith('image/')) return true;
  return /\.(jpe?g|png|webp|gif)$/i.test(name);
}

export function isPdfMimeOrName(mimeType: string, name: string): boolean {
  if (mimeType === 'application/pdf') return true;
  return /\.pdf$/i.test(name);
}

export function isTextMimeOrName(mimeType: string, name: string): boolean {
  if (mimeType.startsWith('text/')) return true;
  return /\.txt$/i.test(name);
}

export function isWordMimeOrName(mimeType: string, name: string): boolean {
  if (
    mimeType === 'application/msword' ||
    mimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return true;
  }
  return /\.(docx?)$/i.test(name);
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(
  file: File,
  options: { maxDimension: number; quality: number },
): Promise<{ blob: Blob; dataUrl: string; mimeType: string }> {
  const sourceDataUrl = await fileToDataUrl(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const { width, height } = img;
      const scale = Math.min(
        1,
        options.maxDimension / Math.max(width || 1, height || 1),
      );
      const targetW = Math.max(1, Math.round(width * scale));
      const targetH = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          blob: file,
          dataUrl: sourceDataUrl,
          mimeType: file.type || 'image/jpeg',
        });
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const outputMime = 'image/jpeg';
      const compressedDataUrl = canvas.toDataURL(outputMime, options.quality);
      canvas.toBlob(
        (blob) => {
          resolve({
            blob: blob ?? file,
            dataUrl: compressedDataUrl,
            mimeType: outputMime,
          });
        },
        outputMime,
        options.quality,
      );
    };
    img.onerror = () => {
      resolve({
        blob: file,
        dataUrl: sourceDataUrl,
        mimeType: file.type || 'image/jpeg',
      });
    };
    img.src = sourceDataUrl;
  });
}

async function tryFirebaseStorageUpload(
  blob: Blob,
  storagePath: string,
  onProgress?: (percent: number) => void,
): Promise<string> {
  const storageRef = ref(storage, storagePath);
  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, blob);
    const timeoutId = window.setTimeout(() => {
      uploadTask.cancel();
      reject(new Error('Firebase Storage upload timed out.'));
    }, 12000);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const pct = Math.round(
          (snapshot.bytesTransferred / Math.max(1, snapshot.totalBytes)) * 100,
        );
        onProgress?.(pct);
      },
      (error) => {
        window.clearTimeout(timeoutId);
        reject(error);
      },
      async () => {
        window.clearTimeout(timeoutId);
        try {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          onProgress?.(100);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      },
    );
  });
}

export async function uploadStudyFile(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<NoteAttachment> {
  onProgress?.(10);
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const isImage = isImageMimeOrName(file.type, file.name);

  let uploadBlob: Blob = file;
  let fallbackDataUrl = '';
  let finalMime = file.type || 'application/octet-stream';

  if (isImage) {
    const compressed = await compressImageFile(file, {
      maxDimension: 1600,
      quality: 0.82,
    });
    uploadBlob = compressed.blob;
    fallbackDataUrl = compressed.dataUrl;
    finalMime = compressed.mimeType;
  }

  onProgress?.(25);

  if (auth.currentUser) {
    try {
      const storagePath = `study-notes/${Date.now()}_${safeName}`;
      const downloadUrl = await tryFirebaseStorageUpload(
        uploadBlob,
        storagePath,
        onProgress,
      );
      return {
        name: file.name,
        url: downloadUrl,
        mimeType: finalMime,
        sizeBytes: uploadBlob.size,
      };
    } catch {
      // Fall back cleanly to compressed Data URL / IndexedDB below
    }
  }

  if (!fallbackDataUrl) {
    fallbackDataUrl = await fileToDataUrl(uploadBlob);
  }
  onProgress?.(75);

  let finalUrl = fallbackDataUrl;
  // Keep Firestore-compatible sizes inline if <= 360KB; otherwise store in IndexedDB blob store
  if (fallbackDataUrl.length > 360000) {
    const blobId = `note_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    finalUrl = await saveLocalBlob(blobId, fallbackDataUrl);
  }

  onProgress?.(100);
  return {
    name: file.name,
    url: finalUrl,
    mimeType: finalMime,
    sizeBytes: uploadBlob.size,
  };
}

export async function uploadAchieverPhoto(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<string> {
  onProgress?.(15);
  const compressed = await compressImageFile(file, {
    maxDimension: 400,
    quality: 0.85,
  });
  onProgress?.(45);

  if (auth.currentUser) {
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `achievers/${Date.now()}_${safeName}.jpg`;
      const url = await tryFirebaseStorageUpload(
        compressed.blob,
        storagePath,
        onProgress,
      );
      return url;
    } catch {
      // Fallback to compressed 400x400 Data URL (fits directly inside Firestore photoUrl)
    }
  }

  onProgress?.(100);
  return compressed.dataUrl;
}

export async function resolveAttachmentUrl(url: string): Promise<string> {
  if (!url) return '';
  if (!url.startsWith('isa-local://')) return url;
  const resolved = await getLocalBlob(url);
  return resolved ?? '';
}

export async function readTextFromUrlOrData(url: string): Promise<string> {
  const resolved = await resolveAttachmentUrl(url);
  if (!resolved) return '';
  if (resolved.startsWith('data:text/')) {
    const commaIdx = resolved.indexOf(',');
    if (commaIdx === -1) return '';
    const meta = resolved.slice(0, commaIdx);
    const body = resolved.slice(commaIdx + 1);
    if (meta.includes(';base64')) {
      try {
        return atob(body);
      } catch {
        return '';
      }
    }
    return decodeURIComponent(body);
  }
  const resp = await fetch(resolved);
  return await resp.text();
}
