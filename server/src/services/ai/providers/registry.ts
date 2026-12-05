/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { IAIProvider } from '../aiProvider.types.js';
import { GeminiProvider } from '../gemini.provider.js';
import { OpenAICompatibleProvider } from './openaiCompatible.provider.js';

export interface ProviderCatalogEntry {
  providerId: string;
  providerName: string;
  defaultBaseUrl: string;
  isCustomUrlAllowed: boolean;
  models: Array<{ id: string; name: string; description: string }>;
  lastVerifiedDate: string;
}

export const PROVIDER_CATALOG: ProviderCatalogEntry[] = [
  {
    providerId: 'gemini',
    providerName: 'Google Gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    isCustomUrlAllowed: false,
    models: [
      { id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash', description: 'Primary lightning-fast Google multimodal model' },
      { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash Lite', description: 'Lightweight efficient backup model' },
      { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', description: 'Deep reasoning and complex synthesis model' },
    ],
    lastVerifiedDate: '2026-12-05',
  },
  {
    providerId: 'groq',
    providerName: 'Groq',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    isCustomUrlAllowed: false,
    models: [
      { id: 'openai/gpt-oss-120b', name: 'Groq GPT-OSS 120B', description: 'High-performance open-weight model hosted on LPU' },
      { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B Versatile', description: 'Meta Llama 3.3 versatile inference model' },
      { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B Groq', description: 'Mixture of experts fast inference model' },
    ],
    lastVerifiedDate: '2026-12-05',
  },
  {
    providerId: 'nvidia',
    providerName: 'NVIDIA NIM',
    defaultBaseUrl: 'https://integrate.api.nvidia.com/v1',
    isCustomUrlAllowed: false,
    models: [
      { id: 'nvidia/nemotron-3.5-lightning-30b-a3b', name: 'NVIDIA Nemotron 30B', description: 'Optimized high-speed enterprise model' },
      { id: 'meta/llama-3.1-405b-instruct', name: 'Llama 3.1 405B Instruct', description: 'Massive frontier open model' },
    ],
    lastVerifiedDate: '2026-12-05',
  },
  {
    providerId: 'openrouter',
    providerName: 'OpenRouter',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    isCustomUrlAllowed: true,
    models: [
      { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', description: 'Anthropic frontier coding and reasoning' },
      { id: 'openai/gpt-4o', name: 'GPT-4o', description: 'OpenAI high intelligence multimodal model' },
      { id: 'deepseek/deepseek-chat', name: 'DeepSeek V3', description: 'DeepSeek high efficiency reasoning model' },
    ],
    lastVerifiedDate: '2026-12-05',
  },
  {
    providerId: 'grok',
    providerName: 'xAI Grok',
    defaultBaseUrl: 'https://api.x.ai/v1',
    isCustomUrlAllowed: true,
    models: [
      { id: 'grok-2', name: 'Grok 2', description: 'xAI advanced conversational model' },
      { id: 'grok-2-mini', name: 'Grok 2 Mini', description: 'Fast lightweight xAI model' },
    ],
    lastVerifiedDate: '2026-12-05',
  },
  {
    providerId: 'mistral',
    providerName: 'Mistral AI',
    defaultBaseUrl: 'https://api.mistral.ai/v1',
    isCustomUrlAllowed: true,
    models: [
      { id: 'mistral-large-latest', name: 'Mistral Large', description: 'Mistral flagship frontier model' },
      { id: 'mistral-medium-latest', name: 'Mistral Medium', description: 'Balanced performance and speed' },
      { id: 'codestral-latest', name: 'Codestral', description: 'Specialized code generation model' },
    ],
    lastVerifiedDate: '2026-12-05',
  },
  {
    providerId: 'freellm',
    providerName: 'FreeLLMAPI',
    defaultBaseUrl: 'https://freellmapi.com/v1',
    isCustomUrlAllowed: true,
    models: [
      { id: 'freellm-chat', name: 'FreeLLM Chat', description: 'Standard open chat endpoint' },
      { id: 'freellm-instruct', name: 'FreeLLM Instruct', description: 'Instruction-tuned assistant model' },
    ],
    lastVerifiedDate: '2026-12-05',
  },
  {
    providerId: 'custom',
    providerName: 'Custom OpenAI-Compatible',
    defaultBaseUrl: 'https://api.openai.com/v1',
    isCustomUrlAllowed: true,
    models: [
      { id: 'gpt-4o', name: 'GPT-4o', description: 'OpenAI GPT-4o' },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini', description: 'OpenAI GPT-4o Mini' },
      { id: 'custom-model', name: 'Custom Model ID', description: 'Specify any compatible model identifier' },
    ],
    lastVerifiedDate: '2026-12-05',
  },
];

export function createProviderInstance(
  providerId: string,
  apiKey: string,
  baseUrl?: string,
  defaultModel?: string
): IAIProvider {
  const catalogEntry = PROVIDER_CATALOG.find((c) => c.providerId === providerId);
  const resolvedBaseUrl = baseUrl || catalogEntry?.defaultBaseUrl || 'https://api.openai.com/v1';
  const resolvedModel = defaultModel || catalogEntry?.models[0]?.id || 'gpt-4o';
  const resolvedName = catalogEntry?.providerName || providerId;

  if (providerId === 'gemini') {
    return new GeminiProvider(); // Note: if user-specific key is needed, we can pass or override in runtime
  }

  return new OpenAICompatibleProvider(resolvedName, apiKey, resolvedBaseUrl, resolvedModel);
}
