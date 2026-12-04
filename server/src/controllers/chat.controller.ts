/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { db } from '../db/index.js';
import { conversations, messages, feedback } from '../db/schema.js';
import { eq, desc, asc, like, or } from 'drizzle-orm';
import { sendMessageSchema } from '../validators/chat.validator.js';
import { generateMultiProviderStream } from '../services/ai/aiProvider.manager.js';
import {
  verifyConversationOwnership,
  getConversationMessagesForContext,
  saveMessage,
  createNewConversation,
} from '../services/chat.service.js';
import { getProviderConfigStatus } from '../services/ai/modelAvailability.service.js';

// Map to track ongoing generation controllers for cancellation
const activeAbortControllers = new Map<string, AbortController>();

export async function getConversations(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const searchQuery = (req.query.search as string) || '';
    const sortBy = (req.query.sort as string) || 'updated'; // newest, oldest, updated

    let query = db.select().from(conversations).where(eq(conversations.userId, userId));
    const allConvs = query.all();

    let filtered = allConvs.filter((c) => {
      if (!searchQuery) return true;
      return c.title.toLowerCase().includes(searchQuery.toLowerCase());
    });

    if (sortBy === 'newest') {
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === 'oldest') {
      filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else {
      filtered.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    }

    res.status(200).json({ success: true, conversations: filtered });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching conversations' });
  }
}

export async function createConversation(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { title, aiModel, systemPrompt } = req.body;
    const status = getProviderConfigStatus();
    const cleanTitle = typeof title === 'string' && title.trim() ? title.trim() : 'New Conversation';
    const cleanModel = typeof aiModel === 'string' && aiModel.trim() ? aiModel.trim() : status.geminiModel;

    const convId = createNewConversation(userId, cleanTitle, cleanModel);
    if (systemPrompt && typeof systemPrompt === 'string') {
      db.update(conversations).set({ systemPrompt: systemPrompt.trim() }).where(eq(conversations.id, convId)).run();
    }

    const newConversation = db.select().from(conversations).where(eq(conversations.id, convId)).get();
    res.status(201).json({ success: true, conversation: newConversation });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error creating conversation' });
  }
}

export async function updateConversation(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const conversationId = Number(req.params.id);
    const { title, isPinned, isArchived, systemPrompt, aiModel } = req.body;

    if (!userId || !verifyConversationOwnership(conversationId, userId)) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    const updates: any = { updatedAt: new Date().toISOString() };
    if (title !== undefined) updates.title = title.trim();
    if (isPinned !== undefined) updates.isPinned = Boolean(isPinned);
    if (isArchived !== undefined) updates.isArchived = Boolean(isArchived);
    if (systemPrompt !== undefined) updates.systemPrompt = systemPrompt;
    if (aiModel !== undefined) updates.aiModel = aiModel;

    db.update(conversations).set(updates).where(eq(conversations.id, conversationId)).run();
    const updated = db.select().from(conversations).where(eq(conversations.id, conversationId)).get();

    res.status(200).json({ success: true, conversation: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error updating conversation' });
  }
}

export async function deleteConversation(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const conversationId = Number(req.params.id);

    if (!userId || !verifyConversationOwnership(conversationId, userId)) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    db.delete(conversations).where(eq(conversations.id, conversationId)).run();
    res.status(200).json({ success: true, message: 'Conversation deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error deleting conversation' });
  }
}

export async function clearMessages(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const conversationId = Number(req.params.id);

    if (!userId || !verifyConversationOwnership(conversationId, userId)) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    db.delete(messages).where(eq(messages.conversationId, conversationId)).run();
    res.status(200).json({ success: true, message: 'Conversation history cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error clearing conversation history' });
  }
}

export async function getMessages(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const conversationId = Number(req.params.conversationId);

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    if (!verifyConversationOwnership(conversationId, userId)) {
      res.status(403).json({ success: false, message: 'Forbidden: Access denied to conversation' });
      return;
    }

    const chatMessages = db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(asc(messages.createdAt))
      .all();

    res.status(200).json({ success: true, messages: chatMessages });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching messages' });
  }
}

