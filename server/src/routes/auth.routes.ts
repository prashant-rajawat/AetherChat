/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { signup, login, logout, getMe } from '../controllers/auth.controller.js';
import { authenticateSession } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/signup', signup);
router.post('/login', login);
router.post('/logout', authenticateSession, logout);
router.get('/me', authenticateSession, getMe);

export default router;
