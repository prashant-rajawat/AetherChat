/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { PanelLeftOpen, Menu, Copy, Check, AlertCircle, X, ChevronDown, UploadCloud } from 'lucide-react';
import { AttachmentMetadata, Conversation, Message, ProviderStatusInfo } from '../types/index.js';
import { WelcomeScreen } from './WelcomeScreen.js';
import { MessageList } from './MessageList.js';
import { MessageComposer } from './MessageComposer.js';
import { getModelDisplayInfo } from './ModelSelector.js';
import { BrandMark } from './BrandLogo.js';
import { fetchProviderStatusApi } from '../services/chatService.js';
import { copyToClipboard, formatConversationForCopy } from '../utils/clipboard.js';
import { useAttachments } from '../hooks/useAttachments.js';

interface ChatWorkspaceProps {
  session: Conversation | null;
  messages: Message[];
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onOpenMobileNav: () => void;
  composerText: string;
  setComposerText: (text: string) => void;
  onSendMessage: (
    text: string,
    mode?: 'search' | 'research',
    attachments?: AttachmentMetadata[]
  ) => void;
  onRegenerate?: (messageId?: number) => void;
  onRetry?: () => void;
  onStopGeneration: () => void;
  isGenerating: boolean;
  providerStatusInfo?: ProviderStatusInfo;
  errorMsg: string | null;
  onClearError?: () => void;
  actionNotice?: string | null;
  selectedModel: string;
  onSelectModel: (model: string) => void;
}

function hasFileTransfer(dataTransfer?: DataTransfer | null): boolean {
  if (!dataTransfer) return false;
  if (dataTransfer.files && dataTransfer.files.length > 0) return true;
  if (!dataTransfer.types) return false;
  return Array.from(dataTransfer.types).includes('Files');
}

