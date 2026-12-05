/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Response, NextFunction } from 'express';
import { authenticateSession, AuthRequest } from '../middleware/auth.middleware.js';
import { db } from '../db/index.js';
import { users, sessions, conversations, messages, usageLogs } from '../db/schema.js';
import { eq, count, desc } from 'drizzle-orm';

const router = Router();

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ success: false, message: 'Forbidden: Admin access required' });
    return;
  }
  next();
}

router.get('/stats', authenticateSession, requireAdmin, async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userCount = db.select({ count: count() }).from(users).get()?.count || 0;
    const conversationCount = db.select({ count: count() }).from(conversations).get()?.count || 0;
    const messageCount = db.select({ count: count() }).from(messages).get()?.count || 0;

    const recentLogs = db.select().from(usageLogs).orderBy(desc(usageLogs.createdAt)).limit(50).all();

    res.status(200).json({
      success: true,
      stats: {
        users: userCount,
        conversations: conversationCount,
        messages: messageCount,
        recentLogs,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching admin stats' });
  }
});

router.get('/users', authenticateSession, requireAdmin, async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const allUsers = db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      status: users.status,
      createdAt: users.createdAt,
    }).from(users).all();

    res.status(200).json({ success: true, users: allUsers });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching users' });
  }
});

router.patch('/users/:id/status', authenticateSession, requireAdmin, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const targetUserId = Number(req.params.id);
    if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid user ID' });
      return;
    }

    if (targetUserId === req.user?.id) {
      res.status(400).json({ success: false, message: 'Administrators cannot suspend their own account.' });
      return;
    }

    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      res.status(400).json({ success: false, message: 'Invalid status' });
      return;
    }

    const existing = db.select({ id: users.id }).from(users).where(eq(users.id, targetUserId)).get();
    if (!existing) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    db.update(users).set({ status, updatedAt: new Date().toISOString() }).where(eq(users.id, targetUserId)).run();

    // Immediately revoke active sessions when suspending a user
    if (status === 'suspended') {
      db.delete(sessions).where(eq(sessions.userId, targetUserId)).run();
    }

    db.insert(usageLogs).values({
      userId: req.user?.id,
      eventType: 'ADMIN_UPDATE_USER_STATUS',
      metadata: JSON.stringify({ targetUserId, status }),
    }).run();

    res.status(200).json({ success: true, message: `User status updated to ${status}` });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error updating user status' });
  }
});

export default router;
