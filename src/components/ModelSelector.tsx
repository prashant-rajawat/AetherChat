/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Cpu, Check, ChevronDown, Sparkles, Zap, ShieldAlert } from 'lucide-react';

export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  badge?: string;
  badgeColor?: string;
  description: string;
}

export const AVAILABLE_MODELS: ModelOption[] = [
  {
    id: 'gemini-3.8-flash',
    name: 'Gemini 3.8 Flash',
    provider: 'Google',
    badge: 'Primary',
    badgeColor: 'text-teal-400 border-teal-500/30 bg-teal-500/10',
    description: 'Next-gen multimodal reasoning & low latency',
  },
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash Lite',
    provider: 'Google',
    badge: 'Fallback',
    badgeColor: 'text-neutral-400 border-neutral-700 bg-neutral-800',
    description: 'Lightweight, rapid response candidate',
  },
  {
    id: 'openai/gpt-oss-120b',
    name: 'Groq GPT-OSS 120B',
    provider: 'Groq',
    badge: 'High Speed',
    badgeColor: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
    description: 'Ultra-fast open weights inference via LPU',
  },
  {
    id: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    name: 'NVIDIA Nemotron 30B',
    provider: 'NVIDIA NIM',
    badge: 'Reasoning',
    badgeColor: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
    description: 'Optimized enterprise conversational model',
  },
];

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
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-neutral-200/60 dark:bg-[#202124] border border-neutral-300 dark:border-[#333538] hover:border-teal-500/50 text-neutral-800 dark:text-[#F5F5F5] text-xs font-medium transition-colors disabled:opacity-50"
      >
        <Cpu className="h-3.5 w-3.5 text-[#20B2AA]" />
        <span className="truncate max-w-[130px] sm:max-w-none">{currentModel.name}</span>
        <ChevronDown
          className={`h-3 w-3 text-neutral-400 dark:text-[#777777] transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Floating Popover (Perplexity Style) */}
      {isOpen && (
        <div className="absolute bottom-full right-0 sm:right-auto sm:left-0 mb-2 w-72 sm:w-80 bg-white dark:bg-[#1E2022] border border-[#E5E5E8] dark:border-[#333538] rounded-xl shadow-2xl p-2 z-50 animate-fadeIn text-neutral-900 dark:text-[#F5F5F5]">
          <div className="px-2.5 py-1.5 flex items-center justify-between border-b border-[#E5E5E8] dark:border-[#333538]/60 mb-1">
            <div className="flex items-center space-x-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#20B2AA]" />
              <span className="text-xs font-semibold">Select AI Model</span>
            </div>
            <span className="text-[10px] font-mono text-neutral-500 dark:text-[#777777]">
              Multi-Provider
            </span>
          </div>

          <div className="space-y-1">
            {AVAILABLE_MODELS.map((model) => {
              const isSelected = model.id === currentModel.id;
              return (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => {
                    onSelectModel(model.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-start justify-between p-2 rounded-lg text-left transition-colors ${
                    isSelected
                      ? 'bg-neutral-100 dark:bg-[#242629] text-neutral-950 dark:text-[#F5F5F5]'
                      : 'hover:bg-neutral-50 dark:hover:bg-[#202124] text-neutral-700 dark:text-[#A1A1A1]'
                  }`}
                >
                  <div className="flex items-start space-x-2.5 min-w-0 pr-2">
                    <div className="pt-0.5">
                      {isSelected ? (
                        <div className="h-4 w-4 rounded-full bg-[#20B2AA] text-black flex items-center justify-center shrink-0">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="h-4 w-4 rounded-full border border-neutral-300 dark:border-[#333538] shrink-0" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-medium text-neutral-900 dark:text-[#F5F5F5] truncate">
                          {model.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-500 dark:text-[#777777] line-clamp-1">
                        {model.description}
                      </p>
                    </div>
                  </div>

                  {model.badge && (
                    <span
                      className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border shrink-0 ${
                        model.badgeColor || 'border-neutral-700 text-neutral-400'
                      }`}
                    >
                      {model.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-1.5 px-2 border-t border-[#E5E5E8] dark:border-[#333538]/60">
            <p className="text-[10px] text-neutral-500 dark:text-[#777777] text-center">
              Failover: Gemini → Gemini Lite → Groq → NVIDIA
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
