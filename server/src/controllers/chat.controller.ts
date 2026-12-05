/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { db } from '../db/index.js';
import { conversations, messages, feedback, userPreferences } from '../db/schema.js';
import { eq, and, asc } from 'drizzle-orm';
import { sendMessageSchema, regenerateMessageSchema } from '../validators/chat.validator.js';
import { generateMultiProviderStream } from '../services/ai/aiProvider.manager.js';
import {
  verifyConversationOwnership,
  verifyAndLoadOwnedAttachments,
  linkAttachmentsToMessage,
  getConversationAttachmentsMap,
  getConversationMessagesForContext,
  saveMessage,
  createNewConversation,
  deleteTrailingModelMessages,
  getConversationFeedbackMap,
} from '../services/chat.service.js';
import { deleteConversationAttachmentFiles } from '../services/attachmentStorage.service.js';
import { getProviderConfigStatus } from '../services/ai/modelAvailability.service.js';

// Map to track ongoing generation controllers for cancellation
const activeAbortControllers = new Map<string, AbortController>();

function buildSystemPrefix(userId: number, convSystemPrompt?: string | null, mode?: 'search' | 'research') {
  const prefs = db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).get();
  const parts: string[] = [];
  if (prefs?.systemInstructions?.trim()) {
    parts.push(prefs.systemInstructions.trim());
  }
  if (convSystemPrompt?.trim()) {
    parts.push(convSystemPrompt.trim());
  }
  if (mode === 'research') {
    parts.push('Provide a thorough, well-structured, analytical response with clear headings and concise citations/reasoning.');
  }
  return parts.length > 0 ? parts.join('\n\n') : null;
}

async function streamAssistantResponse(
  res: Response,
  userId: number,
  convId: number,
  userMsgId: number | null,
  defaultModel: string,
  mode?: 'search' | 'research',
  updatedTitle?: string
) {
  // Set up SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const sendSseEvent = (event: string, data: any) => {
    if (!res.writableEnded) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    }
  };

  sendSseEvent('start', {
    conversationId: convId,
    messageId: userMsgId,
    selectedModel: defaultModel,
    ...(updatedTitle ? { title: updatedTitle } : {}),
  });

  const conv = db.select().from(conversations).where(eq(conversations.id, convId)).get();
  const systemText = buildSystemPrefix(userId, conv?.systemPrompt, mode);
  const rawHistory = getConversationMessagesForContext(convId, 20);
  const history = systemText
    ? [{ role: 'system' as const, content: systemText }, ...rawHistory]
    : rawHistory;

  const abortController = new AbortController();
  const abortKey = `${userId}-${convId}`;
  activeAbortControllers.set(abortKey, abortController);

  let streamFinished = false;
  res.on('close', () => {
    if (!streamFinished && !abortController.signal.aborted) {
      abortController.abort();
    }
  });

  let fullAssistantResponse = '';
  let usedProvider = '';
  let usedModel = defaultModel;
  let usedIsFallback = false;

  // Keep SSE connection alive across reverse proxies during primary timeout + failover
  const keepaliveTimer = setInterval(() => {
    if (!streamFinished && !res.writableEnded && !abortController.signal.aborted) {
      res.write(': keepalive\n\n');
    }
  }, 3000);

  try {
    const execResult = await generateMultiProviderStream({
      model: defaultModel,
      messages: history,
      signal: abortController.signal,
      userId,
      onStatus: (statusEvent) => {
        if (!streamFinished && !abortController.signal.aborted) {
          sendSseEvent('status', statusEvent);
        }
      },
    });

    clearInterval(keepaliveTimer);

    usedProvider = execResult.providerName;
    usedModel = execResult.modelUsed;
    usedIsFallback = Boolean(execResult.isFallback);

    sendSseEvent('status', {
      state: usedIsFallback ? 'fallback' : 'generating',
      provider: usedProvider,
      model: usedModel,
      requestedModel: execResult.requestedModel || defaultModel,
      isFallback: usedIsFallback,
    });

    for await (const chunk of execResult.stream) {
      if (abortController.signal.aborted) break;
      fullAssistantResponse += chunk;
      sendSseEvent('chunk', {
        text: chunk,
        provider: usedProvider,
        model: usedModel,
        requestedModel: execResult.requestedModel || defaultModel,
        isFallback: usedIsFallback,
      });
    }

    if (abortController.signal.aborted) {
      let savedMsgId: number | undefined;
      if (fullAssistantResponse.trim()) {
        savedMsgId = saveMessage(convId, 'model', fullAssistantResponse, usedProvider, usedModel);
      }
      sendSseEvent('complete', {
        conversationId: convId,
        messageId: savedMsgId,
        content: fullAssistantResponse,
        provider: usedProvider,
        model: usedModel,
        requestedModel: defaultModel,
        isFallback: usedIsFallback,
        stopped: true,
      });
    } else if (!fullAssistantResponse.trim()) {
      throw new Error(`Provider ${usedProvider} (${usedModel}) completed without generating any text.`);
    } else {
      const assistantMsgId = saveMessage(convId, 'model', fullAssistantResponse, usedProvider, usedModel);
      console.log(`✅ Stream completed (${usedProvider} / ${usedModel}), ${fullAssistantResponse.length} chars saved as msg #${assistantMsgId}`);
      sendSseEvent('complete', {
        conversationId: convId,
        messageId: assistantMsgId,
        content: fullAssistantResponse,
        provider: usedProvider,
        model: usedModel,
        requestedModel: defaultModel,
        isFallback: usedIsFallback,
        ...(updatedTitle ? { title: updatedTitle } : {}),
      });
    }
  } catch (error: any) {
    clearInterval(keepaliveTimer);
    if (abortController.signal.aborted || /generation aborted/i.test(error?.message || '')) {
      let savedMsgId: number | undefined;
      if (fullAssistantResponse.trim()) {
        savedMsgId = saveMessage(convId, 'model', fullAssistantResponse, usedProvider, usedModel);
      }
      sendSseEvent('complete', {
        conversationId: convId,
        messageId: savedMsgId,
        content: fullAssistantResponse,
        provider: usedProvider || undefined,
        model: usedProvider ? usedModel : undefined,
        requestedModel: defaultModel,
        isFallback: usedIsFallback,
        stopped: true,
      });
    } else {
      console.error('Multi-provider streaming error:', error?.message || error);
      // Preserve partial output if stream broke mid-way
      if (fullAssistantResponse.trim()) {
        saveMessage(convId, 'model', fullAssistantResponse, usedProvider, usedModel);
      }
      let userFriendlyMsg = error?.message || 'AI services are temporarily busy. Please try again.';
      if (/503|unavailable|busy/i.test(userFriendlyMsg) && !/Details:/i.test(userFriendlyMsg)) {
        userFriendlyMsg = 'AI service is temporarily busy. Please try again or switch model.';
      }
      sendSseEvent('error', {
        message: userFriendlyMsg,
        partialContent: fullAssistantResponse || undefined,
        provider: fullAssistantResponse ? usedProvider : undefined,
        model: fullAssistantResponse ? usedModel : undefined,
        requestedModel: defaultModel,
      });
    }
  } finally {
    clearInterval(keepaliveTimer);
    streamFinished = true;
    activeAbortControllers.delete(abortKey);
    if (!res.writableEnded) {
      res.end();
    }
  }
}

