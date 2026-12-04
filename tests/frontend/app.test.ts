/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AVAILABLE_MODELS } from '../../src/components/ModelSelector.js';
import { createConversationApi, updateConversationApi } from '../../src/services/chatService.js';

describe('AetherChat Frontend Redesign & Model Architecture', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('should verify test framework is operational', () => {
    expect(true).toBe(true);
  });

  it('should include all configured multi-provider models in the catalog', () => {
    const modelIds = AVAILABLE_MODELS.map((m) => m.id);
    expect(modelIds).toContain('gemini-3.8-flash');
    expect(modelIds).toContain('gemini-3.5-flash-lite');
    expect(modelIds).toContain('openai/gpt-oss-120b');
    expect(modelIds).toContain('nvidia/nemotron-3.5-lightning-30b-a3b');
  });

  it('should verify Gemini 3.8 Flash is flagged as primary model', () => {
    const primary = AVAILABLE_MODELS.find((m) => m.id === 'gemini-3.8-flash');
    expect(primary).toBeDefined();
    expect(primary?.provider).toBe('Google');
    expect(primary?.badge).toBe('Primary');
  });

  it('should verify Groq model is properly identified', () => {
    const groq = AVAILABLE_MODELS.find((m) => m.id === 'openai/gpt-oss-120b');
    expect(groq).toBeDefined();
    expect(groq?.provider).toBe('Groq');
  });

  it('should verify NVIDIA model is properly identified', () => {
    const nvidia = AVAILABLE_MODELS.find((m) => m.id === 'nvidia/nemotron-3.5-lightning-30b-a3b');
    expect(nvidia).toBeDefined();
    expect(nvidia?.provider).toBe('NVIDIA NIM');
  });

  it('should safely handle circular event objects passed to createConversationApi without throwing', async () => {
    // Construct a circular structure mimicking a React SyntheticEvent / HTMLButtonElement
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

    // Invoke createConversationApi with circular event passed as aiModel (the exact bug scenario)
    const result = await createConversationApi('New Conversation', circularEvent as any);

    expect(result).toBeDefined();
    expect(result?.id).toBe(42);
    expect(sentBody).toBeDefined();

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
    expect(sentBody).toBeDefined();

    const parsed = JSON.parse(sentBody!);
    expect(parsed.title).toBe('Updated Title');
    expect(parsed.isPinned).toBe(true);
    expect(parsed).not.toHaveProperty('self');
  });
});
