/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Response } from 'express';
import { eq } from 'drizzle-orm';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { db } from '../db/index.js';
import { attachments } from '../db/schema.js';
import { verifyConversationOwnership } from '../services/chat.service.js';
import { validateUploadedFile } from '../services/attachmentSecurity.service.js';
import { extractAttachmentContent } from '../services/attachmentExtraction.service.js';
import {
  writeAttachmentFile,
  readAttachmentBuffer,
  deleteAttachmentRecordAndFile,
  sanitizeAttachmentForClient,
} from '../services/attachmentStorage.service.js';

export async function uploadAttachments(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const files = req.files as Express.Multer.File[] | undefined;
    if (!files || files.length === 0) {
      res.status(400).json({ success: false, message: 'No files were uploaded.' });
      return;
    }

    const rawConvId = req.body?.conversationId ? Number(req.body.conversationId) : null;
    let conversationId: number | null = null;
    if (rawConvId !== null) {
      if (!Number.isInteger(rawConvId) || rawConvId <= 0) {
        res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
        return;
      }
      if (!verifyConversationOwnership(rawConvId, userId)) {
        res.status(403).json({ success: false, message: 'Forbidden: Access denied to conversation.' });
        return;
      }
      conversationId = rawConvId;
    }

    const savedAttachments: Array<ReturnType<typeof sanitizeAttachmentForClient>> = [];

    for (const file of files) {
      const validated = await validateUploadedFile({
        originalname: file.originalname,
        mimetype: file.mimetype,
        buffer: file.buffer,
      });

      const extraction = await extractAttachmentContent(
        file.buffer,
        validated.extension,
        validated.canonicalMimeType
      );

      const storageKey = writeAttachmentFile(validated.extension, file.buffer);

      const inserted = db
        .insert(attachments)
        .values({
          userId,
          conversationId,
          messageId: null,
          originalFilename: validated.originalFilename,
          storageKey,
          mimeType: validated.canonicalMimeType,
          fileExtension: validated.extension,
          fileSize: file.buffer.length,
          sha256: validated.sha256,
          processingStatus: extraction.processingStatus,
          extractedText: extraction.extractedText,
          extractionError: extraction.extractionError,
        })
        .run();

      const row = db
        .select()
        .from(attachments)
        .where(eq(attachments.id, Number(inserted.lastInsertRowid)))
        .get();

      if (row) {
        savedAttachments.push(sanitizeAttachmentForClient(row));
      }
    }

    res.status(201).json({
      success: true,
      attachments: savedAttachments,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error?.message || 'Attachment validation or upload failed.',
    });
  }
}

export async function getAttachmentContent(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const attachmentId = Number(req.params.id);
    if (!Number.isInteger(attachmentId) || attachmentId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid attachment ID.' });
      return;
    }

    const row = db.select().from(attachments).where(eq(attachments.id, attachmentId)).get();
    if (!row) {
      res.status(404).json({ success: false, message: 'Attachment not found.' });
      return;
    }

    if (row.userId !== userId) {
      res.status(403).json({ success: false, message: 'Forbidden: Access denied to attachment.' });
      return;
    }

    const buf = readAttachmentBuffer(row.storageKey);
    if (!buf) {
      res.status(404).json({ success: false, message: 'Attachment file is missing from storage.' });
      return;
    }

    const isSafeInlineImage = ['image/png', 'image/jpeg', 'image/webp'].includes(row.mimeType);
    const encodedName = encodeURIComponent(row.originalFilename);

    res.setHeader('Content-Type', row.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader(
      'Content-Disposition',
      `${isSafeInlineImage ? 'inline' : 'attachment'}; filename*=UTF-8''${encodedName}`
    );
    res.status(200).send(buf);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Error retrieving attachment.' });
  }
}

export async function deleteAttachment(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const attachmentId = Number(req.params.id);
    if (!Number.isInteger(attachmentId) || attachmentId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid attachment ID.' });
      return;
    }

    const existing = db.select().from(attachments).where(eq(attachments.id, attachmentId)).get();
    if (!existing) {
      res.status(404).json({ success: false, message: 'Attachment not found.' });
      return;
    }

    if (existing.userId !== userId) {
      res.status(403).json({ success: false, message: 'Forbidden: Access denied to attachment.' });
      return;
    }

    deleteAttachmentRecordAndFile(attachmentId, userId);
    res.status(200).json({ success: true, message: 'Attachment deleted successfully.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Error deleting attachment.' });
  }
}
