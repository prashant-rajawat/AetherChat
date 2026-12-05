/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import JSZip from 'jszip';
import { config } from '../config/env.js';

export type SupportedAttachmentKind = 'image' | 'document';

export interface ValidatedAttachmentSpec {
  originalFilename: string;
  extension: string;
  canonicalMimeType: string;
  kind: SupportedAttachmentKind;
  sha256: string;
}

const EXTENSION_SPECS: Record<
  string,
  {
    canonicalMime: string;
    acceptedMimes: string[];
    kind: SupportedAttachmentKind;
    signature: 'pdf' | 'ooxml_docx' | 'ooxml_xlsx' | 'ooxml_pptx' | 'ole2' | 'text' | 'png' | 'jpeg' | 'webp';
  }
> = {
  '.pdf': {
    canonicalMime: 'application/pdf',
    acceptedMimes: ['application/pdf', 'application/x-pdf', 'application/octet-stream'],
    kind: 'document',
    signature: 'pdf',
  },
  '.doc': {
    canonicalMime: 'application/msword',
    acceptedMimes: ['application/msword', 'application/octet-stream'],
    kind: 'document',
    signature: 'ole2',
  },
  '.docx': {
    canonicalMime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    acceptedMimes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/zip',
      'application/octet-stream',
    ],
    kind: 'document',
    signature: 'ooxml_docx',
  },
  '.xls': {
    canonicalMime: 'application/vnd.ms-excel',
    acceptedMimes: ['application/vnd.ms-excel', 'application/octet-stream'],
    kind: 'document',
    signature: 'ole2',
  },
  '.xlsx': {
    canonicalMime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    acceptedMimes: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/zip',
      'application/octet-stream',
    ],
    kind: 'document',
    signature: 'ooxml_xlsx',
  },
  '.csv': {
    canonicalMime: 'text/csv',
    acceptedMimes: ['text/csv', 'application/csv', 'text/plain', 'application/vnd.ms-excel', 'application/octet-stream'],
    kind: 'document',
    signature: 'text',
  },
  '.ppt': {
    canonicalMime: 'application/vnd.ms-powerpoint',
    acceptedMimes: ['application/vnd.ms-powerpoint', 'application/octet-stream'],
    kind: 'document',
    signature: 'ole2',
  },
  '.pptx': {
    canonicalMime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    acceptedMimes: [
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/zip',
      'application/octet-stream',
    ],
    kind: 'document',
    signature: 'ooxml_pptx',
  },
  '.txt': {
    canonicalMime: 'text/plain',
    acceptedMimes: ['text/plain', 'application/octet-stream'],
    kind: 'document',
    signature: 'text',
  },
  '.md': {
    canonicalMime: 'text/markdown',
    acceptedMimes: ['text/markdown', 'text/x-markdown', 'text/plain', 'application/octet-stream'],
    kind: 'document',
    signature: 'text',
  },
  '.png': {
    canonicalMime: 'image/png',
    acceptedMimes: ['image/png'],
    kind: 'image',
    signature: 'png',
  },
  '.jpg': {
    canonicalMime: 'image/jpeg',
    acceptedMimes: ['image/jpeg', 'image/jpg', 'image/pjpeg'],
    kind: 'image',
    signature: 'jpeg',
  },
  '.jpeg': {
    canonicalMime: 'image/jpeg',
    acceptedMimes: ['image/jpeg', 'image/jpg', 'image/pjpeg'],
    kind: 'image',
    signature: 'jpeg',
  },
  '.webp': {
    canonicalMime: 'image/webp',
    acceptedMimes: ['image/webp'],
    kind: 'image',
    signature: 'webp',
  },
};

const DANGEROUS_EXTENSIONS = new Set([
  '.exe', '.dll', '.bat', '.cmd', '.sh', '.bash', '.zsh', '.ps1', '.vbs', '.vbe',
  '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.php', '.py', '.rb', '.pl',
  '.jar', '.war', '.ear', '.apk', '.ipa', '.dmg', '.iso', '.msi', '.msp',
  '.com', '.scr', '.pif', '.elf', '.so', '.dylib', '.bin', '.app',
  '.html', '.htm', '.xhtml', '.svg', '.hta', '.wsf', '.reg',
]);

