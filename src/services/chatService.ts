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
    return data.success ? data.conversations : [];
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
    const data = await res.json();
    return data.success ? data.conversation : null;
  } catch (error) {
    console.error('Error creating conversation:', error);
    return null;
  }
}

export async function updateConversationApi(id: number, updates: { title?: string; isPinned?: boolean; isArchived?: boolean; aiModel?: string }): Promise<Conversation | null> {
  try {
    const safeUpdates: any = {};
    if (typeof updates?.title === 'string') safeUpdates.title = updates.title.trim();
    if (typeof updates?.isPinned === 'boolean') safeUpdates.isPinned = updates.isPinned;
    if (typeof updates?.isArchived === 'boolean') safeUpdates.isArchived = updates.isArchived;
    if (typeof updates?.aiModel === 'string' && updates.aiModel.trim()) safeUpdates.aiModel = updates.aiModel.trim();

    const res = await fetch(`/api/chat/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(safeUpdates),
      credentials: 'include',
    });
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
    const data = await res.json();
    return data.success;
  } catch (error) {
    return false;
  }
}

export async function clearMessagesApi(id: number): Promise<boolean> {
  try {
    const res = await fetch(`/api/chat/${id}/messages`, {
      method: 'DELETE',
      credentials: 'include',
    });
    const data = await res.json();
    return data.success;
  } catch (error) {
    return false;
  }
}

export async function fetchMessagesApi(conversationId: number): Promise<Message[]> {
  try {
    const res = await fetch(`/api/chat/conversations/${conversationId}/messages`, { credentials: 'include' });
    if (!res.ok) return [];
    const data = await res.json();
    return data.success ? data.messages : [];
  } catch (error) {
    console.error('Error fetching messages:', error);
    return [];
  }
}

export async function submitFeedbackApi(messageId: number, rating: number, comment?: string): Promise<boolean> {
  try {
    const safeRating = Number(rating) || 0;
    const safeComment = typeof comment === 'string' ? comment.trim() : undefined;
    const res = await fetch(`/api/chat/messages/${messageId}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: safeRating, comment: safeComment }),
      credentials: 'include',
    });
    const data = await res.json();
    return data.success;
  } catch (error) {
    return false;
  }
}

export async function fetchProviderStatusApi(): Promise<any> {
  try {
    const res = await fetch('/api/chat/providers', { credentials: 'include' });
    if (!res.ok) return null;
    const data = await res.json();
    return data.success ? data.status : null;
  } catch (error) {
    return null;
  }
}

export async function stopGenerationApi(conversationId: number): Promise<void> {
  try {
    const safeId = typeof conversationId === 'number' && Number.isFinite(conversationId) ? conversationId : 0;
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

export async function sendChatMessageStream(
  conversationId: number | null,
  content: string,
  aiModel: string,
  onStart: (convId: number) => void,
  onChunk: (text: string) => void,
  onComplete: (fullContent: string, provider?: string, model?: string) => void,
  onError: (errMsg: string) => void
): Promise<() => void> {
  let isAborted = false;

  const abort = () => {
    isAborted = true;
    if (conversationId) {
      stopGenerationApi(conversationId);
    }
  };

  try {
    const safeConvId = typeof conversationId === 'number' && Number.isFinite(conversationId) ? conversationId : null;
    const safeContent = typeof content === 'string' ? content : '';
    const safeModel = typeof aiModel === 'string' && aiModel.trim() ? aiModel.trim() : 'gemini-3.8-flash';

    const res = await fetch('/api/chat/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId: safeConvId, content: safeContent, aiModel: safeModel }),
      credentials: 'include',
    });

    if (!res.ok) {
      const errData = await res.json();
      onError(errData.message || 'Failed to send message');
      return abort;
    }

    const reader = res.body?.getReader();
    if (!reader) {
      onError('Response body missing reader');
      return abort;
    }

    const decoder = new TextDecoder();
    let buffer = '';
    let currentConvId = conversationId || 0;
    let accumulatedText = '';
    let lastProvider = '';
    let lastModel = '';

    while (!isAborted) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.trim()) continue;
        let eventName = 'message';
        let eventData = '';

        for (const part of line.split('\n')) {
          if (part.startsWith('event:')) {
            eventName = part.slice(6).trim();
          } else if (part.startsWith('data:')) {
            eventData = part.slice(5).trim();
          }
        }

        if (!eventData) continue;
        const parsed = JSON.parse(eventData);

        if (eventName === 'start') {
          currentConvId = parsed.conversationId;
          onStart(currentConvId);
        } else if (eventName === 'chunk') {
          accumulatedText += parsed.text;
          if (parsed.provider) lastProvider = parsed.provider;
          if (parsed.model) lastModel = parsed.model;
          onChunk(parsed.text);
        } else if (eventName === 'complete') {
          onComplete(parsed.content || accumulatedText, parsed.provider || lastProvider, parsed.model || lastModel);
        } else if (eventName === 'error') {
          onError(parsed.message || 'Streaming error');
        }
      }
    }
  } catch (error: any) {
    if (!isAborted) {
      onError(error.message || 'Network error during chat');
    }
  }

  return abort;
}
