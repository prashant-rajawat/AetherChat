/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState } from 'react';
import { ArrowUp, Paperclip, Square, Search, Globe, Sparkles } from 'lucide-react';
import { ModelSelector } from './ModelSelector.js';

interface MessageComposerProps {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  onStop: () => void;
  isGenerating: boolean;
  selectedModel: string;
  onSelectModel?: (model: string) => void;
}

export function MessageComposer({
  value,
  onChange,
  onSend,
  onStop,
  isGenerating,
  selectedModel,
  onSelectModel,
}: MessageComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<'search' | 'research'>('search');

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !isGenerating) {
        onSend();
      }
    }
  };

  const hasContent = Boolean(value.trim());

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-0">
      {/* Outer Composer Container with Perplexity Rounded Style */}
      <div className="relative bg-white dark:bg-[#202124] border border-[#E5E5E8] dark:border-[#333538] rounded-2xl md:rounded-3xl shadow-sm hover:border-neutral-400 dark:hover:border-[#474a4f] focus-within:border-teal-500/70 focus-within:ring-1 focus-within:ring-teal-500/30 transition-all p-3 sm:p-4">
        {/* Multiline Textarea */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything..."
          className="w-full bg-transparent text-sm md:text-base text-neutral-900 dark:text-[#F5F5F5] placeholder-neutral-400 dark:placeholder-[#777777] focus:outline-none resize-none max-h-48 px-1 py-1 leading-relaxed"
        />

        {/* Bottom Toolbar inside the Composer */}
        <div className="flex items-center justify-between pt-3 mt-1 border-t border-neutral-100 dark:border-[#2a2c2f]">
          {/* Left Controls: Search/Research Mode Toggle & Attachment */}
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            <button
              type="button"
              onClick={() => setMode('search')}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                mode === 'search'
                  ? 'bg-neutral-100 dark:bg-[#2a2c2f] text-teal-600 dark:text-[#20B2AA]'
                  : 'text-neutral-500 dark:text-[#777777] hover:text-neutral-800 dark:hover:text-[#A1A1A1]'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('research')}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                mode === 'research'
                  ? 'bg-neutral-100 dark:bg-[#2a2c2f] text-teal-600 dark:text-[#20B2AA]'
                  : 'text-neutral-500 dark:text-[#777777] hover:text-neutral-800 dark:hover:text-[#A1A1A1]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Research</span>
            </button>

            <div className="h-3.5 w-px bg-neutral-200 dark:bg-[#333538] mx-0.5" />

            <button
              type="button"
              title="File attachments"
              aria-label="Attach file"
              className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:text-[#777777] dark:hover:text-[#F5F5F5] hover:bg-neutral-100 dark:hover:bg-[#242629] transition-colors"
            >
              <Paperclip className="h-4 w-4" />
            </button>
          </div>

          {/* Right Controls: Model Selector & Action Button */}
          <div className="flex items-center space-x-2">
            {/* Model Selector Dropdown */}
            <ModelSelector
              selectedModelId={selectedModel}
              onSelectModel={(newModel) => {
                if (onSelectModel) onSelectModel(newModel);
              }}
              disabled={isGenerating}
            />

            {/* Submit or Stop Button */}
            {isGenerating ? (
              <button
                type="button"
                onClick={onStop}
                title="Stop response generation"
                aria-label="Stop generation"
                className="h-8 w-8 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center transition-colors shadow-xs"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSend}
                disabled={!hasContent}
                title="Send inquiry"
                aria-label="Send message"
                className={`h-8 w-8 rounded-full flex items-center justify-center transition-all ${
                  hasContent
                    ? 'bg-[#20B2AA] hover:bg-[#2dd4bf] text-black shadow-xs cursor-pointer hover:scale-105 active:scale-95'
                    : 'bg-neutral-200 dark:bg-[#2a2c2f] text-neutral-400 dark:text-[#555555] cursor-not-allowed'
                }`}
              >
                <ArrowUp className="h-4 w-4 stroke-[2.5]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
