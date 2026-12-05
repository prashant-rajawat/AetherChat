/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GeminiProvider } from './gemini.provider.js';
import { GroqProvider } from './groq.provider.js';
import { NvidiaProvider } from './nvidia.provider.js';
import { AIProviderOptions, AIExecutionResult, IAIProvider } from './aiProvider.types.js';
import { getProviderConfigStatus } from './modelAvailability.service.js';
import { classifyProviderError } from './providerError.js';

const geminiProvider = new GeminiProvider();
const groqProvider = new GroqProvider();
const nvidiaProvider = new NvidiaProvider();

interface ProviderCandidate {
  provider: IAIProvider;
  providerName: string;
  model: string;
}

const STREAM_FIRST_CHUNK_TIMEOUT_MS = 12000;

async function primeFirstChunk(
  stream: AsyncGenerator<string, void, unknown>,
  label: string,
  signal?: AbortSignal
): Promise<AsyncGenerator<string, void, unknown>> {
  const iterator = stream[Symbol.asyncIterator]();

  const nextWithTimeout = () =>
    new Promise<IteratorResult<string, void>>((resolve, reject) => {
      if (signal?.aborted) {
        reject(new Error('Generation aborted'));
        return;
      }
      const timer = setTimeout(() => {
        reject(new Error(`${label} timed out waiting for first chunk`));
      }, STREAM_FIRST_CHUNK_TIMEOUT_MS);

      const onAbort = () => {
        clearTimeout(timer);
        reject(new Error('Generation aborted'));
      };
      signal?.addEventListener('abort', onAbort, { once: true });

      iterator.next().then(
        (res) => {
          clearTimeout(timer);
          signal?.removeEventListener('abort', onAbort);
          resolve(res);
        },
        (err) => {
          clearTimeout(timer);
          signal?.removeEventListener('abort', onAbort);
          reject(err);
        }
      );
    });

  let firstChunk = '';
  let done = false;
  while (!done) {
    const step = await nextWithTimeout();
    if (step.done) {
      done = true;
      break;
    }
    if (step.value) {
      firstChunk = step.value;
      break;
    }
  }

  if (!firstChunk && done) {
    throw new Error(`${label} returned an empty response.`);
  }

  return (async function* () {
    if (firstChunk) {
      yield firstChunk;
    }
    while (true) {
      if (signal?.aborted) break;
      const step = await iterator.next();
      if (step.done) break;
      if (step.value) {
        yield step.value;
      }
    }
  })();
}

export async function generateMultiProviderStream(options: AIProviderOptions): Promise<AIExecutionResult> {
  const status = getProviderConfigStatus();
  const errors: string[] = [];

  const defaultCandidates: ProviderCandidate[] = [];

  if (geminiProvider.isConfigured()) {
    defaultCandidates.push({
      provider: geminiProvider,
      providerName: 'Gemini',
      model: status.geminiModel,
    });
    if (status.geminiFallbackModel && status.geminiFallbackModel !== status.geminiModel) {
      defaultCandidates.push({
        provider: geminiProvider,
        providerName: 'Gemini (Fallback)',
        model: status.geminiFallbackModel,
      });
    }
  }

  if (groqProvider.isConfigured()) {
    defaultCandidates.push({
      provider: groqProvider,
      providerName: 'Groq',
      model: status.groqModel,
    });
  }

  if (nvidiaProvider.isConfigured()) {
    defaultCandidates.push({
      provider: nvidiaProvider,
      providerName: 'NVIDIA NIM',
      model: status.nvidiaModel,
    });
  }

  // Respect user's requested model first if it belongs to a configured provider, then keep failover order
  const requestedModelInput = options.model?.trim();
  const orderedCandidates: ProviderCandidate[] = [];

  if (requestedModelInput) {
    if (requestedModelInput.startsWith('gemini') && geminiProvider.isConfigured()) {
      orderedCandidates.push({
        provider: geminiProvider,
        providerName: 'Gemini',
        model: requestedModelInput,
      });
    } else if ((requestedModelInput.startsWith('openai/') || requestedModelInput === status.groqModel) && groqProvider.isConfigured()) {
      orderedCandidates.push({
        provider: groqProvider,
        providerName: 'Groq',
        model: requestedModelInput,
      });
    } else if ((requestedModelInput.startsWith('nvidia/') || requestedModelInput === status.nvidiaModel) && nvidiaProvider.isConfigured()) {
      orderedCandidates.push({
        provider: nvidiaProvider,
        providerName: 'NVIDIA NIM',
        model: requestedModelInput,
      });
    }
  }

  for (const candidate of defaultCandidates) {
    const alreadyAdded = orderedCandidates.some(
      (c) => c.provider.name === candidate.provider.name && c.model === candidate.model
    );
    if (!alreadyAdded) {
      orderedCandidates.push(candidate);
    }
  }

  const primaryRequestedModel = requestedModelInput || orderedCandidates[0]?.model || status.geminiModel;
  let lastFailureReason: string | undefined;

  for (let i = 0; i < orderedCandidates.length; i++) {
    const candidate = orderedCandidates[i];
    if (options.signal?.aborted) {
      throw new Error('Generation aborted');
    }

    const isFallback = i > 0 || candidate.model !== primaryRequestedModel;

    try {
      options.onStatus?.({
        state: i === 0 ? 'connecting' : 'switching',
        provider: candidate.providerName,
        model: candidate.model,
        requestedModel: primaryRequestedModel,
        isFallback,
        ...(lastFailureReason ? { reason: lastFailureReason } : {}),
      });

      console.log(`🤖 Attempting generation with ${candidate.providerName}: ${candidate.model}`);
      const rawStream = await candidate.provider.generateStream({ ...options, model: candidate.model });
      const primedStream = await primeFirstChunk(
        rawStream,
        `${candidate.providerName} (${candidate.model})`,
        options.signal
      );

      console.log(`✅ Provider primed first chunk: ${candidate.providerName} (${candidate.model})`);
      return {
        stream: primedStream,
        providerName: candidate.providerName,
        modelUsed: candidate.model,
        requestedModel: primaryRequestedModel,
        isFallback,
      };
    } catch (error: any) {
      const classified = classifyProviderError(
        error,
        candidate.providerName,
        candidate.model,
        Boolean(options.signal?.aborted)
      );
      if (classified.category === 'aborted') {
        throw error;
      }
      lastFailureReason = classified.message;
      console.warn(
        `⚠️ ${candidate.providerName} (${candidate.model}) failed [${classified.category}]: ${classified.message}`
      );
      errors.push(classified.message);
    }
  }

  throw new Error(
    errors.length > 0
      ? `All configured AI providers failed. Details: ${errors.join(' | ')}`
      : 'No AI providers are configured. Please set GEMINI_API_KEY, GROQ_API_KEY, or NVIDIA_API_KEY.'
  );
}
