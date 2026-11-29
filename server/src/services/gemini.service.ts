/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from '@google/genai';
import { config } from '../config/env.js';

export interface ChatMessageContext {
  role: 'user' | 'model';
  content: string;
}

export async function* streamGeminiResponse(
  modelName: string,
  history: ChatMessageContext[],
  newPrompt: string,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server. Please add your API key in environment variables or AI Studio secrets.');
  }

  const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });
  let model = modelName || process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  if (model.includes('2.5') || model.includes('flash')) {
    model = 'gemini-3.8-flash';
  }

  // Format contents for GoogleGenAI SDK
  const contents = [
    ...history.map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    })),
    {
      role: 'user',
      parts: [{ text: newPrompt }],
    },
  ];

  try {
    const responseStream = await ai.models.generateContentStream({
      model,
      contents,
    });

    for await (const chunk of responseStream) {
      if (signal?.aborted) {
        break;
      }
      const textChunk = chunk.text;
      if (textChunk) {
        yield textChunk;
      }
    }
  } catch (error: any) {
    console.error('Gemini API Streaming Error:', error);
    throw new Error(error.message || 'Failed to generate AI response from Gemini.');
  }
}