export async function sendMessage(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const validation = sendMessageSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ success: false, errors: validation.error.format() });
      return;
    }

    const { conversationId, content, aiModel } = validation.data;
    const status = getProviderConfigStatus();
    const defaultModel = aiModel || status.geminiModel;

    let convId = conversationId;
    if (!convId) {
      convId = createNewConversation(userId, content.slice(0, 30) + '...', defaultModel);
    } else {
      if (!verifyConversationOwnership(convId, userId)) {
        res.status(403).json({ success: false, message: 'Forbidden: Access denied' });
        return;
      }
    }

    // Save user message
    const userMsgId = saveMessage(convId, 'user', content);

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const sendSseEvent = (event: string, data: any) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    sendSseEvent('start', { conversationId: convId, messageId: userMsgId });

    // Load context history
    const history = getConversationMessagesForContext(convId, 20);

    const abortController = new AbortController();
    const abortKey = `${userId}-${convId}`;
    activeAbortControllers.set(abortKey, abortController);

    let fullAssistantResponse = '';
    let usedProvider = 'Gemini';
    let usedModel = defaultModel;

    try {
      const execResult = await generateMultiProviderStream({
        model: defaultModel,
        messages: history,
        signal: abortController.signal,
      });

      usedProvider = execResult.providerName;
      usedModel = execResult.modelUsed;

      for await (const chunk of execResult.stream) {
        fullAssistantResponse += chunk;
        sendSseEvent('chunk', { text: chunk, provider: usedProvider, model: usedModel });
      }

      // Save assistant message upon successful completion
      const assistantMsgId = saveMessage(convId, 'model', fullAssistantResponse);
      sendSseEvent('complete', {
        conversationId: convId,
        messageId: assistantMsgId,
        content: fullAssistantResponse,
        provider: usedProvider,
        model: usedModel,
      });
    } catch (error: any) {
      if (abortController.signal.aborted) {
        if (fullAssistantResponse) {
          saveMessage(convId, 'model', fullAssistantResponse + ' [Stopped]');
        }
        sendSseEvent('complete', { conversationId: convId, content: fullAssistantResponse, stopped: true });
      } else {
        console.error('Multi-provider streaming error:', error);
        let userFriendlyMsg = error.message || 'AI services are temporarily busy. Please try again.';
        if (/503|unavailable|busy/i.test(userFriendlyMsg)) {
          userFriendlyMsg = 'AI service is temporarily busy. Trying another available provider.';
        } else if (/429|rate limit/i.test(userFriendlyMsg)) {
          userFriendlyMsg = 'AI provider rate limit reached. Trying alternate provider if configured.';
        }
        sendSseEvent('error', { message: userFriendlyMsg });
      }
    } finally {
      activeAbortControllers.delete(abortKey);
      res.end();
    }
  } catch (error: any) {
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: error.message || 'Server error during chat send' });
    }
  }
}

export async function stopGeneration(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const { conversationId } = req.body;

    if (!userId || !conversationId) {
      res.status(400).json({ success: false, message: 'Invalid request' });
      return;
    }

    if (!verifyConversationOwnership(Number(conversationId), userId)) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    const abortKey = `${userId}-${conversationId}`;
    const controller = activeAbortControllers.get(abortKey);
    if (controller) {
      controller.abort();
      activeAbortControllers.delete(abortKey);
    }

    res.status(200).json({ success: true, message: 'Generation stopped' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error stopping generation' });
  }
}

export async function submitFeedback(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const messageId = Number(req.params.messageId);
    const { rating, comment } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    db.insert(feedback).values({
      userId,
      messageId,
      rating: Number(rating),
      comment,
    }).run();

    res.status(201).json({ success: true, message: 'Feedback submitted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error submitting feedback' });
  }
}
