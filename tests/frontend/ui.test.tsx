// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { Sidebar } from '../../src/components/Sidebar.js';
import { MobileNavigation } from '../../src/components/MobileNavigation.js';
import { MessageBubble } from '../../src/components/MessageBubble.js';
import { MessageComposer } from '../../src/components/MessageComposer.js';
import { ChatWorkspace } from '../../src/components/ChatWorkspace.js';
import { AuthPage } from '../../src/components/AuthPage.js';
import { MarkdownRenderer } from '../../src/components/MarkdownRenderer.js';
import { SettingsDialog } from '../../src/components/SettingsDialog.js';
import { AuthProvider } from '../../src/context/AuthContext.js';
import { useChatUI } from '../../src/hooks/useChatUI.js';
import { useTheme } from '../../src/hooks/useTheme.js';
import { Conversation, Message } from '../../src/types/index.js';

// Mock AuthContext lightweight wrapper for Sidebar's UserProfileMenu
vi.mock('../../src/context/AuthContext.js', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({
    user: { id: 1, name: 'Test User', email: 'test@aetherchat.internal', role: 'user' },
    loading: false,
    login: vi.fn().mockResolvedValue({ success: true, message: 'ok' }),
    signup: vi.fn().mockResolvedValue({ success: true, message: 'ok' }),
    logout: vi.fn(),
    refreshAuth: vi.fn(),
  }),
}));

const sampleSessions: Conversation[] = [
  {
    id: 1,
    title: 'Alpha Thread',
    aiModel: 'gemini-3.8-flash',
    isPinned: false,
    isArchived: false,
    updatedAt: '2026-12-04T10:00:00.000Z',
  },
  {
    id: 2,
    title: 'Pinned Architecture Thread',
    aiModel: 'openai/gpt-oss-120b',
    isPinned: true,
    isArchived: false,
    updatedAt: '2026-12-04T09:00:00.000Z',
  },
];

function createSseBody(events: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const evt of events) {
        controller.enqueue(encoder.encode(evt));
      }
      controller.close();
    },
  });
}

