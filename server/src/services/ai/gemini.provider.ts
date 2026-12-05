/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from '@google/genai';
import { config } from '../../config/env.js';
import { IAIProvider, AIProviderOptions } from './aiProvider.types.js';
import { classifyProviderError, ProviderStreamError } from './providerError.js';
import { buildGeminiPartsForMessage } from './attachmentMessageBuilder.js';

const GEMINI_FIRST_CHUNK_TIMEOUT_MS = 6500;
const GEMINI_NEXT_CHUNK_TIMEOUT_MS = 25000;

async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string,
  externalSignal?: AbortSignal,
  onTimeoutAbort?: () => void
): Promise<T> {
  if (externalSignal?.aborted) {
    throw new Error('Generation aborted');
  }
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      onTimeoutAbort?.();
      reject(new Error(`${label} timed out after ${(ms / 1000).toFixed(1)}s`));
    }, ms);

    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error('Generation aborted'));
    };
    externalSignal?.addEventListener('abort', onAbort, { once: true });

    promise.then(
      (val) => {
        clearTimeout(timer);
        externalSignal?.removeEventListener('abort', onAbort);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        externalSignal?.removeEventListener('abort', onAbort);
        reject(err);
      }
    );
  });
}

export class GeminiProvider implements IAIProvider {
  name = 'Gemini';

  isConfigured(): boolean {
    return !!config.geminiApiKey;
  }

  async generateStream(options: AIProviderOptions): Promise<AsyncGenerator<string, void, unknown>> {
    const apiKey = config.geminiApiKey || process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      throw new ProviderStreamError(
        {
          category: 'auth_error',
          statusCode: 401,
          retryableBeforeFirstChunk: false,
          failoverAllowed: true,
          message: 'Gemini API key is not configured.',
        },
        this.name,
        options.model || 'gemini-3.8-flash'
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    const model = options.model || process.env.GEMINI_MODEL || 'gemini-3.8-flash';

    const systemMessages = options.messages.filter((m) => m.role === 'system').map((m) => m.content);
    const systemInstruction = systemMessages.length > 0 ? systemMessages.join('\n\n') : undefined;

    const contents = options.messages
      .filter((m) => m.role !== 'system')
      .map((msg) => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: buildGeminiPartsForMessage(msg),
      }));

    const maxRetries = 1;
    let attempt = 0;
    let lastClassifiedError: ProviderStreamError | null = null;

    while (attempt <= maxRetries) {
      if (options.signal?.aborted) {
        throw new Error('Generation aborted');
      }

      const attemptController = new AbortController();
      let timedOutAttempt = false;
      const forwardAbort = () => attemptController.abort();
      options.signal?.addEventListener('abort', forwardAbort, { once: true });

      try {
        const responseStream = await withTimeout(
          ai.models.generateContentStream({
            model,
            contents,
            config: {
              ...(systemInstruction ? { systemInstruction } : {}),
              abortSignal: attemptController.signal,
            },
          }),
          GEMINI_FIRST_CHUNK_TIMEOUT_MS,
          `Gemini (${model}) stream initialization`,
          options.signal,
          () => {
            timedOutAttempt = true;
            attemptController.abort();
          }
        );

        const iterator = responseStream[Symbol.asyncIterator]();

        // Prime the first chunk with a bounded timeout so 503/stalls fail over cleanly before SSE output begins
        let firstText = '';
        let firstDone = false;
        while (!firstDone) {
          const nextStep = await withTimeout(
            iterator.next(),
            GEMINI_FIRST_CHUNK_TIMEOUT_MS,
            `Gemini (${model}) first chunk`,
            options.signal,
            () => {
              timedOutAttempt = true;
              attemptController.abort();
            }
          );
          if (nextStep.done) {
            firstDone = true;
            break;
          }
          const chunkText = nextStep.value?.text || '';
          if (chunkText) {
            firstText = chunkText;
            break;
          }
        }

        if (!firstText && firstDone) {
          throw new ProviderStreamError(
            {
              category: 'empty_response',
              retryableBeforeFirstChunk: false,
              failoverAllowed: true,
              message: `Gemini (${model}) returned an empty stream.`,
            },
            this.name,
            model
          );
        }

        options.signal?.removeEventListener('abort', forwardAbort);

        return (async function* () {
          try {
            if (firstText) {
              yield firstText;
            }
            while (true) {
              if (options.signal?.aborted) break;
              const step = await withTimeout(
                iterator.next(),
                GEMINI_NEXT_CHUNK_TIMEOUT_MS,
                `Gemini (${model}) stream chunk`,
                options.signal,
                () => attemptController.abort()
              );
              if (step.done) break;
              const text = step.value?.text;
              if (text) {
                yield text;
              }
            }
          } finally {
            attemptController.abort();
          }
        })();
      } catch (error: any) {
        options.signal?.removeEventListener('abort', forwardAbort);

        const effectiveError =
          timedOutAttempt && !options.signal?.aborted
            ? new Error(`Gemini (${model}) timed out after ${(GEMINI_FIRST_CHUNK_TIMEOUT_MS / 1000).toFixed(1)}s`)
            : error;

        const classified = classifyProviderError(
          effectiveError,
          this.name,
          model,
          Boolean(options.signal?.aborted)
        );
        const streamErr = new ProviderStreamError(classified, this.name, model);
        lastClassifiedError = streamErr;

        if (classified.category === 'aborted') {
          throw streamErr;
        }

        // Bounded fast retry ONLY for transient 429/500/502/503/504/network errors (never retry timeouts/auth/404)
        if (classified.retryableBeforeFirstChunk && attempt < maxRetries) {
          attempt++;
          const jitter = Math.round(Math.random() * 150);
          const delay = 400 + jitter;
          console.warn(
            `⚠️ Gemini (${model}) ${classified.category} (${classified.statusCode || 'n/a'}). Retrying once in ${delay}ms...`
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }

        throw streamErr;
      }
    }

    throw lastClassifiedError || new Error('Gemini service temporarily unavailable after retry.');
  }
}
