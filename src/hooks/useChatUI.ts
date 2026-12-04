/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { Conversation, Message } from '../types/index.js';
import {
  fetchConversationsApi,
  createConversationApi,
  updateConversationApi,
  deleteConversationApi,
  fetchMessagesApi,
  sendChatMessageStream,
  stopGenerationApi,
} from '../services/chatService.js';

export function useChatUI() {
  const [sessions, setSessions] = useState<Conversation[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [composerText, setComposerText] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.8-flash');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [abortHandler, setAbortHandler] = useState<(() => void) | null>(null);

  const loadConversations = useCallback(async (query?: string) => {
    const data = await fetchConversationsApi(query);
    setSessions(data);
    return data;
  }, []);

  // Load conversations on mount
  useEffect(() => {
    loadConversations().then((data) => {
      if (data.length > 0 && !activeSessionId) {
        setActiveSessionId(data[0].id);
      }
    });
  }, [loadConversations, activeSessionId]);

  // Search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      loadConversations(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, loadConversations]);

  // Load messages when activeSessionId changes
  useEffect(() => {
    if (activeSessionId) {
      fetchMessagesApi(activeSessionId).then((msgs) => {
        setMessages(msgs);
      });
    } else {
      setMessages([]);
    }
  }, [activeSessionId]);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  const createNewChat = async (modelOverride?: string) => {
    const cleanModel = typeof modelOverride === 'string' && modelOverride.trim() ? modelOverride.trim() : undefined;
    const modelToUse = cleanModel || selectedModel || 'gemini-3.8-flash';
    const newConv = await createConversationApi('New Conversation', modelToUse);
    if (newConv) {
      setSessions((prev) => [newConv, ...prev]);
      setActiveSessionId(newConv.id);
      setSelectedModel(newConv.aiModel || modelToUse);
      setMessages([]);
      setComposerText('');
      setErrorMsg(null);
    }
  };

  const selectSession = (id: number) => {
    setActiveSessionId(id);
    const targetSession = sessions.find((s) => s.id === id);
    if (targetSession?.aiModel) {
      setSelectedModel(targetSession.aiModel);
    }
    setComposerText('');
    setErrorMsg(null);
  };

  const changeModel = async (newModel: string) => {
    setSelectedModel(newModel);
    if (activeSessionId) {
      const updated = await updateConversationApi(activeSessionId, { aiModel: newModel });
      if (updated) {
        setSessions((prev) => prev.map((s) => (s.id === activeSessionId ? updated : s)));
      }
    }
  };

  const deleteSession = async (id: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const success = await deleteConversationApi(id);
    if (success) {
      const updated = sessions.filter((s) => s.id !== id);
      setSessions(updated);
      if (activeSessionId === id) {
        if (updated.length > 0) {
          setActiveSessionId(updated[0].id);
        } else {
          setActiveSessionId(null);
          setMessages([]);
        }
      }
    }
  };

  const renameSession = async (id: number, title: string) => {
    const updated = await updateConversationApi(id, { title });
    if (updated) {
      setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)));
    }
  };

  const pinSession = async (id: number, isPinned: boolean) => {
    const updated = await updateConversationApi(id, { isPinned });
    if (updated) {
      setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)));
    }
  };

  const archiveSession = async (id: number, isArchived: boolean) => {
    const updated = await updateConversationApi(id, { isArchived });
    if (updated) {
      setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)));
    }
  };

  const stopGeneration = async () => {
    if (abortHandler) {
      abortHandler();
      setAbortHandler(null);
    }
    if (activeSessionId) {
      await stopGenerationApi(activeSessionId);
    }
    setIsGenerating(false);
  };

  const sendMessage = async (content: string) => {
    if (!content.trim() || isGenerating) return;

    setErrorMsg(null);
    const userMsgContent = content.trim();
    setComposerText('');

    // Optimistically add user message
    const tempUserMsg: Message = {
      id: Date.now(),
      conversationId: activeSessionId || 0,
      role: 'user',
      content: userMsgContent,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setIsGenerating(true);

    let assistantMsgId = Date.now() + 1;
    const tempAssistantMsg: Message = {
      id: assistantMsgId,
      conversationId: activeSessionId || 0,
      role: 'model',
      content: '',
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempAssistantMsg]);

    const abortFn = await sendChatMessageStream(
      activeSessionId,
      userMsgContent,
      activeSession?.aiModel || 'gemini-3.8-flash',
      (convId) => {
        if (!activeSessionId) {
          setActiveSessionId(convId);
          loadConversations();
        }
      },
      (chunkText) => {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId ? { ...msg, content: msg.content + chunkText } : msg
          )
        );
      },
      (_fullContent, provider, model) => {
        setIsGenerating(false);
        setAbortHandler(null);
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId ? { ...msg, provider, model } : msg
          )
        );
        if (activeSessionId) {
          loadConversations();
        }
      },
      (errMsg) => {
        setErrorMsg(errMsg);
        setIsGenerating(false);
        setAbortHandler(null);
      }
    );

    setAbortHandler(() => abortFn);
  };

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
    composerText,
    setComposerText,
    selectedModel,
    changeModel,
    isGenerating,
    errorMsg,
    createNewChat,
    selectSession,
    deleteSession,
    renameSession,
    pinSession,
    archiveSession,
    sendMessage,
    stopGeneration,
  };
}