export function sanitizeOriginalFilename(rawName: string): string {
  const base = path.basename((rawName || 'attachment').replace(/\\/g, '/'));
  const cleaned = base
    .replace(/[\x00-\x1f\x7f]/g, '')
    .replace(/\u202e|\u202d|\u202a|\u202b|\u202c/g, '')
    .trim();
  if (!cleaned) return 'attachment';
  return cleaned.slice(0, 180);
}

function hasExecutableSignature(buf: Buffer): boolean {
  if (buf.length < 2) return false;
  // Windows PE / DOS MZ
  if (buf[0] === 0x4d && buf[1] === 0x5a) return true;
  // Linux ELF
  if (buf.length >= 4 && buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) return true;
  // Mach-O (32/64/universal)
  if (
    buf.length >= 4 &&
    ((buf[0] === 0xfe && buf[1] === 0xed && buf[2] === 0xfa && (buf[3] === 0xce || buf[3] === 0xcf)) ||
      ((buf[0] === 0xce || buf[0] === 0xcf) && buf[1] === 0xfa && buf[2] === 0xed && buf[3] === 0xfe) ||
      (buf[0] === 0xca && buf[1] === 0xfe && buf[2] === 0xba && buf[3] === 0xbe))
  ) {
    return true;
  }
  return false;
}

function isPdfSignature(buf: Buffer): boolean {
  // Allow optional UTF-8 BOM or leading whitespace within first 16 bytes
  const head = buf.subarray(0, 32).toString('latin1');
  return head.includes('%PDF-');
}

function isOle2Signature(buf: Buffer): boolean {
  if (buf.length < 8) return false;
  const sig = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
  return sig.every((b, i) => buf[i] === b);
}

function isZipSignature(buf: Buffer): boolean {
  return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
}

function isPngSignature(buf: Buffer): boolean {
  if (buf.length < 8) return false;
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  return sig.every((b, i) => buf[i] === b);
}

