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
import { getProviderConfigStatus } from '../services/ai/modelAvailability.service.js';

const router = Router();

router.get('/', authenticateSession, getConversations);
router.post('/', authenticateSession, createConversation);
router.get('/providers', authenticateSession, (_req, res) => {
  const status = getProviderConfigStatus();
  res.status(200).json({ success: true, status });
});
router.get('/conversations/:conversationId/messages', authenticateSession, getMessages);
router.post('/send', authenticateSession, rateLimitChat, sendMessage);
router.post('/stop', authenticateSession, stopGeneration);

export default router;
