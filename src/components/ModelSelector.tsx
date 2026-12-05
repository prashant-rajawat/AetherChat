/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Cpu, Check, ChevronDown } from 'lucide-react';

export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  badge?: string;
  description: string;
}

export const AVAILABLE_MODELS: ModelOption[] = [
  {
    id: 'gemini-3.8-flash',
    name: 'Gemini 3.8 Flash',
    provider: 'Google',
    badge: 'Primary',
    description: 'Balanced multimodal reasoning & low latency',
  },
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash Lite',
    provider: 'Google',
    badge: 'Fast',
    description: 'Lightweight rapid response candidate',
  },
  {
    id: 'openai/gpt-oss-120b',
    name: 'Groq GPT-OSS 120B',
    provider: 'Groq',
    badge: 'High Speed',
    description: 'Ultra-fast open weights inference via LPU',
  },
  {
    id: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    name: 'NVIDIA Nemotron 30B',
    provider: 'NVIDIA NIM',
    badge: 'Reasoning',
    description: 'Optimized enterprise conversational model',
  },
];

export function getModelDisplayInfo(modelId?: string): { id: string; name: string; provider: string } {
  const cleanId = modelId?.trim() || 'gemini-3.8-flash';
  const found = AVAILABLE_MODELS.find((m) => m.id === cleanId);
  if (found) {
    return { id: found.id, name: found.name, provider: found.provider };
  }
  if (cleanId.startsWith('gemini')) {
    return { id: cleanId, name: cleanId, provider: 'Google' };
  }
  if (cleanId.startsWith('openai/') || cleanId.includes('groq')) {
    return { id: cleanId, name: cleanId, provider: 'Groq' };
  }
  if (cleanId.startsWith('nvidia/')) {
    return { id: cleanId, name: cleanId, provider: 'NVIDIA NIM' };
  }
  return { id: cleanId, name: cleanId, provider: 'AI Provider' };
}

interface ModelSelectorProps {
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  disabled?: boolean;
}

export function ModelSelector({
  selectedModelId,
  onSelectModel,
  disabled = false,
}: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentModel =
    AVAILABLE_MODELS.find((m) => m.id === selectedModelId) || AVAILABLE_MODELS[0];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-[#F7F7F4] dark:bg-[#161719] border border-[#E2E2DB] dark:border-[#2A2D32] hover:border-[#0F766E]/50 dark:hover:border-[#2DD4BF]/50 text-[#1C1D1F] dark:text-[#F2F2EF] text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
      >
        <Cpu className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
        <span className="truncate max-w-[120px] sm:max-w-none">{currentModel.name}</span>
        <ChevronDown
          className={`h-3 w-3 text-[#84878E] transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Select AI Model"
          className="absolute bottom-full right-0 sm:right-auto sm:left-0 mb-2 w-72 sm:w-80 bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] rounded-xl shadow-lg p-2 z-50 animate-fadeIn text-[#1C1D1F] dark:text-[#F2F2EF]"
        >
          <div className="px-2.5 py-1.5 flex items-center justify-between border-b border-[#E2E2DB] dark:border-[#2A2D32] mb-1">
            <span className="text-xs font-semibold">Select AI Model</span>
            <span className="text-[11px] text-[#84878E]">Multi-Provider</span>
          </div>

          <div className="space-y-1">
            {AVAILABLE_MODELS.map((model) => {
              const isSelected = model.id === currentModel.id;
              return (
                <button
                  key={model.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelectModel(model.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-start justify-between p-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EFEFEA] dark:bg-[#25282C] text-[#1C1D1F] dark:text-[#F2F2EF]'
                      : 'hover:bg-[#F7F7F4] dark:hover:bg-[#191B1E] text-[#5C5E64] dark:text-[#A1A5AC]'
                  }`}
                >
                  <div className="flex items-start space-x-2.5 min-w-0 pr-2">
                    <div className="pt-0.5 shrink-0">
                      {isSelected ? (
                        <div className="h-4 w-4 rounded-full bg-[#0F766E] dark:bg-[#20B2AA] text-white dark:text-[#0B1313] flex items-center justify-center">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="h-4 w-4 rounded-full border border-[#D0D0C8] dark:border-[#373B42]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#1C1D1F] dark:text-[#F2F2EF] truncate">
                        {model.name}
                      </p>
                      <p className="text-[11px] text-[#5C5E64] dark:text-[#A1A5AC] line-clamp-1 mt-0.5">
                        {model.description}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] text-[#84878E] dark:text-[#72767E] shrink-0 pt-0.5">
                    {model.provider}
                    {model.badge ? ` · ${model.badge}` : ''}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-2 px-2 border-t border-[#E2E2DB] dark:border-[#2A2D32]">
            <p className="text-[10px] text-[#84878E] text-center">
              Automatic failover across Google, Groq, and NVIDIA NIM
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
