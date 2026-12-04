/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sparkles, Code2, Search, Lightbulb, Terminal, ArrowRight, ShieldCheck } from 'lucide-react';
import { MessageComposer } from './MessageComposer.js';

interface WelcomeScreenProps {
  composerText: string;
  setComposerText: (text: string) => void;
  onSendMessage: (text: string) => void;
  onStopGeneration: () => void;
  isGenerating: boolean;
  selectedModel: string;
  onSelectModel: (model: string) => void;
}

export function WelcomeScreen({
  composerText,
  setComposerText,
  onSendMessage,
  onStopGeneration,
  isGenerating,
  selectedModel,
  onSelectModel,
}: WelcomeScreenProps) {
  const quickTopics = [
    {
      label: 'Architecture',
      icon: <Code2 className="h-3.5 w-3.5 text-[#20B2AA]" />,
      prompt: 'Review best practices for scalable TypeScript and full-stack AI platform architecture.',
    },
    {
      label: 'Research',
      icon: <Search className="h-3.5 w-3.5 text-[#20B2AA]" />,
      prompt: 'Explain multi-provider AI failover with exponential backoff and jitter.',
    },
    {
      label: 'Express API',
      icon: <Terminal className="h-3.5 w-3.5 text-[#20B2AA]" />,
      prompt: 'Write a secure Express TypeScript endpoint with validation and error handling.',
    },
    {
      label: 'Brainstorm',
      icon: <Lightbulb className="h-3.5 w-3.5 text-[#20B2AA]" />,
      prompt: 'Suggest 5 innovative productivity features for an enterprise AI workspace.',
    },
  ];

  return (
    <div className="flex-1 flex flex-col justify-between items-center px-4 py-8 max-w-4xl w-full mx-auto animate-fadeIn min-h-0 select-none">
      {/* Top Spacer */}
      <div className="hidden sm:block h-8" />

      {/* Center Section: Heading, Composer, and Quick Topic Pills */}
      <div className="w-full flex flex-col items-center space-y-6 my-auto">
        {/* Brand Icon and Heading (Perplexity Style) */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center h-10 w-10 rounded-xl bg-teal-500/10 border border-teal-500/30 text-[#20B2AA] mb-1">
            <Sparkles className="h-5 w-5" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-neutral-900 dark:text-[#F5F5F5] font-sans">
            What do you want to know?
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-[#A1A1A1] max-w-md mx-auto">
            Intelligent inquiry with multi-provider failover across Gemini, Groq, and NVIDIA NIM.
          </p>
        </div>

        {/* Center Composer Box */}
        <div className="w-full">
          <MessageComposer
            value={composerText}
            onChange={setComposerText}
            onSend={() => onSendMessage(composerText)}
            onStop={onStopGeneration}
            isGenerating={isGenerating}
            selectedModel={selectedModel}
            onSelectModel={onSelectModel}
          />
        </div>

        {/* Topic Suggestion Pills (like Perplexity below the search box) */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1 max-w-2xl px-2">
          {quickTopics.map((topic, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setComposerText(topic.prompt);
              }}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-neutral-100 dark:bg-[#202124] border border-neutral-200 dark:border-[#333538] hover:border-teal-500/50 hover:bg-neutral-200/60 dark:hover:bg-[#242629] text-xs font-medium text-neutral-700 dark:text-[#A1A1A1] hover:text-neutral-950 dark:hover:text-[#F5F5F5] transition-all cursor-pointer"
            >
              {topic.icon}
              <span>{topic.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Quiet Footer Links (Perplexity Style) */}
      <footer className="w-full pt-8 pb-2 text-center border-t border-transparent dark:border-[#26282B]/40">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-neutral-500 dark:text-[#777777]">
          <span>AetherChat Pro</span>
          <span>·</span>
          <span>Multi-Provider AI</span>
          <span>·</span>
          <span>SQLite Persistence</span>
          <span>·</span>
          <span className="flex items-center space-x-1 text-teal-600 dark:text-[#20B2AA]">
            <ShieldCheck className="h-3 w-3" />
            <span>Secure Enterprise Session</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
