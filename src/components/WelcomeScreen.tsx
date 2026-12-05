/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Code2, Search, Terminal, Lightbulb, ArrowUpRight } from 'lucide-react';
import { MessageComposer } from './MessageComposer.js';
import { BrandLogo } from './BrandLogo.js';
import { AttachmentMetadata, ComposerAttachment } from '../types/index.js';

interface WelcomeScreenProps {
  composerText: string;
  setComposerText: (text: string) => void;
  onSendMessage: (
    text: string,
    mode?: 'search' | 'research',
    attachments?: AttachmentMetadata[]
  ) => void;
  onStopGeneration: () => void;
  isGenerating: boolean;
  selectedModel: string;
  onSelectModel: (model: string) => void;
  conversationId?: number | null;
  attachments?: ComposerAttachment[];
  attachmentNotice?: string | null;
  onClearAttachmentNotice?: () => void;
  onAddFiles?: (files: FileList | File[]) => void;
  onRetryAttachment?: (localId: string) => void;
  onRemoveAttachment?: (localId: string) => void;
  onConsumeAttachments?: () => AttachmentMetadata[];
  isWorkspaceDragActive?: boolean;
  workspaceManagesDrop?: boolean;
}

export function WelcomeScreen({
  composerText,
  setComposerText,
  onSendMessage,
  onStopGeneration,
  isGenerating,
  selectedModel,
  onSelectModel,
  conversationId = null,
  attachments,
  attachmentNotice,
  onClearAttachmentNotice,
  onAddFiles,
  onRetryAttachment,
  onRemoveAttachment,
  onConsumeAttachments,
  isWorkspaceDragActive = false,
  workspaceManagesDrop = false,
}: WelcomeScreenProps) {
  const quickTopics = [
    {
      label: 'System architecture',
      description: 'Compare trade-offs and scalable TypeScript patterns',
      icon: <Code2 className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />,
      prompt: 'Review best practices for scalable TypeScript and full-stack AI platform architecture.',
    },
    {
      label: 'Provider reliability',
      description: 'Explore exponential backoff and multi-model routing',
      icon: <Search className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />,
      prompt: 'Explain multi-provider AI failover with exponential backoff and jitter.',
    },
    {
      label: 'API endpoint design',
      description: 'Draft a validated Express TypeScript handler',
      icon: <Terminal className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />,
      prompt: 'Write a secure Express TypeScript endpoint with validation and error handling.',
    },
    {
      label: 'Product ideation',
      description: 'Brainstorm thoughtful workspace workflows',
      icon: <Lightbulb className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />,
      prompt: 'Suggest 5 thoughtful productivity workflows for a multi-model AI workspace.',
    },
  ];

  return (
    <div className="flex-1 flex flex-col justify-between items-center px-4 sm:px-6 py-8 max-w-3xl w-full mx-auto animate-fadeIn min-h-0">
      {/* Top Breathing Spacer */}
      <div className="hidden sm:block h-6" />

      {/* Center Editorial Greeting, Composer & Subtle Starter Prompts */}
      <div className="w-full flex flex-col items-center space-y-6 my-auto">
        <div className="text-center space-y-3 select-none">
          <div className="flex justify-center">
            <BrandLogo size="lg" showWordmark={false} />
          </div>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#1C1D1F] dark:text-[#F2F2EF] font-sans">
            What do you want to know?
          </h1>
          <p className="text-xs sm:text-sm text-[#5C5E64] dark:text-[#A1A5AC] max-w-md mx-auto leading-relaxed">
            Bring questions, documents, images, and code together in one calm workspace.
          </p>
        </div>

        <div className="w-full">
          <MessageComposer
            value={composerText}
            onChange={setComposerText}
            onSend={(text, mode, sentAtts) => onSendMessage(text, mode, sentAtts)}
            onStop={onStopGeneration}
            isGenerating={isGenerating}
            selectedModel={selectedModel}
            onSelectModel={onSelectModel}
            conversationId={conversationId}
            attachments={attachments}
            attachmentNotice={attachmentNotice}
            onClearAttachmentNotice={onClearAttachmentNotice}
            onAddFiles={onAddFiles}
            onRetryAttachment={onRetryAttachment}
            onRemoveAttachment={onRemoveAttachment}
            onConsumeAttachments={onConsumeAttachments}
            isWorkspaceDragActive={isWorkspaceDragActive}
            workspaceManagesDrop={workspaceManagesDrop}
          />
        </div>

        {/* Clean Uncluttered Starter Suggestions */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {quickTopics.map((topic, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setComposerText(topic.prompt)}
              className="group flex items-start justify-between gap-2 p-3 rounded-xl bg-[#FFFFFF]/80 dark:bg-[#1E2023]/75 border border-[#E2E2DB] dark:border-[#2A2D32] hover:border-[#0F766E]/45 dark:hover:border-[#2DD4BF]/40 hover:bg-[#FFFFFF] dark:hover:bg-[#1E2023] text-left transition-all cursor-pointer"
            >
              <div className="flex items-start space-x-2.5 min-w-0">
                <span className="mt-0.5 shrink-0">{topic.icon}</span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#1C1D1F] dark:text-[#F2F2EF]">
                    {topic.label}
                  </p>
                  <p className="text-[11px] text-[#5C5E64] dark:text-[#A1A5AC] line-clamp-1 mt-0.5">
                    {topic.description}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#84878E] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] shrink-0 mt-0.5 transition-colors" />
            </button>
          ))}
        </div>
      </div>

      {/* Quiet Unboxed Footer */}
      <footer className="w-full pt-8 pb-1 text-center select-none">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[#84878E] dark:text-[#72767E]">
          <span>AetherChat</span>
          <span aria-hidden="true">·</span>
          <span>Multi-Model Synthesis</span>
          <span aria-hidden="true">·</span>
          <span>Private Workspace</span>
        </div>
      </footer>
    </div>
  );
}
