/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GeminiProvider } from './gemini.provider.js';
import { GroqProvider } from './groq.provider.js';
import { NvidiaProvider } from './nvidia.provider.js';
import { AIProviderOptions, AIExecutionResult } from './aiProvider.types.js';
import { getProviderConfigStatus } from './modelAvailability.service.js';

const geminiProvider = new GeminiProvider();
const groqProvider = new GroqProvider();
const nvidiaProvider = new NvidiaProvider();

export async function generateMultiProviderStream(options: AIProviderOptions): Promise<AIExecutionResult> {
  const status = getProviderConfigStatus();
  const errors: string[] = [];

  // 1. Try Primary Gemini Model
  if (geminiProvider.isConfigured()) {
    const primaryModel = status.geminiModel;
    try {
      console.log(`🤖 Attempting generation with primary Gemini model: ${primaryModel}`);
      const stream = await geminiProvider.generateStream({ ...options, model: primaryModel });
      return {
        stream,
        providerName: 'Gemini',
        modelUsed: primaryModel,
      };
    } catch (error: any) {
      console.warn(`⚠️ Primary Gemini model (${primaryModel}) failed:`, error.message);
      errors.push(`Gemini (${primaryModel}): ${error.message}`);
    }

    // 2. Try Secondary/Fallback Gemini Model
    const fallbackModel = status.geminiFallbackModel;
    if (fallbackModel && fallbackModel !== primaryModel) {
      try {
        console.log(`🤖 Attempting generation with fallback Gemini model: ${fallbackModel}`);
        const stream = await geminiProvider.generateStream({ ...options, model: fallbackModel });
        return {
          stream,
          providerName: 'Gemini (Fallback)',
          modelUsed: fallbackModel,
        };
      } catch (error: any) {
        console.warn(`⚠️ Fallback Gemini model (${fallbackModel}) failed:`, error.message);
        errors.push(`Gemini Fallback (${fallbackModel}): ${error.message}`);
      }
    }
  }

  // 3. Try Groq Provider if configured
  if (groqProvider.isConfigured()) {
    const groqModel = status.groqModel;
    try {
      console.log(`🤖 Attempting generation with Groq model: ${groqModel}`);
      const stream = await groqProvider.generateStream({ ...options, model: groqModel });
      return {
        stream,
        providerName: 'Groq',
        modelUsed: groqModel,
      };
    } catch (error: any) {
      console.warn(`⚠️ Groq provider (${groqModel}) failed:`, error.message);
      errors.push(`Groq (${groqModel}): ${error.message}`);
    }
  }

  // 4. Try NVIDIA NIM Provider if configured
  if (nvidiaProvider.isConfigured()) {
    const nvidiaModel = status.nvidiaModel;
    try {
      console.log(`🤖 Attempting generation with NVIDIA NIM model: ${nvidiaModel}`);
      const stream = await nvidiaProvider.generateStream({ ...options, model: nvidiaModel });
      return {
        stream,
        providerName: 'NVIDIA NIM',
        modelUsed: nvidiaModel,
      };
    } catch (error: any) {
      console.warn(`⚠️ NVIDIA NIM provider (${nvidiaModel}) failed:`, error.message);
      errors.push(`NVIDIA NIM (${nvidiaModel}): ${error.message}`);
    }
  }

  // All providers failed or unconfigured
  throw new Error(
    errors.length > 0
      ? `AI services are temporarily unavailable or busy. Details: ${errors.join(' | ')}`
      : 'No AI providers are configured. Please set GEMINI_API_KEY, GROQ_API_KEY, or NVIDIA_API_KEY.'
  );
}
