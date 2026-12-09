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
  options: {
    maxDimension: number;
    quality: number;
    preserveTransparency?: boolean;
  },
): Promise<{ blob: Blob; dataUrl: string; mimeType: string }> {
  const sourceDataUrl = await fileToDataUrl(file);
  const keepAlpha =
    Boolean(options.preserveTransparency) &&
    (file.type === 'image/png' ||
      file.type === 'image/webp' ||
      /\.(png|webp)$/i.test(file.name));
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
      if (!keepAlpha) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const outputMime = keepAlpha ? 'image/png' : 'image/jpeg';
      let compressedDataUrl = keepAlpha
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL('image/jpeg', options.quality);
      let finalMime = outputMime;

      if (keepAlpha && compressedDataUrl.length > 260000) {
        finalMime = 'image/webp';
        compressedDataUrl = canvas.toDataURL('image/webp', options.quality);
        if (compressedDataUrl.length > 260000) {
          finalMime = 'image/jpeg';
          ctx.globalCompositeOperation = 'destination-over';
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetW, targetH);
          compressedDataUrl = canvas.toDataURL('image/jpeg', options.quality);
        }
      }

      resolve({
        blob: dataUrlToBlob(compressedDataUrl, file, finalMime),
        dataUrl: compressedDataUrl,
        mimeType: finalMime,
      });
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

function dataUrlToBlob(dataUrl: string, fallback: Blob, mimeType: string): Blob {
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return fallback;
    const base64 = dataUrl.slice(commaIdx + 1);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType });
  } catch {
    return fallback;
  }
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

export async function uploadCompressedImage(
  file: File,
  folder = 'uploads',
  onProgress?: (percent: number) => void,
): Promise<string> {
  onProgress?.(15);
  const compressed = await compressImageFile(file, {
    maxDimension: 600,
    quality: 0.82,
    preserveTransparency: folder === 'branding',
  });
  onProgress?.(45);

  if (auth.currentUser) {
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const ext =
        compressed.mimeType === 'image/png'
          ? 'png'
          : compressed.mimeType === 'image/webp'
            ? 'webp'
            : 'jpg';
      const storagePath = `${folder}/${Date.now()}_${safeName}.${ext}`;
      const url = await tryFirebaseStorageUpload(
        compressed.blob,
        storagePath,
        onProgress,
      );
      return url;
    } catch {
      // Fallback cleanly to compressed Data URL so uploads never fail
    }
  }

  onProgress?.(100);
  return compressed.dataUrl;
}

export async function uploadAchieverPhoto(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<string> {
  return uploadCompressedImage(file, 'achievers', onProgress);
}

export async function resolveAttachmentUrl(url: string): Promise<string> {
  if (!url) return '';
  if (!url.startsWith('isa-local://')) return url;
  const resolved = await getLocalBlob(url);
  return resolved ?? '';
}

function decodeBase64Utf8(base64: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

export async function resolveRenderableUrl(
  url: string,
  mimeHint?: string,
): Promise<{
  rawResolvedUrl: string;
  renderUrl: string;
  objectUrl?: string;
  isDataOrLocal: boolean;
}> {
  const rawResolvedUrl = await resolveAttachmentUrl(url);
  if (!rawResolvedUrl) {
    return { rawResolvedUrl: '', renderUrl: '', isDataOrLocal: true };
  }
  if (rawResolvedUrl.startsWith('data:')) {
    const mimeMatch = /^data:([^;,]+)/i.exec(rawResolvedUrl);
    const mime = mimeMatch?.[1] || mimeHint || 'application/octet-stream';
    const blob = dataUrlToBlob(rawResolvedUrl, new Blob([]), mime);
    if (blob.size > 0) {
      const objectUrl = URL.createObjectURL(blob);
      return {
        rawResolvedUrl,
        renderUrl: objectUrl,
        objectUrl,
        isDataOrLocal: true,
      };
    }
    return {
      rawResolvedUrl,
      renderUrl: rawResolvedUrl,
      isDataOrLocal: true,
    };
  }
  return {
    rawResolvedUrl,
    renderUrl: rawResolvedUrl,
    isDataOrLocal: false,
  };
}

export async function readTextFromUrlOrData(url: string): Promise<string> {
  const resolved = await resolveAttachmentUrl(url);
  if (!resolved) return '';
  if (resolved.startsWith('data:')) {
    const commaIdx = resolved.indexOf(',');
    if (commaIdx === -1) return '';
    const meta = resolved.slice(0, commaIdx);
    const body = resolved.slice(commaIdx + 1);
    if (meta.includes(';base64')) {
      try {
        return decodeBase64Utf8(body);
      } catch {
        return '';
      }
    }
    return decodeURIComponent(body);
  }
  const resp = await fetch(resolved);
  return await resp.text();
}

export async function triggerAttachmentDownload(
  url: string,
  filename: string,
  mimeHint?: string,
): Promise<boolean> {
  const resolved = await resolveRenderableUrl(url, mimeHint);
  if (!resolved.renderUrl) return false;

  const link = document.createElement('a');
  link.href = resolved.renderUrl;
  link.download = filename || 'study-material';
  if (!resolved.objectUrl) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (resolved.objectUrl) {
    window.setTimeout(() => {
      URL.revokeObjectURL(resolved.objectUrl!);
    }, 60000);
  }
  return true;
}

export function triggerTextContentDownload(
  content: string,
  filename: string,
): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename || 'study-note.txt';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 60000);
}
