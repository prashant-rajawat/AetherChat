/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response, CookieOptions } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { db } from '../db/index.js';
import { users, sessions } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { registerSchema, loginSchema } from '../validators/auth.validator.js';
import { hashToken, AuthRequest } from '../middleware/auth.middleware.js';

function getSessionCookieOptions(req: Request, withMaxAge = true): CookieOptions {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';

  const opts: CookieOptions & { partitioned?: boolean } = {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/',
  };

  if (isHttps) {
    opts.partitioned = true;
  }

  if (withMaxAge) {
    opts.maxAge = 7 * 24 * 60 * 60 * 1000;
  }

  return opts;
}

export async function signup(req: Request, res: Response): Promise<void> {
  try {
    const validation = registerSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ success: false, errors: validation.error.format() });
      return;
    }

    const { name, email, password } = validation.data;
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = db.select().from(users).where(eq(users.email, normalizedEmail)).get();
    if (existingUser) {
      res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const insertResult = db.insert(users).values({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'user',
    }).run();

    const userId = Number(insertResult.lastInsertRowid);

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    db.insert(sessions).values({
      userId,
      tokenHash,
      expiresAt,
    }).run();

    res.cookie('token', rawToken, getSessionCookieOptions(req, true));

    res.status(201).json({
      success: true,
      message: 'Signup successful!',
      user: {
        id: userId,
        name: name.trim(),
        email: normalizedEmail,
        role: 'user',
      },
    });
  } catch (error: any) {
    console.error('Signup error:', error?.message || error);
    res.status(500).json({ success: false, message: 'Internal server error during signup' });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const validation = loginSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ success: false, errors: validation.error.format() });
      return;
    }

    const { email, password } = validation.data;
    const normalizedEmail = email.toLowerCase().trim();

    const user = db.select().from(users).where(eq(users.email, normalizedEmail)).get();
    if (!user) {
      res.status(401).json({ success: false, message: 'Invalid email or password.' });
      return;
    }

    if (user.status === 'suspended') {
      res.status(403).json({ success: false, message: 'This account has been suspended. Contact an administrator.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ success: false, message: 'Invalid email or password.' });
      return;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    db.insert(sessions).values({
      userId: user.id,
      tokenHash,
      expiresAt,
    }).run();

    res.cookie('token', rawToken, getSessionCookieOptions(req, true));

    res.status(200).json({
      success: true,
      message: 'Login successful! Welcome back.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error?.message || error);
    res.status(500).json({ success: false, message: 'Internal server error during login' });
  }
}

export async function logout(req: AuthRequest, res: Response): Promise<void> {
  try {
    const token = req.cookies?.token || req.headers.authorization?.split(' ')[1];
    if (token) {
      const tokenHash = hashToken(token);
      db.delete(sessions).where(eq(sessions.tokenHash, tokenHash)).run();
    }

    res.clearCookie('token', getSessionCookieOptions(req, false));
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (error: any) {
    console.error('Logout error:', error?.message || error);
    res.status(500).json({ success: false, message: 'Internal server error during logout' });
  }
}

export async function getMe(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const user = db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
    }).from(users).where(eq(users.id, req.user.id)).get();

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    res.status(200).json({ success: true, user });
  } catch (error: any) {
    console.error('GetMe error:', error?.message || error);
    res.status(500).json({ success: false, message: 'Internal server error fetching profile' });
  }
}
