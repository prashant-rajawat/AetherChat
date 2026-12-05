/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import dotenv from 'dotenv';
import crypto from 'crypto';

import path from 'path';

dotenv.config();

const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');
const parsedMaxMb = Number(process.env.MAX_ATTACHMENT_SIZE_MB || '10');
const maxAttachmentSizeMb = Number.isFinite(parsedMaxMb) && parsedMaxMb > 0 ? Math.min(parsedMaxMb, 25) : 10;
const parsedRetentionHours = Number(process.env.ATTACHMENT_RETENTION_HOURS || '24');
const attachmentRetentionHours = Number.isFinite(parsedRetentionHours) && parsedRetentionHours > 0 ? parsedRetentionHours : 24;

export const config = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || runtimeFallbackSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  groqApiKey: process.env.GROQ_API_KEY || '',
  nvidiaApiKey: process.env.NVIDIA_API_KEY || '',
  appUrl: process.env.APP_URL || '',
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  uploadStorageDir: path.resolve(process.env.UPLOAD_STORAGE_DIR || './data/uploads'),
  maxAttachmentSizeBytes: maxAttachmentSizeMb * 1024 * 1024,
  maxAttachmentsPerMessage: 5,
  attachmentRetentionHours,
};