export function ChatWorkspace({
  session,
  messages,
  isSidebarOpen,
  onToggleSidebar,
  onOpenMobileNav,
  composerText,
  setComposerText,
  onSendMessage,
  onRegenerate,
  onRetry,
  onStopGeneration,
  isGenerating,
  providerStatusInfo,
  errorMsg,
  onClearError,
  actionNotice,
  selectedModel,
  onSelectModel,
}: ChatWorkspaceProps) {
  const [providerConfig, setProviderConfig] = useState<any>(null);
  const [copyConvStatus, setCopyConvStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [showStatusDetails, setShowStatusDetails] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);
  const statusContainerRef = useRef<HTMLDivElement>(null);
  const dragCounterRef = useRef(0);
  const prevSessionIdRef = useRef<number | null>(session?.id ?? null);

  const attachmentState = useAttachments(session?.id ?? null);

  const hasMessages = messages.length > 0;
  const sessionTitle = session?.title || 'New Chat';
  const sessionModel = session?.aiModel || selectedModel || 'gemini-3.8-flash';
  const selectedDisplay = getModelDisplayInfo(sessionModel);

  useEffect(() => {
    fetchProviderStatusApi().then((status) => {
      if (status) setProviderConfig(status);
    });
  }, []);

  // Clear pending unsent attachments when switching to a different conversation
  useEffect(() => {
    const currentId = session?.id ?? null;
    if (prevSessionIdRef.current !== currentId) {
      prevSessionIdRef.current = currentId;
      attachmentState.clearPendingAttachments(true);
    }
  }, [session?.id, attachmentState.clearPendingAttachments]);

  // Prevent browser default file-open behavior outside workspace & reset stuck drag state
  useEffect(() => {
    const preventWindowDragDrop = (e: DragEvent) => {
      if (hasFileTransfer(e.dataTransfer)) {
        e.preventDefault();
      }
    };
    const resetDragState = () => {
      dragCounterRef.current = 0;
      setIsDragActive(false);
    };
    window.addEventListener('dragover', preventWindowDragDrop);
    window.addEventListener('drop', preventWindowDragDrop);
    window.addEventListener('drop', resetDragState);
    window.addEventListener('dragend', resetDragState);
    return () => {
      window.removeEventListener('dragover', preventWindowDragDrop);
      window.removeEventListener('drop', preventWindowDragDrop);
      window.removeEventListener('drop', resetDragState);
      window.removeEventListener('dragend', resetDragState);
    };
  }, []);

  useEffect(() => {
    if (!showStatusDetails) return;
    const handleOutside = (event: MouseEvent) => {
      if (statusContainerRef.current && !statusContainerRef.current.contains(event.target as Node)) {
        setShowStatusDetails(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowStatusDetails(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showStatusDetails]);

  const handleWorkspaceDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    if (!hasFileTransfer(e.dataTransfer) || isGenerating) return;
    e.preventDefault();
    dragCounterRef.current += 1;
    setIsDragActive(true);
  };

  const handleWorkspaceDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!hasFileTransfer(e.dataTransfer)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = isGenerating ? 'none' : 'copy';
  };

  const handleWorkspaceDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!hasFileTransfer(e.dataTransfer) && dragCounterRef.current === 0) return;
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDragActive(false);
    }
  };

  const handleWorkspaceDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDragActive(false);

    if (isGenerating) return;
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      await attachmentState.addFiles(files);
    }
  };

  const resolvedIndicator: ProviderStatusInfo = providerStatusInfo || {
    state: errorMsg ? 'error' : isGenerating ? 'generating' : 'ready',
    requestedModel: sessionModel,
    activeProvider: selectedDisplay.provider,
    activeModel: sessionModel,
  };

  const activeModelId = resolvedIndicator.activeModel || sessionModel;
  const activeDisplay = getModelDisplayInfo(activeModelId);
  const activeProviderLabel = resolvedIndicator.activeProvider || activeDisplay.provider;
  const unconfigured =
    providerConfig &&
    !providerConfig.geminiConfigured &&
    !providerConfig.groqConfigured &&
    !providerConfig.nvidiaConfigured;

  const getStatusPresentation = (): {
    dotClass: string;
    label: string;
    fullTitle: string;
  } => {
    switch (resolvedIndicator.state) {
      case 'connecting':
        return {
          dotClass: 'bg-[#0F766E] dark:bg-[#2DD4BF] animate-pulse',
          label: 'Connecting',
          fullTitle: `Connecting · ${activeProviderLabel} · ${activeDisplay.name}`,
        };
      case 'switching':
        return {
          dotClass: 'bg-amber-500 animate-pulse',
          label: `Switching to ${activeProviderLabel}`,
          fullTitle: `Switching Provider · ${activeProviderLabel} · ${activeModelId}`,
        };
      case 'generating':
        return {
          dotClass: 'bg-[#0F766E] dark:bg-[#2DD4BF] animate-pulse',
          label: 'Generating',
          fullTitle: `Generating · ${activeProviderLabel} · ${activeDisplay.name}`,
        };
      case 'fallback':
        return {
          dotClass: 'bg-amber-500',
          label: `Fallback · ${activeDisplay.name}`,
          fullTitle: `Fallback Active · ${activeProviderLabel} · ${activeModelId}`,
        };
      case 'error':
        return {
          dotClass: 'bg-rose-500',
          label: 'Connection issue',
          fullTitle: resolvedIndicator.reason || 'Generation failed',
        };
      case 'ready':
      default: {
        if (unconfigured) {
          return {
            dotClass: 'bg-amber-500',
            label: 'Setup needed',
            fullTitle: 'No AI providers configured',
          };
        }
        return {
          dotClass: 'bg-[#0F766E] dark:bg-[#2DD4BF]',
          label: 'Ready',
          fullTitle: `Ready · ${selectedDisplay.provider} · ${selectedDisplay.name}`,
        };
      }
    }
  };

  const indicator = getStatusPresentation();

  const handleCopyConversation = async () => {
    const formatted = formatConversationForCopy(messages);
    if (!formatted) return;
    const ok = await copyToClipboard(formatted);
    if (ok) {
      setCopyConvStatus('copied');
      setTimeout(() => setCopyConvStatus('idle'), 2000);
    } else {
      setCopyConvStatus('error');
      setTimeout(() => setCopyConvStatus('idle'), 2500);
    }
  };

  return (
    <div
      data-testid="chat-workspace"
      onDragEnter={handleWorkspaceDragEnter}
      onDragOver={handleWorkspaceDragOver}
      onDragLeave={handleWorkspaceDragLeave}
      onDrop={handleWorkspaceDrop}
      className="flex-1 flex flex-col h-full bg-[#F7F7F4] dark:bg-[#161719] overflow-hidden relative select-text transition-colors"
    >
      {/* Drag-and-Drop Workspace Overlay */}
      {isDragActive && (
        <div
          data-testid="drag-drop-overlay"
          aria-live="polite"
          className="absolute inset-3 z-40 rounded-2xl border-2 border-dashed border-[#0F766E] dark:border-[#2DD4BF] bg-[#F7F7F4]/92 dark:bg-[#161719]/92 backdrop-blur-[2px] flex items-center justify-center p-6 pointer-events-none animate-fadeIn"
        >
          <div className="bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] rounded-2xl px-6 py-5 shadow-md text-center max-w-sm">
            <div className="h-11 w-11 rounded-xl bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center mx-auto mb-3">
              <UploadCloud className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[#1C1D1F] dark:text-[#F2F2EF]">
              Drop files to attach
            </p>
            <p className="text-xs text-[#5C5E64] dark:text-[#A1A5AC] mt-1 leading-relaxed">
              PDF, Word, Excel, CSV, PowerPoint, Text, Markdown, or Images (up to 10 MB each)
            </p>
          </div>
        </div>
      )}

      {/* Clean Minimal Workspace Header */}
      <header className="border-b border-[#E2E2DB] dark:border-[#2A2D32] bg-[#F7F7F4]/92 dark:bg-[#161719]/92 backdrop-blur-md px-4 sm:px-6 py-3 flex items-center justify-between z-20 shrink-0 gap-3">
        <div className="flex items-center space-x-2.5 min-w-0">
          {!isSidebarOpen && (
            <button
              type="button"
              onClick={onToggleSidebar}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="hidden md:flex p-1.5 rounded-lg text-[#5C5E64] hover:text-[#1C1D1F] dark:text-[#A1A5AC] dark:hover:text-[#F2F2EF] hover:bg-[#EAEAE4] dark:hover:bg-[#1E2023] transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenMobileNav}
            title="Open navigation menu"
            aria-label="Open menu"
            className="md:hidden p-2 -ml-1 rounded-lg text-[#5C5E64] hover:text-[#1C1D1F] dark:text-[#A1A5AC] dark:hover:text-[#F2F2EF] hover:bg-[#EAEAE4] dark:hover:bg-[#1E2023] transition-colors cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          {!isSidebarOpen && (
            <span className="hidden md:inline-flex text-[#0F766E] dark:text-[#2DD4BF] shrink-0">
              <BrandMark size={18} />
            </span>
          )}

          <h2 className="text-sm font-semibold text-[#1C1D1F] dark:text-[#F2F2EF] truncate max-w-[180px] sm:max-w-md md:max-w-lg">
            {sessionTitle}
          </h2>
        </div>

        {/* Right Header Controls: Copy Conversation & Subtle Status Diagnostics Popover */}
        <div className="flex items-center space-x-2.5 shrink-0">
          {hasMessages && (
            <button
              type="button"
              onClick={handleCopyConversation}
              title="Copy full conversation"
              aria-label="Copy conversation"
              className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] hover:border-[#0F766E]/45 dark:hover:border-[#2DD4BF]/45 text-xs font-medium text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] transition-colors cursor-pointer"
            >
              {copyConvStatus === 'copied' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
                  <span className="text-[#0F766E] dark:text-[#2DD4BF]">Copied</span>
                </>
              ) : copyConvStatus === 'error' ? (
                <>
                  <Copy className="h-3.5 w-3.5 text-rose-500" />
                  <span className="text-rose-600 dark:text-rose-400 hidden sm:inline">Copy failed</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Copy conversation</span>
                </>
              )}
            </button>
          )}

          <div className="relative" ref={statusContainerRef}>
            <button
              type="button"
              data-testid="provider-status-indicator"
              onClick={() => setShowStatusDetails((prev) => !prev)}
              aria-expanded={showStatusDetails}
              aria-label="Provider and model details"
              title={indicator.fullTitle}
              className="flex items-center space-x-1.5 px-2 py-1 rounded-lg text-xs text-[#5C5E64] dark:text-[#A1A5AC] hover:text-[#1C1D1F] dark:hover:text-[#F2F2EF] hover:bg-[#EAEAE4]/80 dark:hover:bg-[#1E2023] transition-colors cursor-pointer max-w-[230px]"
            >
              <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${indicator.dotClass}`} />
              <span className="truncate">{indicator.label}</span>
              <ChevronDown className="h-3 w-3 opacity-60 shrink-0 hidden sm:inline" />
            </button>

            {showStatusDetails && (
              <div
                role="dialog"
                aria-label="Model and provider diagnostics"
                className="absolute right-0 top-full mt-2 w-72 rounded-xl bg-[#FFFFFF] dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] shadow-lg p-3.5 z-50 animate-fadeIn text-xs space-y-2.5 text-[#1C1D1F] dark:text-[#F2F2EF]"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[#E2E2DB] dark:border-[#2A2D32]">
                  <span className="font-semibold">Model & Connection</span>
                  <span className="text-[11px] text-[#5C5E64] dark:text-[#A1A5AC]">
                    {indicator.label}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#5C5E64] dark:text-[#A1A5AC]">Selected model</span>
                    <span className="font-medium truncate">{selectedDisplay.name}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#5C5E64] dark:text-[#A1A5AC]">Model ID</span>
                    <span className="font-mono text-[11px] text-[#5C5E64] dark:text-[#A1A5AC] truncate">
                      {sessionModel}
                    </span>
                  </div>
                  {(resolvedIndicator.state === 'connecting' ||
                    resolvedIndicator.state === 'fallback' ||
                    resolvedIndicator.state === 'switching' ||
                    resolvedIndicator.state === 'generating') && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#5C5E64] dark:text-[#A1A5AC]">Active runtime</span>
                      <span className="font-medium text-[#0F766E] dark:text-[#2DD4BF] truncate">
                        {activeProviderLabel} · {activeDisplay.name}
                      </span>
                    </div>
                  )}
                </div>

                {resolvedIndicator.reason && (
                  <p className="pt-2 border-t border-[#E2E2DB] dark:border-[#2A2D32] text-[11px] text-[#5C5E64] dark:text-[#A1A5AC] break-words">
                    {resolvedIndicator.reason}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Subtle Action Feedback Notice */}
      {actionNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 right-6 z-40 px-3.5 py-2 rounded-xl bg-[#1C1D1F] dark:bg-[#25282C] text-[#FFFFFF] dark:text-[#F2F2EF] border border-[#32353B] shadow-lg text-xs font-medium animate-fadeIn pointer-events-none"
        >
          {actionNotice}
        </div>
      )}

      {/* Main Workspace Body */}
      {hasMessages ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <MessageList
            messages={messages}
            isGenerating={isGenerating}
            errorMsg={errorMsg}
            onRegenerate={onRegenerate}
            onRetry={onRetry || (onRegenerate ? () => onRegenerate() : undefined)}
          />

          {/* Docked Bottom Composer during active conversation */}
          <div className="p-3 sm:p-4 bg-gradient-to-t from-[#F7F7F4] dark:from-[#161719] via-[#F7F7F4]/92 dark:via-[#161719]/92 to-transparent shrink-0">
            <MessageComposer
              value={composerText}
              onChange={setComposerText}
              onSend={(text, mode, sentAtts) => onSendMessage(text, mode, sentAtts)}
              onStop={onStopGeneration}
              isGenerating={isGenerating}
              selectedModel={sessionModel}
              onSelectModel={onSelectModel}
              conversationId={session?.id ?? null}
              attachments={attachmentState.attachments}
              attachmentNotice={attachmentState.attachmentNotice}
              onClearAttachmentNotice={attachmentState.clearAttachmentNotice}
              onAddFiles={attachmentState.addFiles}
              onRetryAttachment={attachmentState.retryAttachment}
              onRemoveAttachment={attachmentState.removeAttachment}
              onConsumeAttachments={attachmentState.consumeSendableAttachments}
              isWorkspaceDragActive={isDragActive}
              workspaceManagesDrop={true}
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
          {errorMsg && (
            <div role="alert" className="w-full max-w-2xl mx-auto mt-4 px-4">
              <div className="p-3 rounded-xl bg-rose-500/8 border border-rose-500/25 text-rose-700 dark:text-rose-400 text-xs flex items-center justify-between gap-3 animate-fadeIn">
                <div className="flex items-center space-x-2 min-w-0">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  <span className="break-words">{errorMsg}</span>
                </div>
                {onClearError && (
                  <button
                    type="button"
                    onClick={onClearError}
                    aria-label="Dismiss error"
                    className="p-1 rounded hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 cursor-pointer shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
          <WelcomeScreen
            composerText={composerText}
            setComposerText={setComposerText}
            onSendMessage={onSendMessage}
            onStopGeneration={onStopGeneration}
            isGenerating={isGenerating}
            selectedModel={sessionModel}
            onSelectModel={onSelectModel}
            conversationId={session?.id ?? null}
            attachments={attachmentState.attachments}
            attachmentNotice={attachmentState.attachmentNotice}
            onClearAttachmentNotice={attachmentState.clearAttachmentNotice}
            onAddFiles={attachmentState.addFiles}
            onRetryAttachment={attachmentState.retryAttachment}
            onRemoveAttachment={attachmentState.removeAttachment}
            onConsumeAttachments={attachmentState.consumeSendableAttachments}
            isWorkspaceDragActive={isDragActive}
            workspaceManagesDrop={true}
          />
        </div>
      )}
    </div>
  );
}
