/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { getProviderConfigStatus } from '../../server/src/services/ai/modelAvailability.service.js';
import { generateMultiProviderStream } from '../../server/src/services/ai/aiProvider.manager.js';
import { GeminiProvider } from '../../server/src/services/ai/gemini.provider.js';
import { GroqProvider } from '../../server/src/services/ai/groq.provider.js';
import { NvidiaProvider } from '../../server/src/services/ai/nvidia.provider.js';
import { classifyProviderError, sanitizeErrorMessage } from '../../server/src/services/ai/providerError.js';

describe('AetherChat Backend Health & Multi-Provider Failover Architecture', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should verify provider configuration status service returns expected models', () => {
    const status = getProviderConfigStatus();
    expect(status).toBeDefined();
    expect(status.geminiModel).toBe('gemini-3.8-flash');
    expect(status.geminiFallbackModel).toBe('gemini-3.5-flash-lite');
    expect(status.groqModel).toBe('openai/gpt-oss-120b');
    expect(status.nvidiaModel).toBe('nvidia/nemotron-3.5-lightning-30b-a3b');
  });

  it('should classify HTTP 429, 500, 502, 503, timeouts, auth errors, and invalid models accurately', () => {
    expect(classifyProviderError({ status: 429, message: 'Too many requests' }, 'Gemini', 'gemini-3.8-flash')).toMatchObject({
      category: 'rate_limit',
      statusCode: 429,
      retryableBeforeFirstChunk: true,
      failoverAllowed: true,
    });
    expect(classifyProviderError({ status: 500, message: 'Internal error' }, 'Gemini', 'gemini-3.8-flash')).toMatchObject({
      category: 'server_error',
      statusCode: 500,
      retryableBeforeFirstChunk: true,
      failoverAllowed: true,
    });
    expect(classifyProviderError({ status: 502, message: 'Bad Gateway' }, 'Groq', 'openai/gpt-oss-120b')).toMatchObject({
      category: 'server_error',
      statusCode: 502,
      retryableBeforeFirstChunk: true,
    });
    expect(classifyProviderError({ status: 503, message: 'Service Unavailable' }, 'Gemini', 'gemini-3.8-flash')).toMatchObject({
      category: 'server_error',
      statusCode: 503,
      retryableBeforeFirstChunk: true,
    });
    expect(classifyProviderError(new Error('Gemini (gemini-3.8-flash) timed out after 6.5s'), 'Gemini', 'gemini-3.8-flash')).toMatchObject({
      category: 'timeout',
      retryableBeforeFirstChunk: false,
      failoverAllowed: true,
    });
    expect(classifyProviderError({ status: 401, message: 'Invalid API key' }, 'Groq', 'openai/gpt-oss-120b')).toMatchObject({
      category: 'auth_error',
      statusCode: 401,
      retryableBeforeFirstChunk: false,
      failoverAllowed: true,
    });
    expect(classifyProviderError({ status: 404, message: 'Model not found' }, 'NVIDIA NIM', 'bad-model')).toMatchObject({
      category: 'invalid_model',
      statusCode: 404,
      retryableBeforeFirstChunk: false,
      failoverAllowed: true,
    });
  });

  it('should sanitize any API keys or bearer tokens from error messages', () => {
    const dirty = 'Failed with Bearer secret-token-123 and key=AIzaFakeKey999 and gsk_AbCdEf123 and nvapi-XyZ999';
    const clean = sanitizeErrorMessage(dirty);
    expect(clean).not.toContain('secret-token-123');
    expect(clean).not.toContain('AIzaFakeKey999');
    expect(clean).not.toContain('gsk_AbCdEf123');
    expect(clean).not.toContain('nvapi-XyZ999');
  });

  it('should verify generateMultiProviderStream respects user-selected Groq model first', async () => {
    vi.spyOn(GeminiProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(GroqProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(NvidiaProvider.prototype, 'isConfigured').mockReturnValue(true);

    const groqSpy = vi.spyOn(GroqProvider.prototype, 'generateStream').mockImplementation(async () =>
      (async function* () {
        yield 'Hello from Groq';
      })()
    );
    const geminiSpy = vi.spyOn(GeminiProvider.prototype, 'generateStream');

    const result = await generateMultiProviderStream({
      model: 'openai/gpt-oss-120b',
      messages: [{ role: 'user', content: 'Hi' }],
    });

    expect(result.providerName).toBe('Groq');
    expect(result.modelUsed).toBe('openai/gpt-oss-120b');
    expect(groqSpy).toHaveBeenCalledTimes(1);
    expect(geminiSpy).not.toHaveBeenCalled();

    let output = '';
    for await (const chunk of result.stream) output += chunk;
    expect(output).toBe('Hello from Groq');
  });

  it('should fail over from Gemini Primary (503) to Gemini Fallback cleanly', async () => {
    vi.spyOn(GeminiProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(GroqProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(NvidiaProvider.prototype, 'isConfigured').mockReturnValue(true);

    vi.spyOn(GeminiProvider.prototype, 'generateStream').mockImplementation(async (opts) => {
      if (opts.model === 'gemini-3.8-flash') {
        const err: any = new Error('503 Service Unavailable');
        err.status = 503;
        throw err;
      }
      return (async function* () {
        yield 'Recovered via ';
        yield 'Gemini Fallback';
      })();
    });

    const result = await generateMultiProviderStream({
      model: 'gemini-3.8-flash',
      messages: [{ role: 'user', content: 'Test fallback' }],
    });

    expect(result.providerName).toBe('Gemini (Fallback)');
    expect(result.modelUsed).toBe('gemini-3.5-flash-lite');

    let output = '';
    for await (const chunk of result.stream) output += chunk;
    expect(output).toBe('Recovered via Gemini Fallback');
  });

  it('should fail over cleanly from Gemini Primary -> Gemini Fallback -> Groq -> NVIDIA when earlier providers fail', async () => {
    vi.spyOn(GeminiProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(GroqProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(NvidiaProvider.prototype, 'isConfigured').mockReturnValue(true);

    vi.spyOn(GeminiProvider.prototype, 'generateStream').mockRejectedValue(new Error('Gemini rate limit'));
    vi.spyOn(GroqProvider.prototype, 'generateStream').mockRejectedValue(new Error('Groq overloaded'));
    vi.spyOn(NvidiaProvider.prototype, 'generateStream').mockImplementation(async () =>
      (async function* () {
        yield 'Recovered via ';
        yield 'NVIDIA NIM';
      })()
    );

    const result = await generateMultiProviderStream({
      model: 'gemini-3.8-flash',
      messages: [{ role: 'user', content: 'Test failover' }],
    });

    expect(result.providerName).toBe('NVIDIA NIM');
    expect(result.modelUsed).toBe('nvidia/nemotron-3.5-lightning-30b-a3b');
    expect(result.requestedModel).toBe('gemini-3.8-flash');
    expect(result.isFallback).toBe(true);

    let output = '';
    for await (const chunk of result.stream) output += chunk;
    expect(output).toBe('Recovered via NVIDIA NIM');
  });

  it('should succeed with Gemini primary without marking fallback active and emit connecting status', async () => {
    vi.spyOn(GeminiProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(GroqProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(NvidiaProvider.prototype, 'isConfigured').mockReturnValue(true);

    vi.spyOn(GeminiProvider.prototype, 'generateStream').mockImplementation(async () =>
      (async function* () {
        yield 'Primary Gemini OK';
      })()
    );

    const statusEvents: any[] = [];
    const result = await generateMultiProviderStream({
      model: 'gemini-3.8-flash',
      messages: [{ role: 'user', content: 'Primary test' }],
      onStatus: (s) => statusEvents.push(s),
    });

    expect(result.providerName).toBe('Gemini');
    expect(result.modelUsed).toBe('gemini-3.8-flash');
    expect(result.requestedModel).toBe('gemini-3.8-flash');
    expect(result.isFallback).toBe(false);
    expect(statusEvents).toEqual([
      expect.objectContaining({
        state: 'connecting',
        provider: 'Gemini',
        model: 'gemini-3.8-flash',
        isFallback: false,
      }),
    ]);
  });

  it('should fail over to Groq when both Gemini primary and Gemini fallback fail', async () => {
    vi.spyOn(GeminiProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(GroqProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(NvidiaProvider.prototype, 'isConfigured').mockReturnValue(true);

    vi.spyOn(GeminiProvider.prototype, 'generateStream').mockRejectedValue(new Error('503 Unavailable'));
    vi.spyOn(GroqProvider.prototype, 'generateStream').mockImplementation(async () =>
      (async function* () {
        yield 'Recovered via Groq';
      })()
    );

    const statusEvents: any[] = [];
    const result = await generateMultiProviderStream({
      model: 'gemini-3.8-flash',
      messages: [{ role: 'user', content: 'Gemini double failure' }],
      onStatus: (s) => statusEvents.push(s),
    });

    expect(result.providerName).toBe('Groq');
    expect(result.modelUsed).toBe('openai/gpt-oss-120b');
    expect(result.requestedModel).toBe('gemini-3.8-flash');
    expect(result.isFallback).toBe(true);
    expect(statusEvents.map((s) => `${s.state}:${s.model}`)).toEqual([
      'connecting:gemini-3.8-flash',
      'switching:gemini-3.5-flash-lite',
      'switching:openai/gpt-oss-120b',
    ]);
  });

  it('should throw descriptive combined error when all providers fail', async () => {
    vi.spyOn(GeminiProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(GroqProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(NvidiaProvider.prototype, 'isConfigured').mockReturnValue(true);

    vi.spyOn(GeminiProvider.prototype, 'generateStream').mockRejectedValue(new Error('503 Unavailable'));
    vi.spyOn(GroqProvider.prototype, 'generateStream').mockRejectedValue(new Error('429 Rate limit'));
    vi.spyOn(NvidiaProvider.prototype, 'generateStream').mockRejectedValue(new Error('502 Bad gateway'));

    await expect(
      generateMultiProviderStream({
        model: 'gemini-3.8-flash',
        messages: [{ role: 'user', content: 'Total outage' }],
      })
    ).rejects.toThrow(/All configured AI providers failed/i);
  });

  it('should never switch providers once the first chunk has streamed', async () => {
    vi.spyOn(GeminiProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(GroqProvider.prototype, 'isConfigured').mockReturnValue(true);
    vi.spyOn(NvidiaProvider.prototype, 'isConfigured').mockReturnValue(false);

    vi.spyOn(GeminiProvider.prototype, 'generateStream').mockImplementation(async () =>
      (async function* () {
        yield 'First chunk ';
        throw new Error('Mid-stream drop');
      })()
    );
    const groqSpy = vi.spyOn(GroqProvider.prototype, 'generateStream');

    const result = await generateMultiProviderStream({
      model: 'gemini-3.8-flash',
      messages: [{ role: 'user', content: 'Mid-stream error test' }],
    });

    expect(result.providerName).toBe('Gemini');
    expect(groqSpy).not.toHaveBeenCalled();

    const iterator = result.stream[Symbol.asyncIterator]();
    const first = await iterator.next();
    expect(first.value).toBe('First chunk ');
    await expect(iterator.next()).rejects.toThrow('Mid-stream drop');
    expect(groqSpy).not.toHaveBeenCalled();
  });
});