function isJpegSignature(buf: Buffer): boolean {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function isWebpSignature(buf: Buffer): boolean {
  return (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}

function isValidUtf8Text(buf: Buffer): boolean {
  if (buf.includes(0x00)) return false;
  if (hasExecutableSignature(buf)) return false;
  if (isPdfSignature(buf) || isZipSignature(buf) || isOle2Signature(buf) || isPngSignature(buf) || isJpegSignature(buf) || isWebpSignature(buf)) {
    return false;
  }
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    decoder.decode(buf);
    return true;
  } catch {
    return false;
  }
}

export async function validateUploadedFile(params: {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
}): Promise<ValidatedAttachmentSpec> {
  const { originalname, mimetype, buffer } = params;

  if (!buffer || buffer.length === 0) {
    throw new Error(`File "${sanitizeOriginalFilename(originalname)}" is empty.`);
  }

  if (buffer.length > config.maxAttachmentSizeBytes) {
    const maxMb = Math.round(config.maxAttachmentSizeBytes / (1024 * 1024));
    throw new Error(`File "${sanitizeOriginalFilename(originalname)}" exceeds the ${maxMb} MB size limit.`);
  }

  const safeName = sanitizeOriginalFilename(originalname);
  const ext = path.extname(safeName).toLowerCase();

  if (!ext || DANGEROUS_EXTENSIONS.has(ext)) {
    throw new Error(`Unsupported or restricted file type (${ext || 'unknown'}). Executable and script files are not permitted.`);
  }

  // Also inspect double extensions like evil.exe.txt? Wait: .txt check already inspects actual file signature below.
  const spec = EXTENSION_SPECS[ext];
  if (!spec) {
    throw new Error(
      `Unsupported file format "${ext}". Supported formats: PDF, Word (.doc, .docx), Excel (.xls, .xlsx, .csv), PowerPoint (.ppt, .pptx), Text (.txt, .md), and Images (.png, .jpg, .jpeg, .webp).`
    );
  }

  const normalizedMime = (mimetype || 'application/octet-stream').split(';')[0].trim().toLowerCase();
  if (normalizedMime && !spec.acceptedMimes.includes(normalizedMime)) {
    throw new Error(`File "${safeName}" has a mismatched MIME type (${normalizedMime}) for extension ${ext}.`);
  }

  if (hasExecutableSignature(buffer)) {
    throw new Error(`File "${safeName}" contains an executable binary signature and was rejected.`);
  }

  switch (spec.signature) {
    case 'pdf':
      if (!isPdfSignature(buffer)) {
        throw new Error(`File "${safeName}" does not match a valid PDF file signature.`);
      }
      break;
    case 'ole2':
      if (!isOle2Signature(buffer)) {
        throw new Error(`File "${safeName}" does not match a valid Microsoft Office binary signature.`);
      }
      break;
    case 'ooxml_docx':
    case 'ooxml_xlsx':
    case 'ooxml_pptx': {
      if (!isZipSignature(buffer)) {
        throw new Error(`File "${safeName}" does not match a valid Office Open XML container.`);
      }
      let zip: JSZip;
      try {
        zip = await JSZip.loadAsync(buffer);
      } catch {
        throw new Error(`File "${safeName}" is corrupted or not a valid Office Open XML archive.`);
      }
      const entries = Object.keys(zip.files);
      if (spec.signature === 'ooxml_docx' && !entries.some((e) => e === 'word/document.xml' || e.startsWith('word/'))) {
        throw new Error(`File "${safeName}" does not appear to be a valid Word (.docx) document.`);
      }
      if (spec.signature === 'ooxml_xlsx' && !entries.some((e) => e === 'xl/workbook.xml' || e.startsWith('xl/'))) {
        throw new Error(`File "${safeName}" does not appear to be a valid Excel (.xlsx) workbook.`);
      }
      if (spec.signature === 'ooxml_pptx' && !entries.some((e) => e === 'ppt/presentation.xml' || e.startsWith('ppt/'))) {
        throw new Error(`File "${safeName}" does not appear to be a valid PowerPoint (.pptx) presentation.`);
      }
      break;
    }
    case 'png':
      if (!isPngSignature(buffer)) {
        throw new Error(`File "${safeName}" does not match a valid PNG image signature.`);
      }
      break;
    case 'jpeg':
      if (!isJpegSignature(buffer)) {
        throw new Error(`File "${safeName}" does not match a valid JPEG image signature.`);
      }
      break;
    case 'webp':
      if (!isWebpSignature(buffer)) {
        throw new Error(`File "${safeName}" does not match a valid WebP image signature.`);
      }
      break;
    case 'text':
      if (!isValidUtf8Text(buffer)) {
        throw new Error(`File "${safeName}" must be valid UTF-8 plain text without binary or null bytes.`);
      }
      break;
  }

  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  return {
    originalFilename: safeName,
    extension: ext,
    canonicalMimeType: spec.canonicalMime,
    kind: spec.kind,
    sha256,
  };
}

export function generateSafeStorageKey(extension: string): string {
  const safeExt = /^[a-z0-9.]+$/i.test(extension) ? extension.toLowerCase() : '';
  return `${crypto.randomUUID()}${safeExt}`;
}

export function resolveSafeStoragePath(storageKey: string): string {
  if (!storageKey || storageKey.includes('/') || storageKey.includes('\\') || storageKey.includes('..')) {
    throw new Error('Invalid attachment storage key');
  }
  const baseDir = path.resolve(config.uploadStorageDir);
  const resolved = path.resolve(baseDir, storageKey);
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new Error('Path traversal attempt blocked');
  }
  return resolved;
}

export function ensureStorageDirectory(): void {
  const baseDir = path.resolve(config.uploadStorageDir);
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true, mode: 0o700 });
  }
}
