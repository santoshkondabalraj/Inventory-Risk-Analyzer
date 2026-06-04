'use client';

import { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import ChartRenderer, { type ChartConfig } from './ChartRenderer';
import TableRenderer, { type TableConfig } from './TableRenderer';
import ThinkingPanel, { type ThinkingStep } from './ThinkingPanel';

interface Props {
  role: 'user' | 'assistant';
  content: string;
  status?: string;
  isStreaming?: boolean;
  steps?: ThinkingStep[];
}

interface Segment {
  type: 'text' | 'chart' | 'table';
  value: string | ChartConfig | TableConfig;
}

function parseContent(raw: string): Segment[] {
  const segments: Segment[] = [];
  const fenceRe = /```(chart-json|table-json)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRe.exec(raw)) !== null) {
    const before = raw.slice(lastIndex, match.index).trim();
    if (before) segments.push({ type: 'text', value: before });

    try {
      const parsed = JSON.parse(match[2]);
      segments.push({ type: match[1] === 'chart-json' ? 'chart' : 'table', value: parsed });
    } catch {
      segments.push({ type: 'text', value: match[0] });
    }

    lastIndex = match.index + match[0].length;
  }

  const tail = raw.slice(lastIndex).trim();
  if (tail) segments.push({ type: 'text', value: tail });
  return segments;
}

export default function MessageBubble({ role, content, status, isStreaming, steps }: Props) {
  const segments = useMemo(() => parseContent(content), [content]);

  if (role === 'user') {
    return (
      <div className="flex justify-end mb-5">
        <div className="max-w-[72%] rounded-2xl rounded-tr-sm bg-teal-600 px-4 py-2.5 text-sm text-white shadow-sm">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-6">
      {/* Thinking panel — shown when steps exist */}
      {steps && steps.length > 0 && (
        <ThinkingPanel steps={steps} isStreaming={isStreaming} />
      )}

      {/* Status line (shown while streaming with no content yet) */}
      {isStreaming && status && !content && (
        <div className="flex items-center gap-2 mb-2 text-xs text-gray-400">
          <span className="flex gap-0.5">
            {[0, 150, 300].map((d) => (
              <span key={d} className="animate-bounce" style={{ animationDelay: `${d}ms` }}>·</span>
            ))}
          </span>
          {status}
        </div>
      )}

      <div className="rounded-2xl rounded-tl-sm bg-white border border-gray-200 px-4 py-3 text-sm text-gray-900 shadow-sm">
        {segments.map((seg, i) => {
          if (seg.type === 'chart') {
            return <ChartRenderer key={i} config={seg.value as ChartConfig} />;
          }
          if (seg.type === 'table') {
            return <TableRenderer key={i} config={seg.value as TableConfig} />;
          }
          return (
            <div key={i} className="prose prose-sm max-w-none prose-gray">
              <ReactMarkdown>{seg.value as string}</ReactMarkdown>
            </div>
          );
        })}
        {/* Blinking cursor only shown while streaming has content */}
        {isStreaming && content && (
          <span className="inline-block w-0.5 h-4 bg-teal-500 animate-pulse ml-0.5 align-middle" />
        )}
        {/* Empty state while streaming hasn't produced content yet */}
        {isStreaming && !content && status && (
          <span className="text-gray-400 text-xs">{status}</span>
        )}
      </div>
    </div>
  );
}
