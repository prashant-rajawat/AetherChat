/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { IAIProvider, AIProviderOptions } from './aiProvider.types.js';

export class NvidiaProvider implements IAIProvider {
  name = 'NVIDIA NIM';

  isConfigured(): boolean {
    return !!process.env.NVIDIA_API_KEY;
  }

  async generateStream(options: AIProviderOptions): Promise<AsyncGenerator<string, void, unknown>> {
    const apiKey = process.env.NVIDIA_API_KEY;
    if (!apiKey) {
      throw new Error('NVIDIA API key is not configured.');
    }

    const model = options.model || process.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b';
    const endpoint = 'https://integrate.api.nvidia.com/v1/chat/completions';

    const body = {
      model,
      messages: options.messages.map((m) => ({
        role: m.role === 'model' ? 'assistant' : m.role,
        content: m.content,
      })),
      stream: true,
      max_tokens: 2048,
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: options.signal,
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`NVIDIA API error (${res.status}): ${errText}`);
    }

    const reader = res.body?.getReader();
    if (!reader) {
      throw new Error('NVIDIA response body missing reader');
    }

    return (async function* () {
      const decoder = new TextDecoder();
      let buffer = '';

      try {
        while (true) {
          if (options.signal?.aborted) break;
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            const dataStr = trimmed.slice(5).trim();
            if (dataStr === '[DONE]') return;

            try {
              const parsed = JSON.parse(dataStr);
              const contentDelta = parsed.choices?.[0]?.delta?.content;
              if (contentDelta) {
                yield contentDelta;
              }
            } catch (e) {
              // Ignore parse errors on partial chunks
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
    })();
  }
}
