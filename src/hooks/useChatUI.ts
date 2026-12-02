/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Conversation, Message } from '../types/index.js';
import {
  fetchConversationsApi,
  createConversationApi,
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
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [abortHandler, setAbortHandler] = useState<(() => void) | null>(null);

  // Load conversations on mount
  useEffect(() => {
    fetchConversationsApi().then((data) => {
      setSessions(data);
      if (data.length > 0 && !activeSessionId) {
        setActiveSessionId(data[0].id);
      }
    });
  }, []);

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

  const createNewChat = async () => {
    const newConv = await createConversationApi('New Conversation');
    if (newConv) {
      setSessions((prev) => [newConv, ...prev]);
      setActiveSessionId(newConv.id);
      setMessages([]);
      setComposerText('');
      setErrorMsg(null);
    }
  };

  const selectSession = (id: number) => {
    setActiveSessionId(id);
    setComposerText('');
    setErrorMsg(null);
  };

  const deleteSession = async (id: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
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
          fetchConversationsApi().then(setSessions);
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
          fetchConversationsApi().then(setSessions);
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
    isGenerating,
    errorMsg,
    createNewChat,
    selectSession,
    deleteSession,
    sendMessage,
    stopGeneration,
  };
}
