/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { authenticateSession } from '../middleware/auth.middleware.js';
import { rateLimitAttachments } from '../middleware/rateLimit.middleware.js';
import { config } from '../config/env.js';
import {
  uploadAttachments,
  getAttachmentContent,
  deleteAttachment,
} from '../controllers/attachment.controller.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.maxAttachmentSizeBytes,
    files: config.maxAttachmentsPerMessage,
  },
});

const router = Router();

router.post(
  '/upload',
  authenticateSession,
  rateLimitAttachments,
  (req: Request, res: Response, next: NextFunction) => {
    upload.array('files', config.maxAttachmentsPerMessage)(req, res, (err: any) => {
      if (!err) {
        return next();
      }
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          const maxMb = Math.round(config.maxAttachmentSizeBytes / (1024 * 1024));
          res.status(400).json({ success: false, message: `File exceeds the ${maxMb} MB size limit.` });
          return;
        }
        if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
          res.status(400).json({
            success: false,
            message: `You can upload up to ${config.maxAttachmentsPerMessage} files per message.`,
          });
          return;
        }
      }
      res.status(400).json({ success: false, message: err?.message || 'Invalid file upload request.' });
    });
  },
  uploadAttachments
);

router.get('/:id/content', authenticateSession, getAttachmentContent);
router.delete('/:id', authenticateSession, deleteAttachment);

export default router;
