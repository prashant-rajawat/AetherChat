/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Conversation, Message } from '../types/index.js';

export async function fetchConversationsApi(search?: string, sort?: string): Promise<Conversation[]> {
  try {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (sort) params.append('sort', sort);
    const res = await fetch(`/api/chat?${params.toString()}`, { credentials: 'include' });
    if (!res.ok) return [];
    const data = await res.json();
    return data.success && Array.isArray(data.conversations) ? data.conversations : [];
  } catch (error) {
    console.error('Error fetching conversations:', error);
    return [];
  }
}

export async function createConversationApi(title?: string, aiModel?: string): Promise<Conversation | null> {
  try {
    const cleanTitle = typeof title === 'string' && title.trim() ? title.trim() : 'New Conversation';
    const cleanAiModel = typeof aiModel === 'string' && aiModel.trim() ? aiModel.trim() : 'gemini-3.8-flash';

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: cleanTitle, aiModel: cleanAiModel }),
      credentials: 'include',
    });
    if (!res.ok) {
      return null;
    }
    const data = await res.json();
    return data.success ? data.conversation : null;
  } catch (error) {
    console.error('Error creating conversation:', error);
    return null;
  }
}

export async function updateConversationApi(
  id: number,
  updates: { title?: string; isPinned?: boolean; isArchived?: boolean; aiModel?: string }
): Promise<Conversation | null> {
  try {
    const safeUpdates: Record<string, unknown> = {};
    if (typeof updates?.title === 'string' && updates.title.trim()) safeUpdates.title = updates.title.trim();
    if (typeof updates?.isPinned === 'boolean') safeUpdates.isPinned = updates.isPinned;
    if (typeof updates?.isArchived === 'boolean') safeUpdates.isArchived = updates.isArchived;
    if (typeof updates?.aiModel === 'string' && updates.aiModel.trim()) safeUpdates.aiModel = updates.aiModel.trim();

    const res = await fetch(`/api/chat/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(safeUpdates),
      credentials: 'include',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.success ? data.conversation : null;
  } catch (error) {
    console.error('Error updating conversation:', error);
    return null;
  }
}

export async function deleteConversationApi(id: number): Promise<boolean> {
  try {
    const res = await fetch(`/api/chat/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export async function clearMessagesApi(id: number): Promise<boolean> {
  try {
    const res = await fetch(`/api/chat/${id}/messages`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export async function fetchMessagesApi(conversationId: number): Promise<Message[]> {
  try {
    const res = await fetch(`/api/chat/conversations/${conversationId}/messages`, { credentials: 'include' });
    if (!res.ok) return [];
    const data = await res.json();
    return data.success && Array.isArray(data.messages) ? data.messages : [];
  } catch (error) {
    console.error('Error fetching messages:', error);
    return [];
  }
}

export async function submitFeedbackApi(messageId: number, rating: number, comment?: string): Promise<boolean> {
  try {
    if (!messageId || messageId <= 0) return false;
    const safeRating = Number(rating) || 0;
    const safeComment = typeof comment === 'string' ? comment.trim() : undefined;
    const res = await fetch(`/api/chat/messages/${messageId}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: safeRating, comment: safeComment }),
      credentials: 'include',
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export async function fetchProviderStatusApi(): Promise<any> {
  try {
    const res = await fetch('/api/chat/providers', { credentials: 'include' });
    if (!res.ok) return null;
    const data = await res.json();
    return data.success ? data.status : null;
  } catch {
    return null;
  }
}

export async function stopGenerationApi(conversationId: number): Promise<void> {
  try {
    const safeId = typeof conversationId === 'number' && Number.isFinite(conversationId) ? conversationId : 0;
    if (!safeId) return;
    await fetch('/api/chat/stop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId: safeId }),
      credentials: 'include',
    });
  } catch (error) {
    console.error('Error stopping generation:', error);
  }
}

export interface StreamStatusPayload {
  state: 'connecting' | 'switching' | 'generating' | 'fallback';
  provider: string;
  model: string;
  requestedModel?: string;
  isFallback?: boolean;
  reason?: string;
}

export interface StreamCallbacks {
  onStart: (convId: number, title?: string) => void;
  onChunk: (text: string, provider?: string, model?: string, isFallback?: boolean) => void;
  onComplete: (
    fullContent: string,
    provider?: string,
    model?: string,
    messageId?: number,
    stopped?: boolean,
    title?: string,
    isFallback?: boolean
  ) => void;
  onError: (errMsg: string, partialContent?: string, provider?: string, model?: string) => void;
  onStatus?: (status: StreamStatusPayload) => void;
}

function executeSseStream(
  endpoint: string,
  payload: Record<string, unknown>,
  initialConvId: number | null,
  callbacks: StreamCallbacks
): () => void {
  const controller = new AbortController();
  let isAborted = false;
  let activeConvId = initialConvId || 0;

  const abort = () => {
    if (isAborted) return;
    isAborted = true;
    controller.abort();
    if (activeConvId) {
      stopGenerationApi(activeConvId);
    }
  };

  (async () => {
    let terminalHandled = false;
    let accumulatedText = '';
    let lastProvider = '';
    let lastModel = '';
    let lastTitle: string | undefined;
    let lastIsFallback = false;

    const processEventBlock = (block: string) => {
      if (!block.trim()) return;
      let eventName = 'message';
      const dataLines: string[] = [];

      for (const rawPart of block.split(/\r?\n/)) {
        if (rawPart.startsWith('event:')) {
          eventName = rawPart.slice(6).trim();
        } else if (rawPart.startsWith('data:')) {
          dataLines.push(rawPart.slice(5).trim());
        }
      }

      const eventData = dataLines.join('\n');
      if (!eventData) return;

      let parsed: any;
      try {
        parsed = JSON.parse(eventData);
      } catch {
        return;
      }

      if (eventName === 'start') {
        if (parsed.conversationId) {
          activeConvId = parsed.conversationId;
        }
        if (parsed.title) {
          lastTitle = parsed.title;
        }
        callbacks.onStart(activeConvId, parsed.title);
      } else if (eventName === 'status') {
        if (parsed.provider) lastProvider = parsed.provider;
        if (parsed.model) lastModel = parsed.model;
        if (typeof parsed.isFallback === 'boolean') lastIsFallback = parsed.isFallback;
        callbacks.onStatus?.({
          state: parsed.state,
          provider: parsed.provider || lastProvider,
          model: parsed.model || lastModel,
          requestedModel: parsed.requestedModel,
          isFallback: Boolean(parsed.isFallback),
          reason: parsed.reason,
        });
      } else if (eventName === 'chunk') {
        const text = typeof parsed.text === 'string' ? parsed.text : '';
        accumulatedText += text;
        if (parsed.provider) lastProvider = parsed.provider;
        if (parsed.model) lastModel = parsed.model;
        if (typeof parsed.isFallback === 'boolean') lastIsFallback = parsed.isFallback;
        if (text) {
          callbacks.onChunk(text, lastProvider, lastModel, lastIsFallback);
        }
      } else if (eventName === 'complete') {
        terminalHandled = true;
        const finalContent = typeof parsed.content === 'string' ? parsed.content : accumulatedText;
        const wasStopped = Boolean(parsed.stopped);
        const finalIsFallback =
          typeof parsed.isFallback === 'boolean' ? parsed.isFallback : lastIsFallback;
        if (!wasStopped && !finalContent.trim()) {
          callbacks.onError(
            'Received an empty response from the AI provider. Please try again.',
            undefined,
            parsed.provider || lastProvider || undefined,
            parsed.model || lastModel || undefined
          );
          return;
        }
        callbacks.onComplete(
          finalContent,
          parsed.provider || lastProvider,
          parsed.model || lastModel,
          parsed.messageId,
          wasStopped,
          parsed.title || lastTitle,
          finalIsFallback
        );
      } else if (eventName === 'error') {
        terminalHandled = true;
        callbacks.onError(
          parsed.message || 'Streaming error',
          parsed.partialContent || accumulatedText || undefined,
          parsed.provider || lastProvider || undefined,
          parsed.model || lastModel || undefined
        );
      }
    };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include',
        signal: controller.signal,
      });

      if (!res.ok) {
        let message = 'Failed to send message';
        try {
          const errData = await res.json();
          message = errData.message || message;
        } catch {
          // ignore parse error
        }
        terminalHandled = true;
        callbacks.onError(message);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        terminalHandled = true;
        callbacks.onError('Response body missing reader');
        return;
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (!isAborted) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop() || '';

        for (const block of blocks) {
          processEventBlock(block);
        }
      }

      // Flush any remaining buffered SSE block after stream finishes
      if (!isAborted && buffer.trim()) {
        processEventBlock(buffer);
        buffer = '';
      }

      if (!terminalHandled) {
        terminalHandled = true;
        if (isAborted) {
          callbacks.onComplete(
            accumulatedText,
            lastProvider,
            lastModel,
            undefined,
            true,
            lastTitle,
            lastIsFallback
          );
        } else if (accumulatedText) {
          callbacks.onComplete(
            accumulatedText,
            lastProvider,
            lastModel,
            undefined,
            false,
            lastTitle,
            lastIsFallback
          );
        } else {
          callbacks.onError('Stream ended unexpectedly without a response.');
        }
      }
    } catch (error: any) {
      if (!terminalHandled) {
        terminalHandled = true;
        if (isAborted || error?.name === 'AbortError') {
          callbacks.onComplete(
            accumulatedText,
            lastProvider,
            lastModel,
            undefined,
            true,
            lastTitle,
            lastIsFallback
          );
        } else {
          callbacks.onError(error?.message || 'Network error during chat', accumulatedText || undefined);
        }
      }
    }
  })();

  return abort;
}

export function sendChatMessageStream(
  conversationId: number | null,
  content: string,
  aiModel: string,
  onStart: (convId: number, title?: string) => void,
  onChunk: (text: string, provider?: string, model?: string, isFallback?: boolean) => void,
  onComplete: (
    fullContent: string,
    provider?: string,
    model?: string,
    messageId?: number,
    stopped?: boolean,
    title?: string,
    isFallback?: boolean
  ) => void,
  onError: (errMsg: string, partialContent?: string, provider?: string, model?: string) => void,
  mode: 'search' | 'research' = 'search',
  onStatus?: (status: StreamStatusPayload) => void,
  attachmentIds?: number[]
): () => void {
  const safeConvId = typeof conversationId === 'number' && Number.isFinite(conversationId) ? conversationId : null;
  const safeContent = typeof content === 'string' ? content : '';
  const safeModel = typeof aiModel === 'string' && aiModel.trim() ? aiModel.trim() : 'gemini-3.8-flash';
  const payload: Record<string, unknown> = {
    conversationId: safeConvId,
    content: safeContent,
    aiModel: safeModel,
    mode,
  };
  if (Array.isArray(attachmentIds) && attachmentIds.length > 0) {
    payload.attachmentIds = attachmentIds;
  }

  return executeSseStream(
    '/api/chat/send',
    payload,
    safeConvId,
    { onStart, onChunk, onComplete, onError, onStatus }
  );
}

export function regenerateChatMessageStream(
  conversationId: number,
  aiModel: string,
  targetMessageId: number | undefined,
  onStart: (convId: number, title?: string) => void,
  onChunk: (text: string, provider?: string, model?: string, isFallback?: boolean) => void,
  onComplete: (
    fullContent: string,
    provider?: string,
    model?: string,
    messageId?: number,
    stopped?: boolean,
    title?: string,
    isFallback?: boolean
  ) => void,
  onError: (errMsg: string, partialContent?: string, provider?: string, model?: string) => void,
  mode: 'search' | 'research' = 'search',
  onStatus?: (status: StreamStatusPayload) => void
): () => void {
  const safeModel = typeof aiModel === 'string' && aiModel.trim() ? aiModel.trim() : 'gemini-3.8-flash';

  return executeSseStream(
    '/api/chat/regenerate',
    { conversationId, aiModel: safeModel, targetMessageId, mode },
    conversationId,
    { onStart, onChunk, onComplete, onError, onStatus }
  );
}
