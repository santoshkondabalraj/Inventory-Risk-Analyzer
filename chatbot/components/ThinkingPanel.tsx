'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

export interface ThinkingStep {
  icon: string;
  label: string;
  detail?: string;
  ts: number;
}

interface Props {
  steps: ThinkingStep[];
  isStreaming?: boolean;
}

function formatElapsed(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function StepRow({ step, elapsed, isLast, isStreaming }: {
  step: ThinkingStep;
  elapsed: number;
  isLast: boolean;
  isStreaming?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="text-xs">
      <button
        className="flex w-full items-center gap-2 px-2 py-1 rounded hover:bg-gray-100 text-left transition-colors"
        onClick={() => step.detail && setExpanded((v) => !v)}
        style={{ cursor: step.detail ? 'pointer' : 'default' }}
      >
        <span className="text-sm leading-none shrink-0">{step.icon}</span>
        <span className="flex-1 text-gray-700 font-medium">{step.label}</span>
        {isLast && isStreaming ? (
          <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse shrink-0" />
        ) : (
          <span className="text-gray-400 shrink-0">{formatElapsed(elapsed)}</span>
        )}
        {step.detail && (
          expanded
            ? <ChevronDown size={11} className="text-gray-400 shrink-0" />
            : <ChevronRight size={11} className="text-gray-400 shrink-0" />
        )}
      </button>
      {expanded && step.detail && (
        <pre className="mx-2 mb-1 mt-0.5 rounded bg-gray-100 px-3 py-2 text-[10px] text-gray-600 overflow-x-auto whitespace-pre-wrap break-all">
          {step.detail}
        </pre>
      )}
    </div>
  );
}

export default function ThinkingPanel({ steps, isStreaming }: Props) {
  const [open, setOpen] = useState(false);
  const t0 = steps[0]?.ts ?? 0;

  return (
    <div className="mb-3 rounded-lg border border-gray-200 bg-gray-50 overflow-hidden">
      {/* Header / toggle */}
      <button
        className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-gray-100 transition-colors"
        onClick={() => setOpen((v) => !v)}
      >
        {open
          ? <ChevronDown size={13} className="text-gray-400 shrink-0" />
          : <ChevronRight size={13} className="text-gray-400 shrink-0" />}
        <span className="text-xs font-semibold text-gray-600">
          {isStreaming && !open ? 'Thinking…' : `${steps.length} step${steps.length !== 1 ? 's' : ''}`}
        </span>
        {isStreaming && (
          <span className="flex gap-0.5 ml-1">
            {[0, 150, 300].map((d) => (
              <span
                key={d}
                className="w-1 h-1 rounded-full bg-teal-500 animate-bounce"
                style={{ animationDelay: `${d}ms` }}
              />
            ))}
          </span>
        )}
      </button>

      {/* Steps list */}
      {open && (
        <div className="px-1 pb-1 border-t border-gray-200">
          {steps.map((step, i) => (
            <StepRow
              key={i}
              step={step}
              elapsed={step.ts - t0}
              isLast={i === steps.length - 1}
              isStreaming={isStreaming}
            />
          ))}
        </div>
      )}
    </div>
  );
}
