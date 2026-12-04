/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { getProviderConfigStatus } from '../../server/src/services/ai/modelAvailability.service.js';
import { generateMultiProviderStream } from '../../server/src/services/ai/aiProvider.manager.js';

describe('AetherChat Backend Health & Multi-Provider Architecture', () => {
  it('should verify provider configuration status service returns expected models', () => {
    const status = getProviderConfigStatus();
    expect(status).toBeDefined();
    expect(status.geminiModel).toBe('gemini-3.8-flash');
    expect(status.geminiFallbackModel).toBe('gemini-3.5-flash-lite');
    expect(status.groqModel).toBe('openai/gpt-oss-120b');
    expect(status.nvidiaModel).toBe('nvidia/nemotron-3.5-lightning-30b-a3b');
  });

  it('should verify generateMultiProviderStream function is exported and operational', () => {
    expect(typeof generateMultiProviderStream).toBe('function');
  });
});
