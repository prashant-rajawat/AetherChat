/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Response } from 'express';
import { authenticateSession, AuthRequest } from '../middleware/auth.middleware.js';
import { db } from '../db/index.js';
import { users, userPreferences } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import bcrypt from 'bcryptjs';

const router = Router();

// Get profile & preferences
router.get('/profile', authenticateSession, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const user = db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
    }).from(users).where(eq(users.id, userId)).get();

    let prefs = db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).get();
    if (!prefs) {
      db.insert(userPreferences).values({ userId }).run();
      prefs = db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).get();
    }

    res.status(200).json({ success: true, user, preferences: prefs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching profile' });
  }
});

const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).optional(),
});

router.put('/profile', authenticateSession, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const validation = updateProfileSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ success: false, errors: validation.error.format() });
      return;
    }

    const { name, currentPassword, newPassword } = validation.data;
    const user = db.select().from(users).where(eq(users.id, userId)).get();
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    if (newPassword) {
      if (!currentPassword) {
        res.status(400).json({ success: false, message: 'Current password is required to set a new password' });
        return;
      }
      const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isMatch) {
        res.status(401).json({ success: false, message: 'Incorrect current password' });
        return;
      }
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(newPassword, salt);
      db.update(users).set({ passwordHash, updatedAt: new Date().toISOString() }).where(eq(users.id, userId)).run();
    }

    if (name) {
      db.update(users).set({ name: name.trim(), updatedAt: new Date().toISOString() }).where(eq(users.id, userId)).run();
    }

    const updatedUser = db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
    }).from(users).where(eq(users.id, userId)).get();

    res.status(200).json({ success: true, message: 'Profile updated successfully', user: updatedUser });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error updating profile' });
  }
});

const updatePrefsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  chatbotName: z.string().max(50).optional(),
  defaultProvider: z.string().optional(),
  defaultModel: z.string().optional(),
  systemInstructions: z.string().max(2000).optional().nullable(),
});

router.put('/preferences', authenticateSession, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const validation = updatePrefsSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ success: false, errors: validation.error.format() });
      return;
    }

    const updates = validation.data;
    let prefs = db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).get();

    if (!prefs) {
      db.insert(userPreferences).values({ userId, ...updates }).run();
    } else {
      db.update(userPreferences)
        .set({ ...updates, updatedAt: new Date().toISOString() })
        .where(eq(userPreferences.userId, userId))
        .run();
    }

    const updatedPrefs = db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).get();
    res.status(200).json({ success: true, message: 'Preferences updated successfully', preferences: updatedPrefs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error updating preferences' });
  }
});

export default router;
