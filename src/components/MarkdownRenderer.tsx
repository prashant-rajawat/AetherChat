/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  // Split content by code fences ```lang ... ```
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-3 leading-relaxed text-sm md:text-base text-neutral-800 dark:text-[#E0E0E0] select-text break-words">
      {parts.map((part, index) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          // It's a code block
          const firstLineBreak = part.indexOf('\n');
          let lang = 'code';
          let codeText = '';

          if (firstLineBreak !== -1) {
            lang = part.slice(3, firstLineBreak).trim() || 'code';
            codeText = part.slice(firstLineBreak + 1, -3);
          } else {
            codeText = part.slice(3, -3);
          }

          return <CodeBlock key={index} code={codeText} language={lang} />;
        }

        // Normal markdown text lines
        return <TextBlock key={index} text={part} />;
      })}
    </div>
  );
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-[#E5E5E8] dark:border-[#333538] bg-neutral-900 text-neutral-100 font-mono text-xs md:text-sm">
      {/* Code Header Bar */}
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-neutral-800/80 dark:bg-[#151618] border-b border-neutral-700/50 dark:border-[#26282B] text-neutral-400 text-xs">
        <span className="font-mono text-[11px] uppercase tracking-wider">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] hover:text-white hover:bg-neutral-700/50 transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-teal-400" />
              <span className="text-teal-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>

      {/* Code Body */}
      <div className="p-3.5 overflow-x-auto bg-neutral-950/90 dark:bg-[#111214]">
        <pre className="text-neutral-200 leading-normal">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}

function TextBlock({ text }: { text: string }) {
  if (!text) return null;

  const lines = text.split('\n');

  return (
    <div className="space-y-2">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }

        // H1
        if (line.startsWith('# ')) {
          return (
            <h1 key={idx} className="text-xl sm:text-2xl font-bold text-neutral-950 dark:text-[#F5F5F5] pt-3 pb-1">
              {formatInline(line.slice(2))}
            </h1>
          );
        }

        // H2
        if (line.startsWith('## ')) {
          return (
            <h2 key={idx} className="text-lg sm:text-xl font-semibold text-neutral-950 dark:text-[#F5F5F5] pt-2 pb-1">
              {formatInline(line.slice(3))}
            </h2>
          );
        }

        // H3
        if (line.startsWith('### ')) {
          return (
            <h3 key={idx} className="text-base font-semibold text-neutral-950 dark:text-[#F5F5F5] pt-1">
              {formatInline(line.slice(4))}
            </h3>
          );
        }

        // Unordered list item
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start space-x-2 pl-2">
              <span className="text-teal-500 select-none mt-1 text-sm">•</span>
              <span className="flex-1">{formatInline(line.slice(2))}</span>
            </div>
          );
        }

        // Numbered list item
        const numMatch = line.match(/^(\d+)\.\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start space-x-2 pl-2">
              <span className="font-mono text-xs text-neutral-500 select-none pt-0.5">{numMatch[1]}.</span>
              <span className="flex-1">{formatInline(numMatch[2])}</span>
            </div>
          );
        }

        // Regular paragraph
        return (
          <p key={idx} className="leading-relaxed">
            {formatInline(line)}
          </p>
        );
      })}
    </div>
  );
}

function formatInline(text: string): React.ReactNode {
  // Parse inline `code` and **bold**
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);

  return tokens.map((token, i) => {
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 mx-0.5 rounded text-xs font-mono bg-neutral-200/80 dark:bg-[#242629] text-teal-700 dark:text-teal-300 border border-neutral-300/50 dark:border-[#333538]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={i} className="font-semibold text-neutral-950 dark:text-[#F5F5F5]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    return token;
  });
}
