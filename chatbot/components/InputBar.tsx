'use client';

import { useState, useRef, type KeyboardEvent } from 'react';
import { Send, Square } from 'lucide-react';

interface Props {
  onSend: (text: string) => void;
  onStop: () => void;
  disabled: boolean;
}

const SUGGESTIONS = [
  'What is the inventory health for Beverages in Mumbai under Deep promo?',
  'Show me top 10 SKUs by implied stockout risk in Bengaluru',
  'Compare average discount percent vs stockout risk across all cities',
  'Which categories have Low Stock during Weekend Festival slots?',
];

export default function InputBar({ onSend, onStop, disabled }: Props) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const submit = () => {
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const handleInput = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  return (
    <div className="border-t border-gray-200 bg-white px-4 py-3">
      {/* Suggestion chips — hidden while loading */}
      {!value && !disabled && (
        <div className="flex flex-wrap gap-2 mb-3">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => { setValue(s); textareaRef.current?.focus(); }}
              className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs text-gray-600 hover:border-teal-400 hover:bg-teal-50 hover:text-teal-700 transition-colors"
            >
              {s.length > 55 ? s.slice(0, 55) + '…' : s}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-end gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 focus-within:border-teal-400 focus-within:bg-white transition-colors shadow-sm">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => { setValue(e.target.value); handleInput(); }}
          onKeyDown={handleKey}
          disabled={disabled}
          placeholder="Ask about inventory health, stockout risk, promo impact…"
          className="flex-1 resize-none bg-transparent text-sm text-gray-900 placeholder-gray-400 outline-none"
          style={{ maxHeight: '160px' }}
        />

        {disabled ? (
          /* Stop button replaces send while loading */
          <button
            onClick={onStop}
            className="flex items-center gap-1.5 rounded-lg bg-red-500 hover:bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors shrink-0"
            title="Stop generation"
          >
            <Square size={12} fill="currentColor" />
            Stop
          </button>
        ) : (
          <button
            onClick={submit}
            disabled={!value.trim()}
            className="rounded-lg p-1.5 text-gray-400 hover:text-teal-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Send size={18} />
          </button>
        )}
      </div>
      <p className="mt-1.5 text-center text-xs text-gray-400">
        Shift+Enter for newline · Powered by Claude with prompt caching
      </p>
    </div>
  );
}
