/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { IAIProvider, AIProviderOptions, modelSupportsImages } from '../aiProvider.types.js';
import { classifyProviderError, ProviderStreamError, sanitizeErrorMessage } from '../providerError.js';
import { buildOpenAIContentForMessage } from '../attachmentMessageBuilder.js';

const CONNECT_TIMEOUT_MS = 12000;
const NEXT_CHUNK_TIMEOUT_MS = 25000;

async function readWithTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string,
  externalSignal?: AbortSignal,
  onTimeout?: () => void
): Promise<T> {
  if (externalSignal?.aborted) {
    throw new Error('Generation aborted');
  }
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      onTimeout?.();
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

function parseSseDataLine(trimmedLine: string): { done: boolean; text?: string; errorMsg?: string } | null {
  if (!trimmedLine.startsWith('data:')) return null;
  const dataStr = trimmedLine.slice(5).trim();
  if (!dataStr) return null;
  if (dataStr === '[DONE]') return { done: true };

  try {
    const parsed = JSON.parse(dataStr);
    if (parsed?.error) {
      const msg = typeof parsed.error === 'string' ? parsed.error : parsed.error.message || JSON.stringify(parsed.error);
      return { done: false, errorMsg: msg };
    }
    const contentDelta = parsed?.choices?.[0]?.delta?.content;
    return { done: false, text: typeof contentDelta === 'string' ? contentDelta : undefined };
  } catch {
    return null;
  }
}

export class OpenAICompatibleProvider implements IAIProvider {
  name: string;
  private apiKey: string;
  private baseUrl: string;
  private defaultModel: string;

  constructor(name: string, apiKey: string, baseUrl: string, defaultModel: string) {
    this.name = name;
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    this.defaultModel = defaultModel;
  }

  isConfigured(): boolean {
    return !!this.apiKey;
  }

  async generateStream(options: AIProviderOptions): Promise<AsyncGenerator<string, void, unknown>> {
    const model = options.model || this.defaultModel;
    if (!this.apiKey) {
      throw new ProviderStreamError(
        {
          category: 'auth_error',
          statusCode: 401,
          retryableBeforeFirstChunk: false,
          failoverAllowed: true,
          message: `${this.name} API key is not configured.`,
        },
        this.name,
        model
      );
    }

    const endpoint = `${this.baseUrl}/chat/completions`;
    const supportsVision = modelSupportsImages(this.name, model);
    const body = {
      model,
      messages: options.messages.map((m) => ({
        role: m.role === 'model' ? 'assistant' : m.role,
        content: buildOpenAIContentForMessage(m, supportsVision),
      })),
      stream: true,
    };

    const requestController = new AbortController();
    let timedOutConnect = false;
    const forwardAbort = () => requestController.abort();
    options.signal?.addEventListener('abort', forwardAbort, { once: true });

    try {
      const res = await readWithTimeout(
        fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify(body),
          signal: requestController.signal,
        }),
        CONNECT_TIMEOUT_MS,
        `${this.name} (${model}) connection`,
        options.signal,
        () => {
          timedOutConnect = true;
          requestController.abort();
        }
      );

      if (!res.ok) {
        const errText = sanitizeErrorMessage(await res.text().catch(() => ''));
        const httpErr: any = new Error(`${this.name} API error (${res.status}): ${errText}`);
        httpErr.status = res.status;
        throw httpErr;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error(`${this.name} response body missing reader`);
      }

      options.signal?.removeEventListener('abort', forwardAbort);
      const providerName = this.name;

      return (async function* () {
        const decoder = new TextDecoder();
        let buffer = '';
        const streamAbort = () => requestController.abort();
        options.signal?.addEventListener('abort', streamAbort, { once: true });

        try {
          while (true) {
            if (options.signal?.aborted) break;
            const { value, done } = await readWithTimeout(
              reader.read(),
              NEXT_CHUNK_TIMEOUT_MS,
              `${providerName} (${model}) stream chunk`,
              options.signal,
              () => requestController.abort()
            );
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              const parsed = parseSseDataLine(line.trim());
              if (!parsed) continue;
              if (parsed.errorMsg) {
                throw new Error(`${providerName} stream error: ${parsed.errorMsg}`);
              }
              if (parsed.done) return;
              if (parsed.text) yield parsed.text;
            }
          }

          const remaining = (buffer + decoder.decode()).trim();
          if (remaining) {
            for (const line of remaining.split('\n')) {
              const parsed = parseSseDataLine(line.trim());
              if (!parsed) continue;
              if (parsed.errorMsg) {
                throw new Error(`${providerName} stream error: ${parsed.errorMsg}`);
              }
              if (parsed.done) return;
              if (parsed.text) yield parsed.text;
            }
          }
        } finally {
          options.signal?.removeEventListener('abort', streamAbort);
          reader.releaseLock();
        }
      })();
    } catch (error: any) {
      options.signal?.removeEventListener('abort', forwardAbort);
      const effectiveError =
        timedOutConnect && !options.signal?.aborted
          ? new Error(`${this.name} (${model}) timed out after ${(CONNECT_TIMEOUT_MS / 1000).toFixed(1)}s`)
          : error;
      const classified = classifyProviderError(
        effectiveError,
        this.name,
        model,
        Boolean(options.signal?.aborted)
      );
      throw new ProviderStreamError(classified, this.name, model);
    }
  }
}
