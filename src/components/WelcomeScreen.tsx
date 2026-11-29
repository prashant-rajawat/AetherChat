/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sparkles, Code, Compass, Lightbulb, MessageSquareCode } from 'lucide-react';

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string) => void;
}

export function WelcomeScreen({ onSelectPrompt }: WelcomeScreenProps) {
  const suggestions = [
    {
      icon: <Code className="h-4 w-4 text-indigo-500" />,
      title: 'Analyze React Architecture',
      prompt: 'Review and suggest best practices for a scalable React 19 component architecture.',
    },
    {
      icon: <Lightbulb className="h-4 w-4 text-amber-500" />,
      title: 'Brainstorm Product Features',
      prompt: 'Suggest 5 innovative features for an AI-powered productivity assistant.',
    },
    {
      icon: <Compass className="h-4 w-4 text-emerald-500" />,
      title: 'Explain TypeScript Generics',
      prompt: 'Explain advanced TypeScript generics with clear, practical code examples.',
    },
    {
      icon: <MessageSquareCode className="h-4 w-4 text-purple-500" />,
      title: 'Write Express API Endpoint',
      prompt: 'Write a secure Express.js endpoint with TypeScript, Zod validation, and error handling.',
    },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 max-w-3xl mx-auto text-center space-y-8 animate-fadeIn">
      <div className="space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-medium">
          <Sparkles className="h-3.5 w-3.5" />
          <span>AetherChat Intelligent Assistant</span>
        </div>
        <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          How can I assist you today?
        </h2>
        <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
          Explore complex problems, write clean code, or brainstorm ideas with state-of-the-art AI assistance.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl">
        {suggestions.map((item, idx) => (
          <button
            key={idx}
            onClick={() => onSelectPrompt(item.prompt)}
            className="flex items-start space-x-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 hover:shadow-lg transition-all text-left group"
          >
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 shrink-0 group-hover:scale-110 transition-transform">
              {item.icon}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                {item.title}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{item.prompt}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
