/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState } from 'react';
import { ArrowUp, Paperclip, Square, Search, Layers, FileText, X } from 'lucide-react';
import { ModelSelector } from './ModelSelector.js';

interface AttachedFile {
  name: string;
  content: string;
}

interface MessageComposerProps {
  value: string;
  onChange: (val: string) => void;
  onSend: (textToSend: string, mode: 'search' | 'research') => void;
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'search' | 'research'>('search');
  const [attachedFile, setAttachedFile] = useState<AttachedFile | null>(null);
  const [attachmentNotice, setAttachmentNotice] = useState<string | null>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [value]);

  const handleSubmit = () => {
    if (isGenerating) return;
    const trimmed = value.trim();
    if (!trimmed && !attachedFile) return;

    let finalPrompt = trimmed;
    if (attachedFile) {
      const fileSnippet = `Attached file (${attachedFile.name}):\n\`\`\`\n${attachedFile.content}\n\`\`\``;
      finalPrompt = trimmed ? `${trimmed}\n\n${fileSnippet}` : fileSnippet;
    }

    setAttachedFile(null);
    setAttachmentNotice(null);
    onSend(finalPrompt, mode);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 100 * 1024) {
      setAttachmentNotice('File exceeds 100KB limit for text attachments.');
      return;
    }

    try {
      const text = await file.text();
      if (text.includes('\0')) {
        setAttachmentNotice('Only UTF-8 text or code files are supported as attachments.');
        return;
      }
      setAttachedFile({
        name: file.name,
        content: text.slice(0, 24000),
      });
      setAttachmentNotice(null);
    } catch {
      setAttachmentNotice('Could not read the selected file.');
    }
  };

  const hasContent = Boolean(value.trim() || attachedFile);

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div className="relative bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#D8D8D0] dark:border-[#2E3137] rounded-2xl shadow-sm hover:border-[#C5C5BC] dark:hover:border-[#3A3E46] focus-within:border-[#0F766E] dark:focus-within:border-[#2DD4BF] transition-colors p-3 sm:p-4">
        {/* Attached File Card */}
        {attachedFile && (
          <div className="mb-2.5 inline-flex items-center space-x-2 px-2.5 py-1.5 rounded-lg bg-[#EFEFEA] dark:bg-[#25282C] border border-[#DEDED6] dark:border-[#32353B] text-xs text-[#1C1D1F] dark:text-[#F2F2EF]">
            <FileText className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
            <span className="truncate max-w-[200px]">{attachedFile.name}</span>
            <button
              type="button"
              onClick={() => setAttachedFile(null)}
              title="Remove attachment"
              aria-label="Remove attachment"
              className="p-0.5 text-[#84878E] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {attachmentNotice && (
          <p className="mb-2 text-[11px] text-rose-600 dark:text-rose-400 px-1">
            {attachmentNotice}
          </p>
        )}

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,.json,.csv,.ts,.tsx,.js,.jsx,.py,.html,.css,.yml,.yaml,.log"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Multiline Textarea */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything..."
          aria-label="Message input"
          className="w-full bg-transparent text-[15px] sm:text-base text-[#1C1D1F] dark:text-[#F2F2EF] placeholder-[#84878E] dark:placeholder-[#72767E] focus:outline-none resize-none max-h-48 px-1 py-1 leading-relaxed"
        />

        {/* Bottom Toolbar */}
        <div className="flex items-center justify-between pt-3 mt-1.5 border-t border-[#EFEFEA] dark:border-[#2A2D32] gap-2">
          {/* Left Controls: Search/Research Mode & Attachment */}
          <div className="flex items-center space-x-1 sm:space-x-1.5">
            <button
              type="button"
              onClick={() => setMode('search')}
              title="Standard concise response mode"
              aria-pressed={mode === 'search'}
              className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mode === 'search'
                  ? 'bg-[#EFEFEA] dark:bg-[#25282C] text-[#0F766E] dark:text-[#2DD4BF]'
                  : 'text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('research')}
              title="Deep structured research response mode"
              aria-pressed={mode === 'research'}
              className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mode === 'research'
                  ? 'bg-[#EFEFEA] dark:bg-[#25282C] text-[#0F766E] dark:text-[#2DD4BF]'
                  : 'text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Research</span>
            </button>

            <div className="h-4 w-px bg-[#E2E2DB] dark:bg-[#2A2D32] mx-0.5" />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isGenerating}
              title="Attach text or code file (max 100KB)"
              aria-label="Attach file"
              className="p-2 rounded-lg text-[#5C5E64] hover:text-[#1C1D1F] dark:text-[#A1A5AC] dark:hover:text-[#F2F2EF] hover:bg-[#EFEFEA] dark:hover:bg-[#25282C] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Paperclip className="h-4 w-4" />
            </button>
          </div>

          {/* Right Controls: Model Selector & Submit/Stop */}
          <div className="flex items-center space-x-2">
            <ModelSelector
              selectedModelId={selectedModel}
              onSelectModel={(newModel) => {
                if (onSelectModel) onSelectModel(newModel);
              }}
              disabled={isGenerating}
            />

            {isGenerating ? (
              <button
                type="button"
                onClick={onStop}
                title="Stop response generation"
                aria-label="Stop generation"
                className="h-9 w-9 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center transition-colors shadow-xs cursor-pointer shrink-0"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!hasContent}
                title="Send message (Enter)"
                aria-label="Send message"
                className={`h-9 w-9 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                  hasContent
                    ? 'bg-[#0F766E] hover:bg-[#0D645D] dark:bg-[#20B2AA] dark:hover:bg-[#2DD4BF] text-white dark:text-[#0B1313] shadow-xs cursor-pointer'
                    : 'bg-[#EAEAE4] dark:bg-[#25282C] text-[#9A9DA4] dark:text-[#555961] cursor-not-allowed'
                }`}
              >
                <ArrowUp className="h-4 w-4 stroke-[2.25]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
