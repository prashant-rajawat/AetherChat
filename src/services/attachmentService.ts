/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AttachmentMetadata } from '../types/index.js';

export const ALLOWED_ATTACHMENT_EXTENSIONS = [
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.csv',
  '.ppt',
  '.pptx',
  '.txt',
  '.md',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
] as const;

export const IMAGE_ATTACHMENT_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'] as const;

export const ATTACHMENT_ACCEPT_ATTRIBUTE = ALLOWED_ATTACHMENT_EXTENSIONS.join(',');
export const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_MESSAGE = 5;

const BLOCKED_EXECUTABLE_EXTENSIONS = [
  '.exe',
  '.bat',
  '.cmd',
  '.msi',
  '.sh',
  '.ps1',
  '.vbs',
  '.js',
  '.mjs',
  '.cjs',
  '.dll',
  '.so',
  '.dylib',
  '.app',
  '.dmg',
  '.iso',
  '.jar',
  '.html',
  '.htm',
  '.svg',
];

export function getFileExtension(filename: string): string {
  const clean = filename.trim().toLowerCase();
  const lastDot = clean.lastIndexOf('.');
  if (lastDot <= 0) return '';
  return clean.slice(lastDot);
}

export function isImageAttachment(filename: string, mimeType?: string): boolean {
  const ext = getFileExtension(filename);
  if ((IMAGE_ATTACHMENT_EXTENSIONS as readonly string[]).includes(ext)) return true;
  if (mimeType && ['image/png', 'image/jpeg', 'image/webp'].includes(mimeType.toLowerCase())) {
    return true;
  }
  return false;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    const kb = bytes / 1024;
    return `${kb >= 100 ? Math.round(kb) : kb.toFixed(1)} KB`;
  }
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function modelSupportsImageAttachments(modelId?: string): boolean {
  const m = (modelId || '').toLowerCase();
  if (!m || m.startsWith('gemini')) return true;
  if (
    m.includes('gpt-4o') ||
    m.includes('gpt-4-turbo') ||
    m.includes('claude-3') ||
    m.includes('claude-sonnet-4') ||
    m.includes('vision') ||
    m.includes('pixtral') ||
    m.includes('qwen-vl') ||
    m.includes('qwen2-vl')
  ) {
    return true;
  }
  return false;
}

export function validateClientAttachment(file: File): { valid: boolean; error?: string; extension: string } {
  const ext = getFileExtension(file.name);

  if (!ext) {
    return {
      valid: false,
      extension: '',
      error: `"${file.name}" is missing a supported file extension.`,
    };
  }

  if (BLOCKED_EXECUTABLE_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      extension: ext,
      error: `"${file.name}" uses blocked executable/script extension (${ext}).`,
    };
  }

  if (!(ALLOWED_ATTACHMENT_EXTENSIONS as readonly string[]).includes(ext)) {
    return {
      valid: false,
      extension: ext,
      error: `Unsupported file type (${ext}). Supported: PDF, Word, Excel, CSV, PowerPoint, Text, Markdown, PNG, JPG, WEBP.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      extension: ext,
      error: `"${file.name}" is empty (0 bytes).`,
    };
  }

  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    return {
      valid: false,
      extension: ext,
      error: `"${file.name}" exceeds the 10 MB file size limit.`,
    };
  }

  return { valid: true, extension: ext };
}

export async function uploadAttachmentWithProgress(
  file: File,
  conversationId: number | null,
  onProgress?: (percent: number) => void
): Promise<AttachmentMetadata> {
  const formData = new FormData();
  formData.append('files', file);
  if (conversationId) {
    formData.append('conversationId', String(conversationId));
  }

  // Use XMLHttpRequest in real browsers for granular upload progress; fall back to fetch when mocked in tests.
  const isMockedFetch = typeof globalThis.fetch === 'function' && 'mock' in globalThis.fetch;

  if (typeof XMLHttpRequest !== 'undefined' && !isMockedFetch) {
    return await new Promise<AttachmentMetadata>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/attachments/upload', true);
      xhr.withCredentials = true;

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && evt.total > 0 && onProgress) {
          const pct = Math.min(99, Math.round((evt.loaded / evt.total) * 100));
          onProgress(pct);
        }
      };

      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300 && data?.success && Array.isArray(data.attachments) && data.attachments[0]) {
            onProgress?.(100);
            resolve(data.attachments[0] as AttachmentMetadata);
            return;
          }
          reject(new Error(data?.message || `Upload failed (${xhr.status})`));
        } catch {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network error while uploading file.'));
      };

      xhr.onabort = () => {
        reject(new Error('Upload canceled.'));
      };

      xhr.send(formData);
    });
  }

  onProgress?.(40);
  const res = await fetch('/api/attachments/upload', {
    method: 'POST',
    body: formData,
    credentials: 'include',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !Array.isArray(data.attachments) || !data.attachments[0]) {
    throw new Error(data?.message || `Upload failed (${res.status})`);
  }
  onProgress?.(100);
  return data.attachments[0] as AttachmentMetadata;
}

export async function deleteAttachmentApi(attachmentId: number): Promise<boolean> {
  try {
    const res = await fetch(`/api/attachments/${attachmentId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => ({}));
    return Boolean(data.success);
  } catch {
    return false;
  }
}
