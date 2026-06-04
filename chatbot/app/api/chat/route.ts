import type { NextRequest } from 'next/server';
import type Anthropic from '@anthropic-ai/sdk';
import client from '@/lib/anthropic';
import { TOOLS } from '@/lib/tools';
import { buildSystemPrompt } from '@/lib/system-prompt';
import { queryData, querySummary, getDictionary } from '@/lib/csv-store';

export const runtime = 'nodejs';
export const maxDuration = 120;

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

type AnthropicMessage = Anthropic.MessageParam;

function buildAnthropicMessages(chatMessages: ChatMessage[]): AnthropicMessage[] {
  const total = chatMessages.length;
  const cacheWindowStart = Math.max(0, total - 4);

  return chatMessages.map((msg, i) => {
    const isLatestUser = i === total - 1 && msg.role === 'user';
    const shouldCache = !isLatestUser && i >= cacheWindowStart;

    if (!shouldCache) {
      return { role: msg.role as 'user' | 'assistant', content: msg.content };
    }
    return {
      role: msg.role as 'user' | 'assistant',
      content: [
        {
          type: 'text' as const,
          text: msg.content,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          cache_control: { type: 'ephemeral' } as any,
        },
      ],
    };
  });
}

async function executeTool(
  name: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  input: Record<string, any>,
): Promise<unknown> {
  if (name === 'query_inventory_data') {
    return queryData({
      filters: input.filters,
      groupBy: input.groupBy,
      metrics: input.metrics,
      limit: input.limit ?? 50,
      sortBy: input.sortBy,
      sortDir: input.sortDir ?? 'desc',
    });
  }
  if (name === 'query_summary_data') {
    return querySummary({
      filters: input.filters,
      sortBy: input.sortBy,
      sortDir: input.sortDir ?? 'desc',
      limit: input.limit ?? 50,
    });
  }
  return { error: `Unknown tool: ${name}` };
}

export async function POST(req: NextRequest) {
  const { messages }: { messages: ChatMessage[] } = await req.json();
  const signal = req.signal;

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      // Close stream when client aborts
      signal.addEventListener('abort', () => {
        try { controller.close(); } catch { /* already closed */ }
      });

      const send = (payload: object) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch { /* stream closed */ }
      };

      try {
        const dictionary = await getDictionary();
        const systemPrompt = buildSystemPrompt(dictionary);
        let anthropicMessages = buildAnthropicMessages(messages);

        // Step: system prompt ready
        send({
          type: 'step',
          icon: '🔑',
          label: 'System prompt ready',
          detail: `Data dictionary injected (${dictionary.length} columns). Prompt caching active.`,
        });

        // Agentic loop
        let iterations = 0;
        while (iterations < 5) {
          iterations++;

          const response = await client.messages.create(
            {
              model: 'claude-sonnet-4-6',
              max_tokens: 4096,
              system: [
                {
                  type: 'text',
                  text: systemPrompt,
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  cache_control: { type: 'ephemeral' } as any,
                },
              ],
              messages: anthropicMessages,
              tools: TOOLS,
            },
            // signal is a RequestOptions arg (2nd param), not a body field
            { signal },
          );

          if (response.stop_reason === 'tool_use') {
            const toolUseBlocks = (response.content as Anthropic.ContentBlock[]).filter(
              (b): b is Anthropic.ToolUseBlock => b.type === 'tool_use',
            );

            const toolResults: Anthropic.ToolResultBlockParam[] = [];

            for (const toolUse of toolUseBlocks) {
              // Step: tool call with parameters
              send({
                type: 'step',
                icon: '🔧',
                label: `Tool: ${toolUse.name}`,
                detail: JSON.stringify(toolUse.input, null, 2),
              });

              const result = await executeTool(
                toolUse.name,
                toolUse.input as Record<string, unknown>,
              );

              // Step: tool result with row count
              const rows = Array.isArray(result) ? result.length : '?';
              send({
                type: 'step',
                icon: '📊',
                label: `${toolUse.name} → ${rows} row${rows === 1 ? '' : 's'}`,
              });

              toolResults.push({
                type: 'tool_result',
                tool_use_id: toolUse.id,
                content: JSON.stringify(result),
              });
            }

            anthropicMessages = [
              ...anthropicMessages,
              { role: 'assistant' as const, content: response.content },
              { role: 'user' as const, content: toolResults },
            ];
            continue;
          }

          // Final text response
          const textBlock = (response.content as Anthropic.ContentBlock[]).find(
            (b): b is Anthropic.TextBlock => b.type === 'text',
          );

          if (textBlock) {
            send({ type: 'status', text: 'Generating response…' });
            const words = textBlock.text.split(/(\s+)/);
            for (const word of words) {
              if (signal.aborted) break;
              send({ type: 'delta', text: word });
            }
          }

          send({ type: 'done' });
          controller.close();
          return;
        }

        send({ type: 'delta', text: 'Sorry, I could not complete the analysis. Please try again.' });
        send({ type: 'done' });
        controller.close();
      } catch (err) {
        if (signal.aborted) {
          // Client cancelled — close silently, partial content already streamed
          try { controller.close(); } catch { /* already closed */ }
          return;
        }
        const message = err instanceof Error ? err.message : String(err);
        send({ type: 'error', text: message });
        send({ type: 'done' });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
