'use client';

import { useEffect, useRef, type RefObject } from 'react';
import MessageBubble from './MessageBubble';
import type { ThinkingStep } from './ThinkingPanel';

export type { ThinkingStep };

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  status?: string;
  isStreaming?: boolean;
  steps?: ThinkingStep[];
}

interface Props {
  messages: Message[];
  contentRef?: RefObject<HTMLDivElement | null>;
}

export default function ChatWindow({ messages, contentRef }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center px-8 py-16 gap-4 bg-white">
        <div className="text-5xl">📦</div>
        <h2 className="text-xl font-semibold text-gray-900">Zepto Inventory Risk Analyst</h2>
        <p className="text-sm text-gray-500 max-w-md leading-relaxed">
          Ask questions about inventory health, stockout risk, and promotional discount impacts
          across SKUs, cities, and time bands on the Zepto platform.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 w-full max-w-xl">
          {[
            { icon: '📊', text: 'Charts & visualizations' },
            { icon: '📋', text: 'Sortable data tables' },
            { icon: '⬇️', text: 'Downloadable outputs' },
            { icon: '🔒', text: 'Grounded in your CSV data' },
          ].map((f) => (
            <div
              key={f.text}
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600 flex items-center gap-2"
            >
              <span>{f.icon}</span> {f.text}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div ref={contentRef} className="flex-1 overflow-y-auto px-4 py-6 bg-white">
      <div className="max-w-3xl mx-auto">
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            role={msg.role}
            content={msg.content}
            status={msg.status}
            isStreaming={msg.isStreaming}
            steps={msg.steps}
          />
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
