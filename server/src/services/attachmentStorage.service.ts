/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import { eq, and, isNull, lt } from 'drizzle-orm';
import { db } from '../db/index.js';
import { attachments } from '../db/schema.js';
import { config } from '../config/env.js';
import {
  ensureStorageDirectory,
  generateSafeStorageKey,
  resolveSafeStoragePath,
} from './attachmentSecurity.service.js';

export function writeAttachmentFile(extension: string, buffer: Buffer): string {
  ensureStorageDirectory();
  const storageKey = generateSafeStorageKey(extension);
  const fullPath = resolveSafeStoragePath(storageKey);
  fs.writeFileSync(fullPath, buffer, { mode: 0o600 });
  return storageKey;
}

export function readAttachmentBuffer(storageKey: string): Buffer | null {
  try {
    const fullPath = resolveSafeStoragePath(storageKey);
    if (!fs.existsSync(fullPath)) return null;
    return fs.readFileSync(fullPath);
  } catch {
    return null;
  }
}

export function deletePhysicalAttachment(storageKey: string): void {
  try {
    const fullPath = resolveSafeStoragePath(storageKey);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch (err) {
    console.warn('Warning: failed to remove attachment file from disk:', err);
  }
}

export function deleteConversationAttachmentFiles(conversationId: number): void {
  const rows = db
    .select({ id: attachments.id, storageKey: attachments.storageKey })
    .from(attachments)
    .where(eq(attachments.conversationId, conversationId))
    .all();

  for (const row of rows) {
    deletePhysicalAttachment(row.storageKey);
  }
}

export function deleteAttachmentRecordAndFile(attachmentId: number, userId: number): boolean {
  const row = db
    .select()
    .from(attachments)
    .where(and(eq(attachments.id, attachmentId), eq(attachments.userId, userId)))
    .get();

  if (!row) return false;
  deletePhysicalAttachment(row.storageKey);
  db.delete(attachments).where(eq(attachments.id, attachmentId)).run();
  return true;
}

export function cleanupAbandonedAttachments(retentionHours = config.attachmentRetentionHours): number {
  const cutoffIso = new Date(Date.now() - retentionHours * 60 * 60 * 1000).toISOString().replace('T', ' ').slice(0, 19);
  const stale = db
    .select()
    .from(attachments)
    .where(and(isNull(attachments.messageId), lt(attachments.createdAt, cutoffIso)))
    .all();

  let cleaned = 0;
  for (const row of stale) {
    deletePhysicalAttachment(row.storageKey);
    db.delete(attachments).where(eq(attachments.id, row.id)).run();
    cleaned++;
  }
  return cleaned;
}

export function sanitizeAttachmentForClient(row: typeof attachments.$inferSelect) {
  return {
    id: row.id,
    conversationId: row.conversationId,
    messageId: row.messageId,
    originalFilename: row.originalFilename,
    mimeType: row.mimeType,
    fileExtension: row.fileExtension,
    fileSize: row.fileSize,
    processingStatus: row.processingStatus,
    extractionError: row.extractionError || null,
    hasExtractedText: Boolean(row.extractedText),
    kind: row.mimeType.startsWith('image/') ? ('image' as const) : ('document' as const),
    createdAt: row.createdAt,
  };
}
