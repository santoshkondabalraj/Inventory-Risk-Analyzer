'use client';

import { useState, useCallback, useRef } from 'react'; // useRef kept for abortRef
import { Download, FileText } from 'lucide-react';
import ChatWindow, { type Message, type ThinkingStep } from '@/components/ChatWindow';
import InputBar from '@/components/InputBar';
import Sidebar from '@/components/Sidebar';
import { useConversations, type StoredMessage } from '@/hooks/useConversations';

function uid() {
  return Math.random().toString(36).slice(2);
}

export default function Home() {
  const [liveMessages, setLiveMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const {
    spaces, threads, activeThreadId, activeThread,
    createThread, selectThread, updateThreadMessages, deleteThread, moveThread, startNewThread,
    createSpace, renameSpace, deleteSpace, toggleSpaceCollapsed,
  } = useConversations();

  const handleSelectThread = useCallback((threadId: string) => {
    selectThread(threadId);
    const thread = threads.find((t) => t.id === threadId);
    if (thread) {
      setLiveMessages(
        thread.messages.map((m) => ({ id: uid(), role: m.role, content: m.content })),
      );
    }
  }, [selectThread, threads]);

  const handleNewThread = useCallback(() => {
    startNewThread();
    setLiveMessages([]);
  }, [startNewThread]);

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleSend = useCallback(
    async (text: string) => {
      if (loading) return;

      const controller = new AbortController();
      abortRef.current = controller;

      const userMsgId = uid();
      const assistantId = uid();

      let threadId = activeThreadId;
      if (!threadId) {
        threadId = createThread(text);
      }

      const userMsg: Message = { id: userMsgId, role: 'user', content: text };
      const assistantPlaceholder: Message = {
        id: assistantId,
        role: 'assistant',
        content: '',
        status: 'Connecting…',
        isStreaming: true,
        steps: [],
      };

      const nextLive = [...liveMessages, userMsg, assistantPlaceholder];
      setLiveMessages(nextLive);
      setLoading(true);

      const history: StoredMessage[] = [...liveMessages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      let accumulatedText = '';
      let wasStopped = false;

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: history }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            try {
              const data = JSON.parse(line.slice(6));

              if (data.type === 'step') {
                const step: ThinkingStep = {
                  icon: data.icon,
                  label: data.label,
                  detail: data.detail,
                  ts: Date.now(),
                };
                setLiveMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, steps: [...(m.steps ?? []), step] }
                      : m,
                  ),
                );
              } else if (data.type === 'status') {
                setLiveMessages((prev) =>
                  prev.map((m) => m.id === assistantId ? { ...m, status: data.text } : m),
                );
              } else if (data.type === 'delta') {
                accumulatedText += data.text;
                const snap = accumulatedText;
                setLiveMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, content: snap, isStreaming: true } : m,
                  ),
                );
              } else if (data.type === 'error') {
                setLiveMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: `**Error:** ${data.text}`, isStreaming: false, status: undefined }
                      : m,
                  ),
                );
              } else if (data.type === 'done') {
                setLiveMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, isStreaming: false, status: undefined } : m,
                  ),
                );
              }
            } catch { /* malformed SSE line */ }
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          // User stopped — finalize partial content gracefully
          wasStopped = true;
          setLiveMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: accumulatedText || '_(generation stopped)_',
                    isStreaming: false,
                    status: undefined,
                  }
                : m,
            ),
          );
        } else {
          const msg = err instanceof Error ? err.message : String(err);
          setLiveMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: `**Connection error:** ${msg}`, isStreaming: false, status: undefined }
                : m,
            ),
          );
        }
      } finally {
        abortRef.current = null;
        setLoading(false);

        if (threadId && (accumulatedText || wasStopped)) {
          const finalMessages: StoredMessage[] = [
            ...liveMessages.map((m) => ({ role: m.role, content: m.content })),
            { role: 'user' as const, content: text },
            { role: 'assistant' as const, content: accumulatedText },
          ];
          updateThreadMessages(threadId, finalMessages);
        }
      }
    },
    [loading, liveMessages, activeThreadId, createThread, updateThreadMessages],
  );

  const downloadConversation = () => {
    const text = liveMessages
      .map((m) => `[${m.role.toUpperCase()}]\n${m.content}`)
      .join('\n\n---\n\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.download = `zepto-chat-${new Date().toISOString().slice(0, 10)}.txt`;
    a.href = url;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPDF = () => {
    window.print();
  };

  return (
    <div className="flex h-full bg-white">
      {/* Left sidebar */}
      <Sidebar
        spaces={spaces}
        threads={threads}
        activeThreadId={activeThreadId}
        onSelectThread={handleSelectThread}
        onNewThread={handleNewThread}
        onDeleteThread={deleteThread}
        onMoveThread={moveThread}
        onCreateSpace={createSpace}
        onRenameSpace={renameSpace}
        onDeleteSpace={deleteSpace}
        onToggleSpace={toggleSpaceCollapsed}
      />

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header — hidden in print */}
        <header className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-white shrink-0 print:hidden">
          <div>
            <h1 className="text-sm font-semibold text-gray-900">
              {activeThread?.title ?? 'New Thread'}
            </h1>
            <p className="text-xs text-gray-400">Zepto Inventory Risk Analyst · prompt-cached</p>
          </div>
          {liveMessages.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={downloadConversation}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-gray-500 hover:text-teal-700 hover:bg-teal-50 border border-gray-200 hover:border-teal-300 transition-colors"
                title="Export as plain text"
              >
                <Download size={13} />
                TXT
              </button>
              <button
                onClick={handleExportPDF}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-gray-500 hover:text-teal-700 hover:bg-teal-50 border border-gray-200 hover:border-teal-300 transition-colors"
                title="Export as PDF (browser print dialog)"
              >
                <FileText size={13} />
                PDF
              </button>
            </div>
          )}
        </header>

        {/* Chat */}
        <ChatWindow messages={liveMessages} />

        {/* Input — hidden in print */}
        <div className="print:hidden">
          <InputBar onSend={handleSend} onStop={handleStop} disabled={loading} />
        </div>
      </div>
    </div>
  );
}
