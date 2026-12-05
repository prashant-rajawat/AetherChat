/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Conversation, Message, GenerationStatus, ProviderStatusInfo, AttachmentMetadata } from '../types/index.js';
import { getModelDisplayInfo } from '../components/ModelSelector.js';
import {
  fetchConversationsApi,
  createConversationApi,
  updateConversationApi,
  deleteConversationApi,
  clearMessagesApi,
  fetchMessagesApi,
  sendChatMessageStream,
  regenerateChatMessageStream,
  stopGenerationApi,
  StreamStatusPayload,
} from '../services/chatService.js';

export function useChatUI() {
  const [sessions, setSessions] = useState<Conversation[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterView, setFilterView] = useState<'all' | 'pinned' | 'archived'>(
    typeof window !== 'undefined' && window.location.pathname === '/archive' ? 'archived' : 'all'
  );
  const [composerText, setComposerText] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.8-flash');
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>('idle');
  const [providerStatusInfo, setProviderStatusInfo] = useState<ProviderStatusInfo>({
    state: 'ready',
    requestedModel: 'gemini-3.8-flash',
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const abortHandlerRef = useRef<(() => void) | null>(null);
  const streamingConvIdRef = useRef<number | null>(null);
  const isCreatingChatRef = useRef<boolean>(false);
  const initialLoadedRef = useRef<boolean>(false);
  const streamRunIdRef = useRef<number>(0);
  const skipNextFetchConvIdRef = useRef<number | null>(null);
  const lastUnsentPromptRef = useRef<{
    content: string;
    mode: 'search' | 'research';
    tempUserId: number;
    attachments?: AttachmentMetadata[];
  } | null>(null);

  const isGenerating = generationStatus === 'sending' || generationStatus === 'streaming';

  const showNotice = useCallback((text: string) => {
    setActionNotice(text);
    setTimeout(() => {
      setActionNotice((prev) => (prev === text ? null : prev));
    }, 2500);
  }, []);

  const clearError = useCallback(() => {
    setErrorMsg(null);
    setProviderStatusInfo((prev) =>
      prev.state === 'error' ? { state: 'ready', requestedModel: prev.requestedModel } : prev
    );
  }, []);

  const loadConversations = useCallback(async (query?: string) => {
    const data = await fetchConversationsApi(query);
    setSessions(data);
    return data;
  }, []);

  // Load conversations and user defaultModel preference once on mount
  useEffect(() => {
    if (initialLoadedRef.current) return;
    initialLoadedRef.current = true;

    let preferredDefaultModel = 'gemini-3.8-flash';
    const prefsPromise = fetch('/api/users/profile', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data?.preferences?.defaultModel) {
          preferredDefaultModel = data.preferences.defaultModel;
        }
      })
      .catch(() => {});

    Promise.all([loadConversations(), prefsPromise]).then(([data]) => {
      const firstActive = data.find((c) => !c.isArchived) || data[0];
      if (firstActive) {
        setActiveSessionId(firstActive.id);
        const modelToApply = firstActive.aiModel || preferredDefaultModel;
        setSelectedModel(modelToApply);
        setProviderStatusInfo({ state: 'ready', requestedModel: modelToApply });
      } else {
        setSelectedModel(preferredDefaultModel);
        setProviderStatusInfo({ state: 'ready', requestedModel: preferredDefaultModel });
      }
    });
  }, [loadConversations]);

  // Search effect (skip first render since mount loads initial conversations)
  const isFirstSearchRef = useRef(true);
  useEffect(() => {
    if (isFirstSearchRef.current) {
      isFirstSearchRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      loadConversations(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, loadConversations]);

  // Load messages when activeSessionId changes (unless we just created it via active SSE stream)
  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      return;
    }

    if (streamingConvIdRef.current === activeSessionId || skipNextFetchConvIdRef.current === activeSessionId) {
      skipNextFetchConvIdRef.current = null;
      // Do not overwrite live optimistic/streaming messages while SSE is active or just completed for a new thread
      return;
    }

    let cancelled = false;
    fetchMessagesApi(activeSessionId).then((msgs) => {
      if (!cancelled && streamingConvIdRef.current !== activeSessionId) {
        setMessages(msgs);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeSessionId]);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  const stopGeneration = useCallback(async () => {
    if (abortHandlerRef.current) {
      abortHandlerRef.current();
      abortHandlerRef.current = null;
    } else {
      const convToStop = streamingConvIdRef.current || activeSessionId;
      if (convToStop) {
        await stopGenerationApi(convToStop);
      }
    }
    streamingConvIdRef.current = null;
    setGenerationStatus('stopped');
    setProviderStatusInfo({
      state: 'ready',
      requestedModel: activeSession?.aiModel || selectedModel || 'gemini-3.8-flash',
    });
    setMessages((prev) =>
      prev.filter((m, idx) => !(idx === prev.length - 1 && m.role === 'model' && !m.content.trim()))
    );
  }, [activeSessionId, activeSession, selectedModel]);

  const createNewChat = useCallback(async (modelOverride?: string) => {
    if (isCreatingChatRef.current) return;
    isCreatingChatRef.current = true;

    try {
      streamRunIdRef.current += 1;
      if (isGenerating && abortHandlerRef.current) {
        abortHandlerRef.current();
        abortHandlerRef.current = null;
      }
      streamingConvIdRef.current = null;
      lastUnsentPromptRef.current = null;

      const cleanModel = typeof modelOverride === 'string' && modelOverride.trim() ? modelOverride.trim() : undefined;
      const modelToUse = cleanModel || selectedModel || 'gemini-3.8-flash';
      const newConv = await createConversationApi('New Conversation', modelToUse);

      if (newConv) {
        setFilterView('all');
        setSearchQuery('');
        skipNextFetchConvIdRef.current = newConv.id;
        setSessions((prev) => [newConv, ...prev.filter((s) => s.id !== newConv.id)]);
        setActiveSessionId(newConv.id);
        const resolvedModel = newConv.aiModel || modelToUse;
        setSelectedModel(resolvedModel);
        setMessages([]);
        setComposerText('');
        setErrorMsg(null);
        setGenerationStatus('idle');
        setProviderStatusInfo({ state: 'ready', requestedModel: resolvedModel });
      } else {
        setErrorMsg('Failed to create a new conversation. Please try again.');
      }
    } finally {
      isCreatingChatRef.current = false;
    }
  }, [isGenerating, selectedModel]);

  // Single global Cmd+K / Ctrl+K shortcut for New Thread
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        createNewChat();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [createNewChat]);

  const selectSession = useCallback((id: number) => {
    if (id === activeSessionId) return;
    streamRunIdRef.current += 1;
    if (isGenerating && abortHandlerRef.current) {
      abortHandlerRef.current();
      abortHandlerRef.current = null;
    }
    streamingConvIdRef.current = null;
    lastUnsentPromptRef.current = null;

    const targetSession = sessions.find((s) => s.id === id);
    const nextModel = targetSession?.aiModel || selectedModel || 'gemini-3.8-flash';

    setActiveSessionId(id);
    if (targetSession?.aiModel) {
      setSelectedModel(targetSession.aiModel);
    }
    setComposerText('');
    setErrorMsg(null);
    setGenerationStatus('idle');
    setProviderStatusInfo({ state: 'ready', requestedModel: nextModel });
  }, [isGenerating, activeSessionId, sessions, selectedModel]);

  const changeModel = useCallback(async (newModel: string) => {
    setSelectedModel(newModel);
    setProviderStatusInfo({ state: 'ready', requestedModel: newModel });
    if (activeSessionId) {
      const updated = await updateConversationApi(activeSessionId, { aiModel: newModel });
      if (updated) {
        setSessions((prev) => prev.map((s) => (s.id === activeSessionId ? updated : s)));
      } else {
        setErrorMsg('Could not update model for this conversation.');
      }
    }
  }, [activeSessionId]);

  const deleteSession = useCallback(async (id: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const success = await deleteConversationApi(id);
    if (success) {
      const remaining = sessions.filter((s) => s.id !== id);
      setSessions(remaining);
      if (activeSessionId === id) {
        const nextActive = remaining.find((c) => !c.isArchived) || remaining[0] || null;
        setActiveSessionId(nextActive ? nextActive.id : null);
        if (!nextActive) {
          setMessages([]);
        }
      }
      showNotice('Conversation deleted');
    } else {
      setErrorMsg('Failed to delete conversation.');
    }
  }, [sessions, activeSessionId, showNotice]);

  const renameSession = useCallback(async (id: number, title: string) => {
    if (!title.trim()) return;
    const updated = await updateConversationApi(id, { title: title.trim() });
    if (updated) {
      setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)));
      showNotice('Thread renamed');
    } else {
      setErrorMsg('Failed to rename conversation.');
    }
  }, [showNotice]);

  const pinSession = useCallback(async (id: number, isPinned: boolean) => {
    const updated = await updateConversationApi(id, { isPinned });
    if (updated) {
      setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)));
      showNotice(isPinned ? 'Thread pinned' : 'Thread unpinned');
    } else {
      setErrorMsg('Failed to update pin status.');
    }
  }, [showNotice]);

  const archiveSession = useCallback(async (id: number, isArchived: boolean) => {
    const updated = await updateConversationApi(id, { isArchived });
    if (updated) {
      setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)));
      if (isArchived && activeSessionId === id) {
        const nextActive = sessions.find((s) => s.id !== id && !s.isArchived) || null;
        setActiveSessionId(nextActive ? nextActive.id : null);
      }
      showNotice(isArchived ? 'Thread archived' : 'Thread restored from archive');
    } else {
      setErrorMsg('Failed to update archive status.');
    }
  }, [activeSessionId, sessions, showNotice]);

  const clearSessionMessages = useCallback(async (id: number) => {
    if (isGenerating && streamingConvIdRef.current === id && abortHandlerRef.current) {
      abortHandlerRef.current();
      abortHandlerRef.current = null;
      streamingConvIdRef.current = null;
      setGenerationStatus('idle');
    }
    const success = await clearMessagesApi(id);
    if (success) {
      if (activeSessionId === id) {
        setMessages([]);
      }
      showNotice('Conversation history cleared');
    } else {
      setErrorMsg('Failed to clear conversation history.');
    }
  }, [activeSessionId, isGenerating, showNotice]);

  const applyDefaultModel = useCallback((model: string) => {
    if (!model?.trim()) return;
    setSelectedModel(model);
    if (!activeSessionId) {
      setProviderStatusInfo({ state: 'ready', requestedModel: model });
    }
  }, [activeSessionId]);

  const sendMessage = useCallback(async (
    content: string,
    mode: 'search' | 'research' = 'search',
    sentAttachments?: AttachmentMetadata[]
  ) => {
    const attachmentList = Array.isArray(sentAttachments) && sentAttachments.length > 0 ? sentAttachments : undefined;
    if ((!content.trim() && !attachmentList) || isGenerating) return;

    setErrorMsg(null);
    const userMsgContent = content.trim();
    setComposerText('');

    const targetConvId = activeSessionId;
    const modelToUse = activeSession?.aiModel || selectedModel || 'gemini-3.8-flash';

    const tempUserId = Date.now();
    const assistantMsgId = Date.now() + 1;

    const tempUserMsg: Message = {
      id: tempUserId,
      conversationId: targetConvId || 0,
      role: 'user',
      content: userMsgContent,
      createdAt: new Date().toISOString(),
      attachments: attachmentList,
    };

    const tempAssistantMsg: Message = {
      id: assistantMsgId,
      conversationId: targetConvId || 0,
      role: 'model',
      content: '',
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg, tempAssistantMsg]);
    setGenerationStatus('sending');
    const selectedDisplay = getModelDisplayInfo(modelToUse);
    setProviderStatusInfo({
      state: 'connecting',
      requestedModel: modelToUse,
      activeProvider: selectedDisplay.provider,
      activeModel: modelToUse,
    });

    const runId = ++streamRunIdRef.current;
    lastUnsentPromptRef.current = {
      content: userMsgContent,
      mode,
      tempUserId,
      attachments: attachmentList,
    };

    let resolvedConvId = targetConvId;
    if (targetConvId) {
      streamingConvIdRef.current = targetConvId;
    }

    const handleStatusUpdate = (status: StreamStatusPayload) => {
      if (streamRunIdRef.current !== runId) return;
      setProviderStatusInfo({
        state: status.state,
        requestedModel: status.requestedModel || modelToUse,
        activeProvider: status.provider,
        activeModel: status.model,
        reason: status.reason,
      });
      if (status.state === 'generating' || status.state === 'fallback') {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? { ...msg, provider: status.provider || msg.provider, model: status.model || msg.model }
              : msg
          )
        );
      }
    };

    const abortFn = sendChatMessageStream(
      targetConvId,
      userMsgContent,
      modelToUse,
      (convId, updatedTitle) => {
        if (streamRunIdRef.current !== runId) return;
        lastUnsentPromptRef.current = null;
        resolvedConvId = convId;
        streamingConvIdRef.current = convId;
        if (!targetConvId) {
          skipNextFetchConvIdRef.current = convId;
          setActiveSessionId(convId);
        }
        setMessages((prev) =>
          prev.map((m) => (m.id === tempUserId || m.id === assistantMsgId ? { ...m, conversationId: convId } : m))
        );
        const nowIso = new Date().toISOString();
        setSessions((prev) => {
          const exists = prev.some((s) => s.id === convId);
          if (exists) {
            return updatedTitle
              ? prev.map((s) => (s.id === convId ? { ...s, title: updatedTitle, updatedAt: nowIso } : s))
              : prev;
          }
          return [
            {
              id: convId,
              title: updatedTitle || 'New Conversation',
              aiModel: modelToUse,
              isPinned: false,
              isArchived: false,
              updatedAt: nowIso,
            },
            ...prev,
          ];
        });
        loadConversations(searchQuery);
      },
      (chunkText, provider, model, isFallback) => {
        if (streamRunIdRef.current !== runId) return;
        setGenerationStatus('streaming');
        const activeIsFallback = Boolean(isFallback || (model && model !== modelToUse));
        setProviderStatusInfo((prev) => ({
          state: activeIsFallback ? 'fallback' : 'generating',
          requestedModel: prev.requestedModel || modelToUse,
          activeProvider: provider || prev.activeProvider,
          activeModel: model || prev.activeModel,
        }));
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? { ...msg, content: msg.content + chunkText, provider: provider || msg.provider, model: model || msg.model }
              : msg
          )
        );
      },
      (fullContent, provider, model, serverMessageId, stopped, updatedTitle, isFallback) => {
        if (streamRunIdRef.current !== runId) return;
        streamingConvIdRef.current = null;
        abortHandlerRef.current = null;
        setGenerationStatus(stopped ? 'stopped' : 'completed');

        const activeIsFallback = Boolean(!stopped && (isFallback || (model && model !== modelToUse)));
        setProviderStatusInfo(
          activeIsFallback
            ? {
                state: 'fallback',
                requestedModel: modelToUse,
                activeProvider: provider,
                activeModel: model,
              }
            : {
                state: 'ready',
                requestedModel: modelToUse,
              }
        );

        setMessages((prev) => {
          const target = prev.find((m) => m.id === assistantMsgId);
          if (stopped && target && !fullContent && !target.content.trim()) {
            return prev.filter((m) => m.id !== assistantMsgId);
          }
          return prev.map((msg) =>
            msg.id === assistantMsgId
              ? {
                  ...msg,
                  id: serverMessageId || msg.id,
                  content: fullContent || msg.content,
                  provider: provider || msg.provider,
                  model: model || msg.model,
                }
              : msg
          );
        });

        if (updatedTitle && resolvedConvId) {
          setSessions((prev) =>
            prev.map((s) => (s.id === resolvedConvId ? { ...s, title: updatedTitle } : s))
          );
        }
        loadConversations(searchQuery);
      },
      (errMsg, partialContent, provider, model) => {
        if (streamRunIdRef.current !== runId) return;
        streamingConvIdRef.current = null;
        abortHandlerRef.current = null;
        setGenerationStatus('error');
        setErrorMsg(errMsg);
        setProviderStatusInfo({
          state: 'error',
          requestedModel: modelToUse,
          activeProvider: provider,
          activeModel: model,
          reason: errMsg,
        });

        setMessages((prev) => {
          const target = prev.find((m) => m.id === assistantMsgId);
          if (target && !target.content && !partialContent) {
            // Remove empty placeholder so Retry banner displays cleanly below user's message
            return prev.filter((m) => m.id !== assistantMsgId);
          }
          return prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: partialContent || m.content,
                  provider: provider || m.provider,
                  model: model || m.model,
                }
              : m
          );
        });
      },
      mode,
      handleStatusUpdate,
      attachmentList?.map((a) => a.id)
    );

    abortHandlerRef.current = abortFn;
  }, [isGenerating, activeSessionId, activeSession, selectedModel, loadConversations, searchQuery]);

  const regenerateMessage = useCallback(async (targetMessageId?: number, mode: 'search' | 'research' = 'search') => {
    const convId = activeSessionId;
    if (!convId || isGenerating) return;

    setErrorMsg(null);
    const modelToUse = activeSession?.aiModel || selectedModel || 'gemini-3.8-flash';
    const tempAssistantId = Date.now() + 1;

    setMessages((prev) => {
      let base = prev;
      if (targetMessageId) {
        const idx = prev.findIndex((m) => m.id === targetMessageId);
        if (idx !== -1) {
          base = prev.slice(0, idx);
        }
      } else {
        // Remove trailing model message(s) if any
        const copy = [...prev];
        while (copy.length > 0 && copy[copy.length - 1].role === 'model') {
          copy.pop();
        }
        base = copy;
      }
      return [
        ...base,
        {
          id: tempAssistantId,
          conversationId: convId,
          role: 'model',
          content: '',
          createdAt: new Date().toISOString(),
        },
      ];
    });

    setGenerationStatus('sending');
    const selectedDisplay = getModelDisplayInfo(modelToUse);
    setProviderStatusInfo({
      state: 'connecting',
      requestedModel: modelToUse,
      activeProvider: selectedDisplay.provider,
      activeModel: modelToUse,
    });
    streamingConvIdRef.current = convId;
    const runId = ++streamRunIdRef.current;

    const handleStatusUpdate = (status: StreamStatusPayload) => {
      if (streamRunIdRef.current !== runId) return;
      setProviderStatusInfo({
        state: status.state,
        requestedModel: status.requestedModel || modelToUse,
        activeProvider: status.provider,
        activeModel: status.model,
        reason: status.reason,
      });
      if (status.state === 'generating' || status.state === 'fallback') {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === tempAssistantId
              ? { ...msg, provider: status.provider || msg.provider, model: status.model || msg.model }
              : msg
          )
        );
      }
    };

    const abortFn = regenerateChatMessageStream(
      convId,
      modelToUse,
      targetMessageId,
      () => {
        if (streamRunIdRef.current !== runId) return;
        streamingConvIdRef.current = convId;
      },
      (chunkText, provider, model, isFallback) => {
        if (streamRunIdRef.current !== runId) return;
        setGenerationStatus('streaming');
        const activeIsFallback = Boolean(isFallback || (model && model !== modelToUse));
        setProviderStatusInfo((prev) => ({
          state: activeIsFallback ? 'fallback' : 'generating',
          requestedModel: prev.requestedModel || modelToUse,
          activeProvider: provider || prev.activeProvider,
          activeModel: model || prev.activeModel,
        }));
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === tempAssistantId
              ? { ...msg, content: msg.content + chunkText, provider: provider || msg.provider, model: model || msg.model }
              : msg
          )
        );
      },
      (fullContent, provider, model, serverMessageId, stopped, _title, isFallback) => {
        if (streamRunIdRef.current !== runId) return;
        streamingConvIdRef.current = null;
        abortHandlerRef.current = null;
        setGenerationStatus(stopped ? 'stopped' : 'completed');

        const activeIsFallback = Boolean(!stopped && (isFallback || (model && model !== modelToUse)));
        setProviderStatusInfo(
          activeIsFallback
            ? {
                state: 'fallback',
                requestedModel: modelToUse,
                activeProvider: provider,
                activeModel: model,
              }
            : {
                state: 'ready',
                requestedModel: modelToUse,
              }
        );

        setMessages((prev) => {
          const target = prev.find((m) => m.id === tempAssistantId);
          if (stopped && target && !fullContent && !target.content.trim()) {
            return prev.filter((m) => m.id !== tempAssistantId);
          }
          return prev.map((msg) =>
            msg.id === tempAssistantId
              ? {
                  ...msg,
                  id: serverMessageId || msg.id,
                  content: fullContent || msg.content,
                  provider: provider || msg.provider,
                  model: model || msg.model,
                }
              : msg
          );
        });
        loadConversations(searchQuery);
      },
      (errMsg, partialContent, provider, model) => {
        if (streamRunIdRef.current !== runId) return;
        streamingConvIdRef.current = null;
        abortHandlerRef.current = null;
        setGenerationStatus('error');
        setErrorMsg(errMsg);
        setProviderStatusInfo({
          state: 'error',
          requestedModel: modelToUse,
          activeProvider: provider,
          activeModel: model,
          reason: errMsg,
        });
        setMessages((prev) => {
          const target = prev.find((m) => m.id === tempAssistantId);
          if (target && !target.content && !partialContent) {
            return prev.filter((m) => m.id !== tempAssistantId);
          }
          return prev.map((m) =>
            m.id === tempAssistantId
              ? {
                  ...m,
                  content: partialContent || m.content,
                  provider: provider || m.provider,
                  model: model || m.model,
                }
              : m
          );
        });
      },
      mode,
      handleStatusUpdate
    );

    abortHandlerRef.current = abortFn;
  }, [activeSessionId, isGenerating, activeSession, selectedModel, loadConversations, searchQuery]);

  const retryLastFailed = useCallback(async () => {
    if (isGenerating) return;
    const unsent = lastUnsentPromptRef.current;
    if (unsent) {
      lastUnsentPromptRef.current = null;
      setMessages((prev) => prev.filter((m) => m.id !== unsent.tempUserId));
      await sendMessage(unsent.content, unsent.mode, unsent.attachments);
      return;
    }
    await regenerateMessage();
  }, [isGenerating, sendMessage, regenerateMessage]);

  return {
    sessions,
    activeSession,
    activeSessionId,
    messages,
    isSidebarOpen,
    setIsSidebarOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    searchQuery,
    setSearchQuery,
    filterView,
    setFilterView,
    composerText,
    setComposerText,
    selectedModel,
    changeModel,
    isGenerating,
    generationStatus,
    providerStatusInfo,
    errorMsg,
    clearError,
    actionNotice,
    createNewChat,
    selectSession,
    deleteSession,
    renameSession,
    pinSession,
    archiveSession,
    clearSessionMessages,
    applyDefaultModel,
    sendMessage,
    regenerateMessage,
    retryLastFailed,
    stopGeneration,
    showNotice,
  };
}
