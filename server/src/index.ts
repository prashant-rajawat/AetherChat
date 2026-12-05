/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response, NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import healthRouter from './routes/health.routes.js';
import authRouter from './routes/auth.routes.js';
import chatRouter from './routes/chat.routes.js';
import userRouter from './routes/user.routes.js';
import adminRouter from './routes/admin.routes.js';
import providerRouter from './routes/provider.routes.js';
import attachmentRouter from './routes/attachment.routes.js';
import { errorHandler } from './middleware/errorHandler.middleware.js';
import { initializeDatabase } from './db/index.js';
import { cleanupAbandonedAttachments } from './services/attachmentStorage.service.js';
import { config } from './config/env.js';

// Initialize SQLite database tables on boot
initializeDatabase();
try {
  cleanupAbandonedAttachments();
} catch (cleanupErr) {
  console.warn('Initial attachment cleanup skipped:', cleanupErr);
}

const cleanupInterval = setInterval(() => {
  try {
    cleanupAbandonedAttachments();
  } catch (cleanupErr) {
    console.warn('Scheduled attachment cleanup error:', cleanupErr);
  }
}, 60 * 60 * 1000);
cleanupInterval.unref?.();

const router = Router();

function isOriginAllowedForRequest(origin: string, req: Request): boolean {
  try {
    const parsedOrigin = new URL(origin);
    const forwardedHost = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim();
    const requestHost = forwardedHost || req.headers.host;

    if (requestHost && parsedOrigin.host === requestHost) {
      return true;
    }

    if (config.appUrl) {
      try {
        if (parsedOrigin.origin === new URL(config.appUrl).origin) {
          return true;
        }
      } catch {
        // Ignore invalid APP_URL placeholder
      }
    }

    if (config.allowedOrigins.includes(parsedOrigin.origin)) {
      return true;
    }

    if (
      config.nodeEnv !== 'production' &&
      (parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1')
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

router.use(cookieParser());

// Enforce origin allowlist: reject cross-origin mutating requests cleanly with 403 and avoid 500 CORS throws
router.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  if (!origin) {
    return next();
  }

  const allowed = isOriginAllowedForRequest(origin, req);
  const mutatingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
  if (!allowed && mutatingMethods.includes(req.method)) {
    res.status(403).json({ success: false, message: 'Cross-origin mutation rejected' });
    return;
  }

  return cors({
    origin: allowed,
    credentials: true,
  })(req, res, next);
});

router.use('/health', healthRouter);
router.use('/auth', authRouter);
router.use('/chat', chatRouter);
router.use('/users', userRouter);
router.use('/admin', adminRouter);
router.use('/providers', providerRouter);
router.use('/attachments', attachmentRouter);

router.use(errorHandler);

export default router;

