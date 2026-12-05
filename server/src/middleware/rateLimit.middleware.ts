/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware.js';

const requestCounts = new Map<number, { count: number; resetTime: number }>();
const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS = 30; // 30 requests per minute per user

export function rateLimitChat(req: AuthRequest, res: Response, next: NextFunction): void {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ success: false, message: 'Unauthorized' });
    return;
  }

  const now = Date.now();
  const record = requestCounts.get(userId);

  if (!record || now > record.resetTime) {
    requestCounts.set(userId, { count: 1, resetTime: now + WINDOW_MS });
    next();
    return;
  }

  if (record.count >= MAX_REQUESTS) {
    res.status(429).json({
      success: false,
      message: 'Rate limit exceeded. Please wait a moment before sending more messages.',
    });
    return;
  }

  record.count++;
  next();
}

const attachmentRequestCounts = new Map<number, { count: number; resetTime: number }>();
const ATTACHMENT_WINDOW_MS = 60 * 1000;
const ATTACHMENT_MAX_REQUESTS = 20;

export function rateLimitAttachments(req: AuthRequest, res: Response, next: NextFunction): void {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ success: false, message: 'Unauthorized' });
    return;
  }

  const now = Date.now();
  const record = attachmentRequestCounts.get(userId);

  if (!record || now > record.resetTime) {
    attachmentRequestCounts.set(userId, { count: 1, resetTime: now + ATTACHMENT_WINDOW_MS });
    next();
    return;
  }

  if (record.count >= ATTACHMENT_MAX_REQUESTS) {
    res.status(429).json({
      success: false,
      message: 'Attachment upload rate limit exceeded. Please wait a minute before uploading more files.',
    });
    return;
  }

  record.count++;
  next();
}