export async function getConversations(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const searchQuery = (req.query.search as string) || '';
    const sortBy = (req.query.sort as string) || 'updated';

    const allConvs = db.select().from(conversations).where(eq(conversations.userId, userId)).all();

    const filtered = allConvs.filter((c) => {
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

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid conversation ID' });
      return;
    }

    if (!verifyConversationOwnership(conversationId, userId)) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    const updates: any = { updatedAt: new Date().toISOString() };
    if (typeof title === 'string' && title.trim()) updates.title = title.trim();
    if (isPinned !== undefined) updates.isPinned = Boolean(isPinned);
    if (isArchived !== undefined) updates.isArchived = Boolean(isArchived);
    if (systemPrompt !== undefined) updates.systemPrompt = systemPrompt;
    if (typeof aiModel === 'string' && aiModel.trim()) updates.aiModel = aiModel.trim();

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

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid conversation ID' });
      return;
    }

    if (!verifyConversationOwnership(conversationId, userId)) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    deleteConversationAttachmentFiles(conversationId);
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

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid conversation ID' });
      return;
    }

    if (!verifyConversationOwnership(conversationId, userId)) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    deleteConversationAttachmentFiles(conversationId);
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

    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid conversation ID' });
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
      .orderBy(asc(messages.createdAt), asc(messages.id))
      .all();

    const feedbackMap = getConversationFeedbackMap(userId, conversationId);
    const attachmentsMap = getConversationAttachmentsMap(conversationId);
    const enriched = chatMessages.map((m) => ({
      ...m,
      feedbackRating: feedbackMap.get(m.id) ?? null,
      attachments: attachmentsMap.get(m.id) || [],
    }));

    res.status(200).json({ success: true, messages: enriched });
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

    const { conversationId, content, aiModel, mode, attachmentIds = [] } = validation.data;
    const status = getProviderConfigStatus();
    const defaultModel = aiModel || status.geminiModel;

    // Validate ownership of any attached files before creating/modifying conversation
    let ownedAttachments: ReturnType<typeof verifyAndLoadOwnedAttachments> = [];
    if (attachmentIds.length > 0) {
      try {
        ownedAttachments = verifyAndLoadOwnedAttachments(userId, attachmentIds, conversationId);
      } catch (attErr: any) {
        const msg = attErr?.message || 'Invalid attachment reference';
        res.status(msg.startsWith('Forbidden') ? 403 : 400).json({ success: false, message: msg });
        return;
      }

      // Prevent sending ONLY unreadable/unsupported files with empty prompt text
      const hasAnyProcessableContent =
        content.trim().length > 0 ||
        ownedAttachments.some((a) => a.mimeType.startsWith('image/') || Boolean(a.extractedText));

      if (!hasAnyProcessableContent) {
        const firstErr =
          ownedAttachments.find((a) => a.extractionError)?.extractionError ||
          'Attached files could not be extracted for AI analysis.';
        res.status(400).json({ success: false, message: firstErr });
        return;
      }
    }

    let convId = conversationId;
    let updatedTitle: string | undefined;
    const cleanContent = content.trim();
    const titleSeed =
      cleanContent ||
      (ownedAttachments[0] ? `File: ${ownedAttachments[0].originalFilename}` : 'New Chat');
    const snippetTitle =
      titleSeed.replace(/\s+/g, ' ').slice(0, 48) + (titleSeed.length > 48 ? '...' : '');

    if (!convId) {
      convId = createNewConversation(userId, snippetTitle, defaultModel);
      updatedTitle = snippetTitle;
    } else {
      if (!verifyConversationOwnership(convId, userId)) {
        res.status(403).json({ success: false, message: 'Forbidden: Access denied' });
        return;
      }
      const existingConv = db.select().from(conversations).where(eq(conversations.id, convId)).get();
      if (existingConv && existingConv.title === 'New Conversation') {
        db.update(conversations)
          .set({ title: snippetTitle, updatedAt: new Date().toISOString() })
          .where(eq(conversations.id, convId))
          .run();
        updatedTitle = snippetTitle;
      }
    }

    const userMsgId = saveMessage(convId, 'user', cleanContent);
    if (attachmentIds.length > 0) {
      linkAttachmentsToMessage(userId, convId, userMsgId, attachmentIds);
    }

    await streamAssistantResponse(res, userId, convId, userMsgId, defaultModel, mode, updatedTitle);
  } catch (error: any) {
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: error.message || 'Server error during chat send' });
    }
  }
}

