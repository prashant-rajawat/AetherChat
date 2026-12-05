/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GeminiProvider } from './gemini.provider.js';
import { GroqProvider } from './groq.provider.js';
import { NvidiaProvider } from './nvidia.provider.js';
import { OpenAICompatibleProvider } from './providers/openaiCompatible.provider.js';
import { AIProviderOptions, AIExecutionResult, IAIProvider, modelSupportsImages } from './aiProvider.types.js';
import { getProviderConfigStatus } from './modelAvailability.service.js';
import { classifyProviderError } from './providerError.js';
import { db } from '../../db/index.js';
import { userProviders } from '../../db/schema.js';
import { eq } from 'drizzle-orm';
import { decryptApiKey } from '../encryption.service.js';

const geminiProvider = new GeminiProvider();
const groqProvider = new GroqProvider();
const nvidiaProvider = new NvidiaProvider();

interface ProviderCandidate {
  provider: IAIProvider;
  providerName: string;
  model: string;
  isUserKey?: boolean;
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
  const candidates: ProviderCandidate[] = [];

  // 1. Load user's saved BYOK provider connections if userId is provided
  let userFallbackEnabled = false;
  if (options.userId) {
    try {
      const savedConns = db.select().from(userProviders).where(eq(userProviders.userId, options.userId)).all();
      for (const conn of savedConns) {
        if (!conn.isValid || !conn.encryptedApiKey || !conn.iv || !conn.authTag) continue;
        try {
          const decryptedKey = decryptApiKey({
            encryptedData: conn.encryptedApiKey,
            iv: conn.iv,
            authTag: conn.authTag,
          });
          if (conn.isFallbackEnabled) {
            userFallbackEnabled = true;
          }

          let providerInstance: IAIProvider;
          if (conn.providerId === 'gemini') {
            providerInstance = geminiProvider; // or create dynamic Gemini client with decryptedKey if needed
          } else if (conn.providerId === 'groq') {
            providerInstance = new OpenAICompatibleProvider(conn.providerName, decryptedKey, 'https://api.groq.com/openai/v1', conn.defaultModel);
          } else if (conn.providerId === 'nvidia') {
            providerInstance = new OpenAICompatibleProvider(conn.providerName, decryptedKey, 'https://integrate.api.nvidia.com/v1', conn.defaultModel);
          } else {
            providerInstance = new OpenAICompatibleProvider(conn.providerName, decryptedKey, conn.baseUrl || 'https://api.openai.com/v1', conn.defaultModel);
          }

          candidates.push({
            provider: providerInstance,
            providerName: conn.providerName,
            model: conn.defaultModel,
            isUserKey: true,
          });
        } catch (decryptErr) {
          console.error(`Failed to decrypt API key for connection #${conn.id}:`, decryptErr);
        }
      }
    } catch (dbErr) {
      console.error('Error querying user_providers:', dbErr);
    }
  }

  // 2. Add environment-based fallback/default providers if allowed or no user keys found
  if (!options.userId || userFallbackEnabled || candidates.length === 0) {
    if (geminiProvider.isConfigured()) {
      candidates.push({ provider: geminiProvider, providerName: 'Gemini', model: status.geminiModel });
      if (status.geminiFallbackModel && status.geminiFallbackModel !== status.geminiModel) {
        candidates.push({ provider: geminiProvider, providerName: 'Gemini (Fallback)', model: status.geminiFallbackModel });
      }
    }
    if (groqProvider.isConfigured()) {
      candidates.push({ provider: groqProvider, providerName: 'Groq', model: status.groqModel });
    }
    if (nvidiaProvider.isConfigured()) {
      candidates.push({ provider: nvidiaProvider, providerName: 'NVIDIA NIM', model: status.nvidiaModel });
    }
  }

  // Order candidates: prioritize user's requested model if present
  const requestedModelInput = options.model?.trim();
  const orderedCandidates: ProviderCandidate[] = [];

  if (requestedModelInput) {
    const matchingCandidate = candidates.find((c) => c.model === requestedModelInput || c.providerName.toLowerCase().includes(requestedModelInput.toLowerCase()));
    if (matchingCandidate) {
      orderedCandidates.push(matchingCandidate);
    }
  }

  for (const c of candidates) {
    if (!orderedCandidates.some((existing) => existing.providerName === c.providerName && existing.model === c.model)) {
      orderedCandidates.push(c);
    }
  }

  if (orderedCandidates.length === 0) {
    throw new Error('No AI providers or API keys are configured. Please configure an API key in Settings -> AI Providers.');
  }

  const primaryRequestedModel = requestedModelInput || orderedCandidates[0].model;
  const hasImageAttachments = options.messages.some((m) =>
    m.attachments?.some((a) => a.kind === 'image' && Boolean(a.imageBase64))
  );

  let effectiveCandidates = orderedCandidates;
  let lastFailureReason: string | undefined;

  if (hasImageAttachments) {
    const visionCandidates = orderedCandidates.filter((c) => modelSupportsImages(c.providerName, c.model));
    const skippedPrimary = orderedCandidates[0] && !modelSupportsImages(orderedCandidates[0].providerName, orderedCandidates[0].model);
    if (visionCandidates.length === 0) {
      throw new Error(
        `The selected model (${primaryRequestedModel}) does not support image attachments, and no vision-capable AI provider is currently configured. Switch to a Gemini or vision-capable model, or remove the image.`
      );
    }
    if (skippedPrimary) {
      lastFailureReason = `${orderedCandidates[0].providerName} (${orderedCandidates[0].model}) does not support image attachments.`;
    }
    effectiveCandidates = visionCandidates;
  }

  for (let i = 0; i < effectiveCandidates.length; i++) {
    const candidate = effectiveCandidates[i];
    if (options.signal?.aborted) {
      throw new Error('Generation aborted');
    }

    const isFallback = i > 0 || candidate.model !== primaryRequestedModel;

    try {
      options.onStatus?.({
        state: i === 0 && !lastFailureReason ? 'connecting' : 'switching',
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
      : 'All AI provider attempts failed.'
  );
}
