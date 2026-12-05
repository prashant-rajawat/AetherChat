/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AVAILABLE_MODELS } from '../../src/components/ModelSelector.js';
import {
  createConversationApi,
  updateConversationApi,
  sendChatMessageStream,
  regenerateChatMessageStream,
} from '../../src/services/chatService.js';
import { formatConversationForCopy } from '../../src/utils/clipboard.js';

function createMockSseStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

describe('AetherChat Frontend Redesign, Streaming & Utilities', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('should include all configured multi-provider models in the catalog', () => {
    const modelIds = AVAILABLE_MODELS.map((m) => m.id);
    expect(modelIds).toContain('gemini-3.8-flash');
    expect(modelIds).toContain('gemini-3.5-flash-lite');
    expect(modelIds).toContain('openai/gpt-oss-120b');
    expect(modelIds).toContain('nvidia/nemotron-3.5-lightning-30b-a3b');
  });

  it('should verify Gemini 3.8 Flash, Groq, and NVIDIA models metadata', () => {
    const primary = AVAILABLE_MODELS.find((m) => m.id === 'gemini-3.8-flash');
    expect(primary?.provider).toBe('Google');
    expect(primary?.badge).toBe('Primary');

    const groq = AVAILABLE_MODELS.find((m) => m.id === 'openai/gpt-oss-120b');
    expect(groq?.provider).toBe('Groq');

    const nvidia = AVAILABLE_MODELS.find((m) => m.id === 'nvidia/nemotron-3.5-lightning-30b-a3b');
    expect(nvidia?.provider).toBe('NVIDIA NIM');
  });

  it('should safely handle circular event objects passed to createConversationApi without throwing', async () => {
    const circularEvent: any = { target: { type: 'button' } };
    circularEvent.circular = circularEvent;

    let sentBody: string | undefined;
    global.fetch = vi.fn().mockImplementation((_url, options) => {
      sentBody = options?.body;
      return Promise.resolve({
        ok: true,
        json: async () => ({
          success: true,
          conversation: { id: 42, title: 'New Conversation', aiModel: 'gemini-3.8-flash' },
        }),
      });
    });

    const result = await createConversationApi('New Conversation', circularEvent as any);
    expect(result?.id).toBe(42);
    const parsed = JSON.parse(sentBody!);
    expect(parsed.title).toBe('New Conversation');
    expect(parsed.aiModel).toBe('gemini-3.8-flash');
    expect(parsed).not.toHaveProperty('circular');
  });

  it('should safely sanitize updates payload in updateConversationApi', async () => {
    const circularObj: any = { title: 'Updated Title', isPinned: true };
    circularObj.self = circularObj;

    let sentBody: string | undefined;
    global.fetch = vi.fn().mockImplementation((_url, options) => {
      sentBody = options?.body;
      return Promise.resolve({
        ok: true,
        json: async () => ({
          success: true,
          conversation: { id: 10, title: 'Updated Title', isPinned: true },
        }),
      });
    });

    const result = await updateConversationApi(10, circularObj);
    expect(result).toBeDefined();
    const parsed = JSON.parse(sentBody!);
    expect(parsed.title).toBe('Updated Title');
    expect(parsed.isPinned).toBe(true);
    expect(parsed).not.toHaveProperty('self');
  });

  it('should format full conversation accurately for Copy Conversation', () => {
    const formatted = formatConversationForCopy([
      { role: 'user', content: 'What is TypeScript?' },
      { role: 'model', content: 'A typed superset of JavaScript.' },
      { role: 'model', content: '   ' }, // empty should be skipped
    ]);

    expect(formatted).toBe(
      'User:\nWhat is TypeScript?\n\nAetherChat:\nA typed superset of JavaScript.'
    );
  });

  it('should parse split SSE events (start, chunk, complete) in sendChatMessageStream', async () => {
    const stream = createMockSseStream([
      'event: start\ndata: {"conversationId":77,"title":"Hello test"}\n\nevent: chu',
      'nk\ndata: {"text":"Hello ","provider":"Groq","model":"openai/gpt-oss-120b"}\n\n',
      'event: chunk\ndata: {"text":"world!","provider":"Groq","model":"openai/gpt-oss-120b"}\n\n',
      'event: complete\ndata: {"conversationId":77,"messageId":501,"content":"Hello world!","provider":"Groq","model":"openai/gpt-oss-120b"}\n\n',
    ]);

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      body: stream,
    });

    const events: string[] = [];
    let finalContent = '';
    let finalMsgId: number | undefined;

    await new Promise<void>((resolve, reject) => {
      const abortFn = sendChatMessageStream(
        null,
        'Hello',
        'openai/gpt-oss-120b',
        (convId, title) => events.push(`start:${convId}:${title}`),
        (text, provider) => events.push(`chunk:${text}:${provider}`),
        (full, provider, model, msgId) => {
          finalContent = full;
          finalMsgId = msgId;
          events.push(`complete:${provider}:${model}`);
          resolve();
        },
        (err) => reject(new Error(err)),
        'research'
      );
      expect(typeof abortFn).toBe('function');
    });

    expect(events).toEqual([
      'start:77:Hello test',
      'chunk:Hello :Groq',
      'chunk:world!:Groq',
      'complete:Groq:openai/gpt-oss-120b',
    ]);
    expect(finalContent).toBe('Hello world!');
    expect(finalMsgId).toBe(501);
  });

  it('should invoke onError cleanly when SSE sends error event or stream ends empty', async () => {
    const stream = createMockSseStream([
      'event: start\ndata: {"conversationId":88}\n\n',
      'event: error\ndata: {"message":"Provider timeout","partialContent":"Partial text"}\n\n',
    ]);

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      body: stream,
    });

    const result = await new Promise<{ err: string; partial?: string }>((resolve) => {
      regenerateChatMessageStream(
        88,
        'gemini-3.8-flash',
        999,
        () => {},
        () => {},
        () => {},
        (err, partialContent) => resolve({ err, partial: partialContent })
      );
    });

    expect(result.err).toBe('Provider timeout');
    expect(result.partial).toBe('Partial text');
  });

  it('should preserve Markdown formatting and code blocks in formatConversationForCopy', () => {
    const markdownReply = 'Here is an example:\n\n```ts\nconst x: number = 42;\n```\n\n- Item 1\n- Item 2';
    const formatted = formatConversationForCopy([
      { role: 'user', content: 'Show TS snippet' },
      { role: 'model', content: markdownReply },
    ]);

    expect(formatted).toBe(`User:\nShow TS snippet\n\nAetherChat:\n${markdownReply}`);
  });

  it('should ignore SSE keepalive comments during failover wait and reject empty non-stopped complete payloads', async () => {
    const keepaliveStream = createMockSseStream([
      'event: start\ndata: {"conversationId":91}\n\n',
      ': keepalive\n\n',
      ': keepalive\n\n',
      'event: chunk\ndata: {"text":"Recovered","provider":"Gemini (Fallback)","model":"gemini-3.5-flash-lite"}\n\n',
      'event: complete\ndata: {"conversationId":91,"messageId":600,"content":"Recovered","provider":"Gemini (Fallback)","model":"gemini-3.5-flash-lite"}\n\n',
    ]);

    global.fetch = vi.fn().mockResolvedValue({ ok: true, body: keepaliveStream });

    const recovered = await new Promise<{ content: string; provider?: string }>((resolve, reject) => {
      sendChatMessageStream(
        91,
        'Test keepalive',
        'gemini-3.8-flash',
        () => {},
        () => {},
        (full, provider) => resolve({ content: full, provider }),
        (err) => reject(new Error(err))
      );
    });

    expect(recovered.content).toBe('Recovered');
    expect(recovered.provider).toBe('Gemini (Fallback)');

    const emptyCompleteStream = createMockSseStream([
      'event: start\ndata: {"conversationId":92}\n\n',
      'event: complete\ndata: {"conversationId":92,"content":"","stopped":false}\n\n',
    ]);
    global.fetch = vi.fn().mockResolvedValue({ ok: true, body: emptyCompleteStream });

    const emptyErr = await new Promise<string>((resolve, reject) => {
      sendChatMessageStream(
        92,
        'Test empty',
        'gemini-3.8-flash',
        () => {},
        () => {},
        () => reject(new Error('Should not succeed on empty completion')),
        (err) => resolve(err)
      );
    });
    expect(emptyErr).toContain('empty response');
  });
});