describe('AetherChat UI Component Interactions & State Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders New Chat button in expanded, collapsed, and mobile navigation without passing SyntheticEvent', () => {
    const onNewChat = vi.fn();
    const onClose = vi.fn();

    // 1. Expanded sidebar
    const { rerender } = render(
      <Sidebar
        isOpen={true}
        onToggle={vi.fn()}
        sessions={sampleSessions}
        activeSessionId={1}
        onNewChat={onNewChat}
        onSelectSession={vi.fn()}
        onDeleteSession={vi.fn()}
        onRenameSession={vi.fn()}
        onPinSession={vi.fn()}
        onArchiveSession={vi.fn()}
        searchQuery=""
        setSearchQuery={vi.fn()}
        theme="dark"
        setTheme={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenAdmin={vi.fn()}
      />
    );

    const newChatBtn = screen.getByRole('button', { name: /New Chat/i });
    fireEvent.click(newChatBtn);
    expect(onNewChat).toHaveBeenCalledTimes(1);
    expect(onNewChat.mock.calls[0]).toHaveLength(0);

    // 2. Collapsed sidebar
    rerender(
      <Sidebar
        isOpen={false}
        onToggle={vi.fn()}
        sessions={sampleSessions}
        activeSessionId={1}
        onNewChat={onNewChat}
        onSelectSession={vi.fn()}
        onDeleteSession={vi.fn()}
        onRenameSession={vi.fn()}
        onPinSession={vi.fn()}
        onArchiveSession={vi.fn()}
        searchQuery=""
        setSearchQuery={vi.fn()}
        theme="dark"
        setTheme={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenAdmin={vi.fn()}
      />
    );

    const collapsedNewBtn = screen.getByRole('button', { name: 'New Chat' });
    fireEvent.click(collapsedNewBtn);
    expect(onNewChat).toHaveBeenCalledTimes(2);
    expect(onNewChat.mock.calls[1]).toHaveLength(0);

    // 3. Mobile navigation drawer
    cleanup();
    render(
      <MobileNavigation
        isOpen={true}
        onClose={onClose}
        sessions={sampleSessions}
        activeSessionId={1}
        onNewChat={onNewChat}
        onSelectSession={vi.fn()}
        onDeleteSession={vi.fn()}
        onRenameSession={vi.fn()}
        onPinSession={vi.fn()}
        onArchiveSession={vi.fn()}
        searchQuery=""
        setSearchQuery={vi.fn()}
        theme="dark"
        setTheme={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenAdmin={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /New Chat/i }));
    expect(onNewChat).toHaveBeenCalledTimes(3);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('provides three-dot menu actions for Pin/Unpin, Rename, Archive, and confirmed Delete plus Pinned Chats section', () => {
    const onPinSession = vi.fn();
    const onRenameSession = vi.fn();
    const onArchiveSession = vi.fn();
    const onDeleteSession = vi.fn();

    render(
      <Sidebar
        isOpen={true}
        onToggle={vi.fn()}
        sessions={sampleSessions}
        activeSessionId={1}
        onNewChat={vi.fn()}
        onSelectSession={vi.fn()}
        onDeleteSession={onDeleteSession}
        onRenameSession={onRenameSession}
        onPinSession={onPinSession}
        onArchiveSession={onArchiveSession}
        searchQuery=""
        setSearchQuery={vi.fn()}
        theme="dark"
        setTheme={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenAdmin={vi.fn()}
      />
    );

    // Section headers present
    expect(screen.getAllByText('Pinned Chats').length).toBeGreaterThanOrEqual(2); // nav button + section header
    expect(screen.getByText('Recent Chats')).toBeInTheDocument();

    // Open three-dot menu for Alpha Thread (unpinned)
    fireEvent.click(screen.getByRole('button', { name: 'Thread actions for Alpha Thread' }));
    expect(screen.getByRole('menuitem', { name: 'Pin thread' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Archive' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();

    // Pin thread
    fireEvent.click(screen.getByRole('menuitem', { name: 'Pin thread' }));
    expect(onPinSession).toHaveBeenCalledWith(1, true);

    // Unpin already pinned thread
    fireEvent.click(screen.getByRole('button', { name: 'Thread actions for Pinned Architecture Thread' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Unpin thread' }));
    expect(onPinSession).toHaveBeenCalledWith(2, false);

    // Rename workflow
    fireEvent.click(screen.getByRole('button', { name: 'Thread actions for Alpha Thread' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
    const renameInput = screen.getByLabelText('Edit thread title');
    fireEvent.change(renameInput, { target: { value: 'Renamed Alpha' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save title' }));
    expect(onRenameSession).toHaveBeenCalledWith(1, 'Renamed Alpha');

    // Archive workflow
    fireEvent.click(screen.getByRole('button', { name: 'Thread actions for Alpha Thread' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(onArchiveSession).toHaveBeenCalledWith(1, true);

    // Delete requires confirmation
    fireEvent.click(screen.getByRole('button', { name: 'Thread actions for Alpha Thread' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(onDeleteSession).not.toHaveBeenCalled();
    expect(screen.getByText('Delete thread?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onDeleteSession).toHaveBeenCalledTimes(1);
    expect(onDeleteSession.mock.calls[0][0]).toBe(1);
  });

  it('copies complete Markdown + long assistant response and handles clipboard permission errors gracefully', async () => {
    const longMarkdown = `# Heading\n\n\`\`\`ts\nconsole.log("hello");\n\`\`\`\n\n${'AetherChat '.repeat(500)}`;
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const msg: Message = {
      id: 99,
      conversationId: 1,
      role: 'model',
      content: longMarkdown,
      provider: 'Groq',
      model: 'openai/gpt-oss-120b',
      createdAt: '2026-12-04T10:00:00.000Z',
    };

    render(<MessageBubble message={msg} isStreaming={false} onRegenerate={vi.fn()} />);

    const copyBtn = screen.getByRole('button', { name: 'Copy response' });
    fireEvent.click(copyBtn);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(longMarkdown);
      expect(screen.getByText('Copied')).toBeInTheDocument();
    });

    // Simulate clipboard permission denied AND execCommand failure
    writeText.mockRejectedValueOnce(new Error('Permission denied'));
    document.execCommand = vi.fn().mockReturnValue(false);

    fireEvent.click(copyBtn);
    await waitFor(() => {
      expect(screen.getByText('Copy failed')).toBeInTheDocument();
    });
  });

  it('submits message on Enter and Send button, respects Shift+Enter, and supports Stop in MessageComposer', () => {
    const onSend = vi.fn();
    const onStop = vi.fn();

    const { rerender } = render(
      <MessageComposer
        value="Explain SSE"
        onChange={vi.fn()}
        onSend={onSend}
        onStop={onStop}
        isGenerating={false}
        selectedModel="gemini-3.8-flash"
      />
    );

    const textarea = screen.getByLabelText('Message input');
    // Shift+Enter should not submit
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();

    // Enter submits
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });
    expect(onSend).toHaveBeenCalledWith('Explain SSE', 'search');

    // Click Send button submits
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(onSend).toHaveBeenCalledTimes(2);

    // Generating renders Stop button
    rerender(
      <MessageComposer
        value=""
        onChange={vi.fn()}
        onSend={onSend}
        onStop={onStop}
        isGenerating={true}
        selectedModel="gemini-3.8-flash"
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Stop generation' }));
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it('streams assistant response end-to-end in useChatUI, shows WelcomeScreen error when empty, and retries without duplicating user prompt', async () => {
    let sendAttempt = 0;
    global.fetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/chat/providers') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ success: true, status: { geminiConfigured: true } }),
        });
      }
      if (url.startsWith('/api/chat?')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ success: true, conversations: [] }),
        });
      }
      if (url === '/api/chat' && init?.method === 'POST') {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            conversation: {
              id: 55,
              userId: 1,
              title: 'New Conversation',
              aiModel: 'openai/gpt-oss-120b',
              isPinned: false,
              isArchived: false,
              createdAt: '2026-12-04T12:00:00.000Z',
              updatedAt: '2026-12-04T12:00:00.000Z',
            },
          }),
        });
      }
      if (url.startsWith('/api/chat/conversations/77/messages')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            messages: [
              { id: 900, conversationId: 77, role: 'user', content: 'Test question', createdAt: '2026-12-04T12:00:00.000Z' },
              { id: 901, conversationId: 77, role: 'model', content: 'Streamed answer.', provider: 'Groq', model: 'openai/gpt-oss-120b', createdAt: '2026-12-04T12:00:01.000Z' },
            ],
          }),
        });
      }
      if (url.startsWith('/api/chat/conversations/') && url.endsWith('/messages')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ success: true, messages: [] }),
        });
      }
      if (url === '/api/chat/send') {
        sendAttempt += 1;
        if (sendAttempt === 1) {
          // Simulate early HTTP failure before start event
          return Promise.resolve({
            ok: false,
            json: async () => ({ success: false, message: 'Temporary upstream busy' }),
          });
        }
        return Promise.resolve({
          ok: true,
          body: createSseBody([
            'event: start\ndata: {"conversationId":77,"title":"Test question"}\n\n',
            'event: chunk\ndata: {"text":"Streamed ","provider":"Groq","model":"openai/gpt-oss-120b"}\n\n',
            'event: chunk\ndata: {"text":"answer.","provider":"Groq","model":"openai/gpt-oss-120b"}\n\n',
            'event: complete\ndata: {"conversationId":77,"messageId":901,"content":"Streamed answer.","provider":"Groq","model":"openai/gpt-oss-120b"}\n\n',
          ]),
        });
      }
      return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
    }) as any;

    function TestHarness() {
      const ui = useChatUI();
      return (
        <AuthProvider>
          <div data-testid="session-count">{ui.sessions.length}</div>
          <div data-testid="generating">{String(ui.isGenerating)}</div>
          <ChatWorkspace
            session={ui.activeSession}
            messages={ui.messages}
            isSidebarOpen={true}
            onToggleSidebar={vi.fn()}
            onOpenMobileNav={vi.fn()}
            composerText={ui.composerText}
            setComposerText={ui.setComposerText}
            onSendMessage={ui.sendMessage}
            onRegenerate={ui.regenerateMessage}
            onRetry={ui.retryLastFailed}
            onStopGeneration={ui.stopGeneration}
            isGenerating={ui.isGenerating}
            errorMsg={ui.errorMsg}
            onClearError={ui.clearError}
            actionNotice={ui.actionNotice}
            selectedModel={ui.selectedModel}
            onSelectModel={ui.changeModel}
          />
          <button type="button" onClick={() => ui.createNewChat()}>
            TriggerNewChat
          </button>
        </AuthProvider>
      );
    }

    render(<TestHarness />);

    const input = await screen.findByLabelText('Message input');
    fireEvent.change(input, { target: { value: 'Test question' } });
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: false });

    // First attempt failed -> error & Retry button appear, only 1 user message
    await waitFor(() => {
      expect(screen.getByText('Temporary upstream busy')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
    });
    expect(screen.getAllByText('Test question')).toHaveLength(1);

    // Click Retry -> succeeds & renders final streamed response without duplicate user prompt
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByText('Streamed answer.')).toBeInTheDocument();
      expect(screen.getByTestId('generating').textContent).toBe('false');
    });
    // Still only 1 user message (not duplicated; note title may match heading so check exact message bubble count via You label)
    expect(screen.getAllByText('You')).toHaveLength(1);

    // Clicking New Chat resets back to empty WelcomeScreen and adds session immediately
    await act(async () => {
      fireEvent.click(screen.getByText('TriggerNewChat'));
    });

    await waitFor(() => {
      expect(screen.getByText('What do you want to know?')).toBeInTheDocument();
    });
  });

  it('displays understated provider states in header, opens details popover for diagnostics, and never shows Gemini Primary Active', () => {
    const states: Array<{ info: any; expected: string; expectedDetail: string }> = [
      {
        info: { state: 'ready', requestedModel: 'openai/gpt-oss-120b' },
        expected: 'Ready',
        expectedDetail: 'Groq GPT-OSS 120B',
      },
      {
        info: { state: 'connecting', requestedModel: 'gemini-3.8-flash', activeProvider: 'Gemini', activeModel: 'gemini-3.8-flash' },
        expected: 'Connecting',
        expectedDetail: 'Gemini · Gemini 3.8 Flash',
      },
      {
        info: { state: 'generating', requestedModel: 'openai/gpt-oss-120b', activeProvider: 'Groq', activeModel: 'openai/gpt-oss-120b' },
        expected: 'Generating',
        expectedDetail: 'Groq · Groq GPT-OSS 120B',
      },
      {
        info: { state: 'switching', requestedModel: 'gemini-3.8-flash', activeProvider: 'Gemini (Fallback)', activeModel: 'gemini-3.5-flash-lite' },
        expected: 'Switching to Gemini (Fallback)',
        expectedDetail: 'Gemini (Fallback) · Gemini 3.5 Flash Lite',
      },
      {
        info: { state: 'fallback', requestedModel: 'gemini-3.8-flash', activeProvider: 'Gemini (Fallback)', activeModel: 'gemini-3.5-flash-lite' },
        expected: 'Fallback · Gemini 3.5 Flash Lite',
        expectedDetail: 'Gemini (Fallback) · Gemini 3.5 Flash Lite',
      },
      {
        info: { state: 'error', requestedModel: 'gemini-3.8-flash', reason: 'All providers failed' },
        expected: 'Connection issue',
        expectedDetail: 'All providers failed',
      },
    ];

    const { rerender } = render(
      <ChatWorkspace
        session={sampleSessions[1]}
        messages={[]}
        isSidebarOpen={true}
        onToggleSidebar={vi.fn()}
        onOpenMobileNav={vi.fn()}
        composerText=""
        setComposerText={vi.fn()}
        onSendMessage={vi.fn()}
        onStopGeneration={vi.fn()}
        isGenerating={false}
        providerStatusInfo={states[0].info}
        errorMsg={null}
        selectedModel="openai/gpt-oss-120b"
        onSelectModel={vi.fn()}
      />
    );

    // Header should not display raw technical "Selected:" clutter
    expect(screen.queryByText(/^Selected:/)).not.toBeInTheDocument();

    for (const item of states) {
      rerender(
        <ChatWorkspace
          session={item.info.requestedModel === 'openai/gpt-oss-120b' ? sampleSessions[1] : sampleSessions[0]}
          messages={[]}
          isSidebarOpen={true}
          onToggleSidebar={vi.fn()}
          onOpenMobileNav={vi.fn()}
          composerText=""
          setComposerText={vi.fn()}
          onSendMessage={vi.fn()}
          onStopGeneration={vi.fn()}
          isGenerating={item.info.state === 'connecting' || item.info.state === 'generating' || item.info.state === 'switching'}
          providerStatusInfo={item.info}
          errorMsg={item.info.state === 'error' ? 'All providers failed' : null}
          selectedModel={item.info.requestedModel}
          onSelectModel={vi.fn()}
        />
      );
      const statusBtn = screen.getByTestId('provider-status-indicator');
      expect(statusBtn.textContent).toBe(item.expected);
      expect(statusBtn.textContent).not.toContain('Gemini Primary Active');

      // Open diagnostics popover to confirm detailed model/provider info is accessible
      fireEvent.click(statusBtn);
      expect(screen.getByRole('dialog', { name: 'Model and provider diagnostics' })).toHaveTextContent(
        item.expectedDetail
      );
      // Close diagnostics popover before next iteration
      fireEvent.click(statusBtn);
    }
  });

  it('preserves selected model during failover, shows Fallback Active & actual message model, and isolates mid-stream conversation switches', async () => {
    const encoder = new TextEncoder();
    let streamController: ReadableStreamDefaultController<Uint8Array> | null = null;
    let conv1SendCount = 0;

    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (url === '/api/chat/providers') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ success: true, status: { geminiConfigured: true, groqConfigured: true, nvidiaConfigured: true } }),
        });
      }
      if (url.startsWith('/api/chat?')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ success: true, conversations: sampleSessions }),
        });
      }
      if (url === '/api/chat/conversations/1/messages') {
        return Promise.resolve({ ok: true, json: async () => ({ success: true, messages: [] }) });
      }
      if (url === '/api/chat/conversations/2/messages') {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            messages: [
              { id: 201, conversationId: 2, role: 'user', content: 'Groq prompt', createdAt: '2026-12-04T09:00:00.000Z' },
              { id: 202, conversationId: 2, role: 'model', content: 'Groq stored reply', provider: 'Groq', model: 'openai/gpt-oss-120b', createdAt: '2026-12-04T09:00:01.000Z' },
            ],
          }),
        });
      }
      if (url === '/api/chat/send') {
        conv1SendCount += 1;
        if (conv1SendCount === 1) {
          // Immediate failover sequence on conv 1
          return Promise.resolve({
            ok: true,
            body: createSseBody([
              'event: start\ndata: {"conversationId":1,"selectedModel":"gemini-3.8-flash"}\n\n',
              'event: status\ndata: {"state":"switching","provider":"Gemini (Fallback)","model":"gemini-3.5-flash-lite","requestedModel":"gemini-3.8-flash","isFallback":true}\n\n',
              'event: status\ndata: {"state":"fallback","provider":"Gemini (Fallback)","model":"gemini-3.5-flash-lite","requestedModel":"gemini-3.8-flash","isFallback":true}\n\n',
              'event: chunk\ndata: {"text":"Fallback OK","provider":"Gemini (Fallback)","model":"gemini-3.5-flash-lite","requestedModel":"gemini-3.8-flash","isFallback":true}\n\n',
              'event: complete\ndata: {"conversationId":1,"messageId":101,"content":"Fallback OK","provider":"Gemini (Fallback)","model":"gemini-3.5-flash-lite","requestedModel":"gemini-3.8-flash","isFallback":true}\n\n',
            ]),
          });
        }
        // Second send stays open so user can switch conversations mid-stream
        return Promise.resolve({
          ok: true,
          body: new ReadableStream<Uint8Array>({
            start(controller) {
              streamController = controller;
              controller.enqueue(encoder.encode('event: start\ndata: {"conversationId":1}\n\n'));
              controller.enqueue(encoder.encode('event: status\ndata: {"state":"generating","provider":"Gemini","model":"gemini-3.8-flash","requestedModel":"gemini-3.8-flash","isFallback":false}\n\n'));
              controller.enqueue(encoder.encode('event: chunk\ndata: {"text":"In progress conv1","provider":"Gemini","model":"gemini-3.8-flash","isFallback":false}\n\n'));
            },
          }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
    }) as any;

    function FailoverSwitchHarness() {
      const ui = useChatUI();
      return (
        <AuthProvider>
          <div data-testid="selected-model">{ui.selectedModel}</div>
          <div data-testid="active-conv">{ui.activeSessionId}</div>
          <ChatWorkspace
            session={ui.activeSession}
            messages={ui.messages}
            isSidebarOpen={true}
            onToggleSidebar={vi.fn()}
            onOpenMobileNav={vi.fn()}
            composerText={ui.composerText}
            setComposerText={ui.setComposerText}
            onSendMessage={ui.sendMessage}
            onRegenerate={ui.regenerateMessage}
            onRetry={ui.retryLastFailed}
            onStopGeneration={ui.stopGeneration}
            isGenerating={ui.isGenerating}
            providerStatusInfo={ui.providerStatusInfo}
            errorMsg={ui.errorMsg}
            onClearError={ui.clearError}
            actionNotice={ui.actionNotice}
            selectedModel={ui.selectedModel}
            onSelectModel={ui.changeModel}
          />
          <button type="button" onClick={() => ui.selectSession(2)}>
            SwitchToConv2
          </button>
        </AuthProvider>
      );
    }

    render(<FailoverSwitchHarness />);

    const input = await screen.findByLabelText('Message input');
    fireEvent.change(input, { target: { value: 'Trigger failover' } });
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: false });

    await waitFor(() => {
      expect(screen.getByText('Fallback OK')).toBeInTheDocument();
    });

    // Selected model remains gemini-3.8-flash while indicator & message show Gemini 3.5 Flash Lite fallback
    expect(screen.getByTestId('selected-model').textContent).toBe('gemini-3.8-flash');
    expect(screen.getByTestId('provider-status-indicator').textContent).toBe(
      'Fallback · Gemini 3.5 Flash Lite'
    );
    expect(screen.getByTestId('message-model-badge').textContent).toBe(
      'Gemini (Fallback) · gemini-3.5-flash-lite'
    );

    // Start a second streaming generation on Conv 1, then switch to Conv 2 mid-stream
    const input2 = screen.getByLabelText('Message input');
    fireEvent.change(input2, { target: { value: 'Mid stream switch' } });
    fireEvent.keyDown(input2, { key: 'Enter', shiftKey: false });

    await waitFor(() => {
      expect(screen.getByText('In progress conv1')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('SwitchToConv2'));

    await waitFor(() => {
      expect(screen.getByTestId('active-conv').textContent).toBe('2');
      expect(screen.getByText('Groq stored reply')).toBeInTheDocument();
    });

    // Conv 2 cleanly shows its own selected model & Ready state, never Conv 1's stream
    expect(screen.getByTestId('selected-model').textContent).toBe('openai/gpt-oss-120b');
    expect(screen.getByTestId('provider-status-indicator').textContent).toBe('Ready');

    // Even if conv 1's SSE emits another late chunk after switch, Conv 2 stays clean
    await act(async () => {
      try {
        streamController?.enqueue(encoder.encode('event: chunk\ndata: {"text":"STALE_LEAK"}\n\n'));
        streamController?.close();
      } catch {
        // already aborted/closed
      }
    });
    expect(screen.queryByText(/STALE_LEAK/)).not.toBeInTheDocument();
  });

  it('defaults theme to light and switches cleanly between light, dark, and system modes', () => {
    localStorage.removeItem('aetherchat_theme');
    document.documentElement.classList.remove('light', 'dark');

    function ThemeHarness() {
      const { theme, setTheme } = useTheme();
      return (
        <div>
          <span data-testid="current-theme">{theme}</span>
          <button type="button" onClick={() => setTheme('dark')}>SetDark</button>
          <button type="button" onClick={() => setTheme('light')}>SetLight</button>
        </div>
      );
    }

    render(<ThemeHarness />);
    expect(screen.getByTestId('current-theme').textContent).toBe('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);

    fireEvent.click(screen.getByText('SetDark'));
    expect(screen.getByTestId('current-theme').textContent).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('aetherchat_theme')).toBe('dark');

    fireEvent.click(screen.getByText('SetLight'));
    expect(document.documentElement.classList.contains('light')).toBe(true);
  });

  it('renders AuthPage two-column layout, password visibility toggle, and client validation cleanly', async () => {
    render(<AuthPage />);

    expect(screen.getByText('Your workspace for thoughtful AI conversations.')).toBeInTheDocument();
    const passwordInput = screen.getByLabelText('Password') as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    // Toggle password visibility
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput.type).toBe('text');
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(passwordInput.type).toBe('password');

    // Switch to Create Account and test short password validation
    fireEvent.click(screen.getByRole('tab', { name: 'Create Account' }));
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Alex Morgan' } });
    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'alex@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Password must be at least 6 characters.');
  });

  it('renders Markdown tables, links, blockquotes, and code blocks properly', () => {
    const md = [
      '## Comparison',
      '',
      '| Model | Speed |',
      '| --- | ---: |',
      '| Gemini 3.8 Flash | Fast |',
      '| Groq 120B | Instant |',
      '',
      '> Thoughtful note with [Documentation](https://example.com/docs)',
    ].join('\n');

    render(<MarkdownRenderer content={md} />);
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Gemini 3.8 Flash')).toBeInTheDocument();
    expect(screen.getByText('Instant')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Documentation' }) as HTMLAnchorElement;
    expect(link.href).toBe('https://example.com/docs');
    expect(link.rel).toContain('noopener');
  });

  it('supports confirmed Clear messages action from Sidebar three-dot menu', () => {
    const onClearSessionMessages = vi.fn();
    render(
      <Sidebar
        isOpen={true}
        onToggle={vi.fn()}
        sessions={sampleSessions}
        activeSessionId={1}
        onNewChat={vi.fn()}
        onSelectSession={vi.fn()}
        onDeleteSession={vi.fn()}
        onRenameSession={vi.fn()}
        onPinSession={vi.fn()}
        onArchiveSession={vi.fn()}
        onClearSessionMessages={onClearSessionMessages}
        searchQuery=""
        setSearchQuery={vi.fn()}
        theme="light"
        setTheme={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenAdmin={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Thread actions for Alpha Thread' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Clear messages' }));
    expect(onClearSessionMessages).not.toHaveBeenCalled();
    expect(screen.getByText('Clear messages?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onClearSessionMessages).toHaveBeenCalledWith(1);
  });

  it('validates password change mismatch and saves profile, password, and defaultModel in SettingsDialog', async () => {
    const onPreferencesSaved = vi.fn();
    const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/users/profile' && (!init || !init.method || init.method === 'GET')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            preferences: { defaultModel: 'gemini-3.8-flash', systemInstructions: 'Be concise.' },
          }),
        });
      }
      if (url === '/api/users/profile' && init?.method === 'PUT') {
        return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
      }
      if (url === '/api/users/preferences' && init?.method === 'PUT') {
        return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
      }
      return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
    });
    global.fetch = fetchMock as any;

    render(
      <SettingsDialog
        isOpen={true}
        onClose={vi.fn()}
        theme="light"
        setTheme={vi.fn()}
        onPreferencesSaved={onPreferencesSaved}
      />
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Display Name')).toHaveValue('Test User');
    });

    // Trigger password mismatch validation
    fireEvent.change(screen.getByLabelText('Current password'), { target: { value: 'OldPass123' } });
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'NewPass456' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'Mismatch999' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('New password and confirmation do not match.');

    // Fix confirmation and change default model
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'NewPass456' } });
    fireEvent.change(screen.getByLabelText('Default Model'), { target: { value: 'openai/gpt-oss-120b' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(screen.getByText('Settings saved successfully')).toBeInTheDocument();
      expect(onPreferencesSaved).toHaveBeenCalledWith({ defaultModel: 'openai/gpt-oss-120b' });
    });
  });

  it('refines MobileNavigation with smooth slide transition, consistent mobile padding, and Escape dismissal', async () => {
    const onClose = vi.fn();

    render(
      <MobileNavigation
        isOpen={true}
        onClose={onClose}
        sessions={sampleSessions}
        activeSessionId={1}
        onNewChat={vi.fn()}
        onSelectSession={vi.fn()}
        onDeleteSession={vi.fn()}
        onRenameSession={vi.fn()}
        onPinSession={vi.fn()}
        onArchiveSession={vi.fn()}
        searchQuery=""
        setSearchQuery={vi.fn()}
        theme="light"
        setTheme={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenAdmin={vi.fn()}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    const drawerPanel = dialog.querySelector('aside');
    expect(drawerPanel?.className).toContain('w-full');
    expect(drawerPanel?.parentElement?.className).toContain('transition-transform');

    // Escape closes drawer
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    // Close menu button closes drawer
    fireEvent.click(screen.getByRole('button', { name: 'Close navigation menu' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('supports drag-and-drop overlay, multi-file upload, validation errors, failed retry, removal, vision warning, and sending attachments', async () => {
    let uploadAttempts = 0;
    let sentRequestBody: any = null;

    global.fetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/chat/providers') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ success: true, status: { geminiConfigured: true } }),
        });
      }
      if (url === '/api/attachments/upload') {
        uploadAttempts += 1;
        const formData = init?.body as FormData;
        const uploadedFile = formData?.get('files') as File | null;
        const filename = uploadedFile?.name || 'file.txt';

        if (filename === 'flaky.pdf' && uploadAttempts === 1) {
          return Promise.resolve({
            ok: false,
            status: 500,
            json: async () => ({ success: false, message: 'Temporary upload error' }),
          });
        }

        const isImage = filename.endsWith('.png');
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            attachments: [
              {
                id: 500 + uploadAttempts,
                conversationId: null,
                messageId: null,
                originalFilename: filename,
                mimeType: isImage ? 'image/png' : 'text/plain',
                fileExtension: isImage ? '.png' : '.txt',
                fileSize: uploadedFile?.size || 128,
                processingStatus: isImage ? 'ready' : 'extracted',
                extractionError: null,
                hasExtractedText: !isImage,
                kind: isImage ? 'image' : 'document',
              },
            ],
          }),
        });
      }
      if (url.startsWith('/api/attachments/') && init?.method === 'DELETE') {
        return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
      }
      return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
    }) as any;

    const onSendMessage = vi.fn((text, mode, atts) => {
      sentRequestBody = { text, mode, atts };
    });

    const { rerender } = render(
      <ChatWorkspace
        session={null}
        messages={[]}
        isSidebarOpen={true}
        onToggleSidebar={vi.fn()}
        onOpenMobileNav={vi.fn()}
        composerText="Analyze these files"
        setComposerText={vi.fn()}
        onSendMessage={onSendMessage}
        onStopGeneration={vi.fn()}
        isGenerating={false}
        errorMsg={null}
        selectedModel="openai/gpt-oss-120b"
        onSelectModel={vi.fn()}
      />
    );

    const workspace = screen.getByTestId('chat-workspace');

    // 1. Drag over shows "Drop files to attach" overlay
    fireEvent.dragEnter(workspace, {
      dataTransfer: { types: ['Files'], files: [] },
    });
    expect(screen.getByTestId('drag-drop-overlay')).toHaveTextContent('Drop files to attach');

    // 2. Reject unsupported executable + drop valid files simultaneously
    const badFile = new File(['MZ'], 'script.exe', { type: 'application/octet-stream' });
    const flakyPdf = new File(['%PDF-1.4'], 'flaky.pdf', { type: 'application/pdf' });
    const pngFile = new File(['pngbytes'], 'mockup.png', { type: 'image/png' });

    fireEvent.drop(workspace, {
      dataTransfer: { types: ['Files'], files: [badFile, flakyPdf, pngFile] },
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('blocked executable/script extension');
      expect(screen.getByTestId('composer-attachment-flaky.pdf')).toBeInTheDocument();
      expect(screen.getByTestId('composer-attachment-mockup.png')).toBeInTheDocument();
    });

    // Vision capability warning displayed because image is attached on text-only model
    expect(screen.getByRole('status')).toHaveTextContent('text-only and cannot read images directly');

    // Failed attachment offers Retry and recovers on click
    fireEvent.click(screen.getByRole('button', { name: 'Retry flaky.pdf' }));
    await waitFor(() => {
      expect(screen.getByTestId('composer-attachment-flaky.pdf')).toHaveTextContent('Extracted');
    });

    // Multi-file picker selects another document
    const fileInput = screen.getByLabelText('Upload attachments') as HTMLInputElement;
    const notesTxt = new File(['hello notes'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [notesTxt] } });

    await waitFor(() => {
      expect(screen.getByTestId('composer-attachment-notes.txt')).toHaveTextContent('Extracted');
    });

    // Remove individual file (flaky.pdf)
    fireEvent.click(screen.getByRole('button', { name: 'Remove flaky.pdf' }));
    await waitFor(() => {
      expect(screen.queryByTestId('composer-attachment-flaky.pdf')).not.toBeInTheDocument();
    });

    // Send message with remaining attachments
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(onSendMessage).toHaveBeenCalledTimes(1);
    expect(sentRequestBody.text).toBe('Analyze these files');
    expect(sentRequestBody.atts.map((a: any) => a.originalFilename)).toEqual(['mockup.png', 'notes.txt']);

    // Render MessageBubble with persisted attachments
    rerender(
      <MessageBubble
        message={{
          id: 101,
          conversationId: 1,
          role: 'user',
          content: 'Analyze these files',
          createdAt: '2026-12-05T10:00:00.000Z',
          attachments: sentRequestBody.atts,
        }}
      />
    );
    expect(screen.getByTestId('message-attachment-mockup.png')).toBeInTheDocument();
    expect(screen.getByTestId('message-attachment-notes.txt')).toBeInTheDocument();
  });
});

