/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import {
  getConversations,
  createConversation,
  updateConversation,
  deleteConversation,
  clearMessages,
  getMessages,
  sendMessage,
  regenerateMessage,
  stopGeneration,
  submitFeedback,
} from '../controllers/chat.controller.js';
import { authenticateSession } from '../middleware/auth.middleware.js';
import { rateLimitChat } from '../middleware/rateLimit.middleware.js';
import { getProviderConfigStatus } from '../services/ai/modelAvailability.service.js';

const router = Router();

router.get('/', authenticateSession, getConversations);
router.post('/', authenticateSession, createConversation);
router.patch('/:id', authenticateSession, updateConversation);
router.delete('/:id', authenticateSession, deleteConversation);
router.delete('/:id/messages', authenticateSession, clearMessages);
router.get('/providers', authenticateSession, (_req, res) => {
  const status = getProviderConfigStatus();
  res.status(200).json({ success: true, status });
});
router.get('/conversations/:conversationId/messages', authenticateSession, getMessages);
router.post('/send', authenticateSession, rateLimitChat, sendMessage);
router.post('/regenerate', authenticateSession, rateLimitChat, regenerateMessage);
router.post('/stop', authenticateSession, stopGeneration);
router.post('/messages/:messageId/feedback', authenticateSession, submitFeedback);

export default router;
