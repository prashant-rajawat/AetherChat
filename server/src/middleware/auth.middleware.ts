/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response, NextFunction } from 'express';
import { db } from '../db/index.js';
import { sessions, users } from '../db/schema.js';
import { eq, and, gt } from 'drizzle-orm';
import crypto from 'crypto';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
    status: string;
  };
  sessionId?: number;
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function authenticateSession(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = req.cookies?.token || req.headers.authorization?.split(' ')[1];

    if (!token) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const tokenHash = hashToken(token);
    const nowIso = new Date().toISOString();

    const result = db
      .select({
        sessionId: sessions.id,
        userId: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        status: users.status,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, nowIso)))
      .get();

    if (!result) {
      res.status(401).json({ success: false, message: 'Invalid or expired session' });
      return;
    }

    if (result.status === 'suspended') {
      res.status(403).json({ success: false, message: 'Account suspended. Contact an administrator.' });
      return;
    }

    req.user = {
      id: result.userId,
      name: result.name,
      email: result.email,
      role: result.role,
      status: result.status,
    };
    req.sessionId = result.sessionId;

    next();
  } catch (error: any) {
    console.error('Authentication middleware error:', error?.message || error);
    res.status(500).json({ success: false, message: 'Internal authentication error' });
  }
}
