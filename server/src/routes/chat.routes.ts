/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import {
  getConversations,
  createConversation,
  getMessages,
  sendMessage,
  stopGeneration,
} from '../controllers/chat.controller.js';
import { authenticateSession } from '../middleware/auth.middleware.js';
import { rateLimitChat } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.get('/', authenticateSession, getConversations);
router.post('/', authenticateSession, createConversation);
router.get('/conversations/:conversationId/messages', authenticateSession, getMessages);
router.post('/send', authenticateSession, rateLimitChat, sendMessage);
router.post('/stop', authenticateSession, stopGeneration);

export default router;
