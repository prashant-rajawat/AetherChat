/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { config } from '../../config/env.js';

export function getProviderConfigStatus() {
  const hasGemini = !!config.geminiApiKey;
  const hasGroq = !!process.env.GROQ_API_KEY;
  const hasNvidia = !!process.env.NVIDIA_API_KEY;

  return {
    geminiConfigured: hasGemini,
    geminiModel: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
    geminiFallbackModel: process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite',
    groqConfigured: hasGroq,
    groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
    nvidiaConfigured: hasNvidia,
    nvidiaModel: process.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b',
  };
}
