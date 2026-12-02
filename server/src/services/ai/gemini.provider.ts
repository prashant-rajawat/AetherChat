/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from '@google/genai';
import { config } from '../../config/env.js';
import { IAIProvider, AIProviderOptions } from './aiProvider.types.js';

export class GeminiProvider implements IAIProvider {
  name = 'Gemini';

  isConfigured(): boolean {
    return !!config.geminiApiKey;
  }

  async generateStream(options: AIProviderOptions): Promise<AsyncGenerator<string, void, unknown>> {
    if (!this.isConfigured()) {
      throw new Error('Gemini API key is not configured.');
    }

    const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });
    const model = options.model || process.env.GEMINI_MODEL || 'gemini-3.8-flash';

    const contents = options.messages.map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    }));

    const maxRetries = 3;
    let attempt = 0;
    let lastError: any = null;

    while (attempt <= maxRetries) {
      if (options.signal?.aborted) {
        throw new Error('Generation aborted');
      }

      try {
        const responseStream = await ai.models.generateContentStream({
          model,
          contents,
        });

        // Return a generator wrapper that yields chunks
        return (async function* () {
          for await (const chunk of responseStream) {
            if (options.signal?.aborted) break;
            const text = chunk.text;
            if (text) {
              yield text;
            }
          }
        })();
      } catch (error: any) {
        lastError = error;
        const statusCode = error.status || error.code || 500;
        const isTransient = [503, 429, 502, 504, 408].includes(Number(statusCode)) ||
          /503|429|unavailable|busy|rate limit|overloaded/i.test(error.message || '');

        if (isTransient && attempt < maxRetries) {
          attempt++;
          const jitter = Math.random() * 200;
          const delay = Math.pow(2, attempt) * 1000 + jitter;
          console.warn(`⚠️ Gemini API error (${statusCode}). Retrying attempt ${attempt} in ${Math.round(delay)}ms...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        throw error;
      }
    }

    throw lastError || new Error('Gemini service temporarily unavailable after retries.');
  }
}