export async function regenerateMessage(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const validation = regenerateMessageSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ success: false, errors: validation.error.format() });
      return;
    }

    const { conversationId, aiModel, targetMessageId, mode } = validation.data;
    if (!verifyConversationOwnership(conversationId, userId)) {
      res.status(403).json({ success: false, message: 'Forbidden: Access denied' });
      return;
    }

    deleteTrailingModelMessages(conversationId, targetMessageId);

    const status = getProviderConfigStatus();
    const modelToUse = aiModel || status.geminiModel;

    await streamAssistantResponse(res, userId, conversationId, null, modelToUse, mode);
  } catch (error: any) {
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: error.message || 'Server error during regenerate' });
    }
  }
}

export async function stopGeneration(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const convId = Number(req.body?.conversationId);

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    if (!Number.isInteger(convId) || convId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid conversation ID' });
      return;
    }

    if (!verifyConversationOwnership(convId, userId)) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    const abortKey = `${userId}-${convId}`;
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

    if (!Number.isInteger(messageId) || messageId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid message ID' });
      return;
    }

    const numericRating = Number(rating);
    if (numericRating !== 1 && numericRating !== -1) {
      res.status(400).json({ success: false, message: 'Rating must be 1 or -1' });
      return;
    }

    const cleanComment =
      typeof comment === 'string' && comment.trim() ? comment.trim().slice(0, 1000) : null;

    const msg = db.select().from(messages).where(eq(messages.id, messageId)).get();
    if (!msg || !verifyConversationOwnership(msg.conversationId, userId)) {
      res.status(404).json({ success: false, message: 'Message not found' });
      return;
    }

    const existing = db
      .select()
      .from(feedback)
      .where(and(eq(feedback.userId, userId), eq(feedback.messageId, messageId)))
      .get();

    if (existing) {
      db.update(feedback)
        .set({ rating: numericRating, comment: cleanComment })
        .where(eq(feedback.id, existing.id))
        .run();
    } else {
      db.insert(feedback).values({
        userId,
        messageId,
        rating: numericRating,
        comment: cleanComment,
      }).run();
    }

    res.status(201).json({ success: true, message: 'Feedback submitted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error submitting feedback' });
  }
}
