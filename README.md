# Inventory Risk Analyzer

An AI-powered inventory health chatbot for quick-commerce platforms. Ask natural-language questions about SKU-level inventory, stockout risk, and promotional discount impact — get back grounded answers with interactive charts, sortable tables, and downloadable exports.

Built with **Claude Code** and the **Anthropic Claude API** in a single focused session.

---

## What it does

Category managers and supply chain teams at quick-commerce companies (like Zepto) need to understand in real time how promotional discounts affect inventory health — without SQL, without a BI tool, and without waiting for a data team.

This app puts a conversational AI analyst on top of a 725,000-row synthetic Zepto inventory dataset. Ask a question, get a chart. Ask a follow-up, get a table. Export to PDF. Done.

---

## Demo questions to try

- *"What is the inventory health for Beverages in Mumbai under Deep promo?"*
- *"Which categories have the highest stockout risk in Bengaluru on weekends?"*
- *"What is the reorder threshold for Amla across all cities?"*
- *"Compare average discount percent vs implied stockout risk across all cities"*
- *"Show me top 10 SKUs by days of cover under Light promo in Delhi NCR"*

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                  Next.js 16 (App Router)             │
│                                                      │
│  ┌──────────────┐     ┌──────────────────────────┐  │
│  │   Sidebar    │     │      Chat Window          │  │
│  │  - Spaces    │     │  - Thinking Panel         │  │
│  │  - Threads   │     │  - Charts (Recharts)      │  │
│  │  - History   │     │  - Sortable Tables        │  │
│  └──────────────┘     └──────────────────────────┘  │
│                                                      │
│         POST /api/chat  (Server-Sent Events)         │
│  ┌───────────────────────────────────────────────┐  │
│  │           Agentic Loop (max 5 turns)           │  │
│  │                                               │  │
│  │  Claude claude-sonnet-4-6 ──► tool_use?        │  │
│  │       ▲                          │            │  │
│  │       │                  ┌───────▼──────────┐ │  │
│  │       └──tool_result─────│  CSV Query Engine│ │  │
│  │                          │  (papaparse,     │ │  │
│  │                          │   725K rows,     │ │  │
│  │                          │   in-memory)     │ │  │
│  │                          └──────────────────┘ │  │
│  └───────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

### Key design decisions

| Decision | Rationale |
|---|---|
| Server-side CSV query via tool use | 185 MB file — too large to send to Claude; the model asks for what it needs |
| Prompt caching (`ephemeral`) | System prompt + data dictionary cached on every turn; conversation history cached up to 3 prior turns — reduces token cost ~70-80% from turn 2 onward |
| SSE streaming | Real-time status updates while the agentic loop is running |
| `chart-json` / `table-json` fences | Claude emits structured JSON inside fenced blocks; the frontend parses and renders them as interactive Recharts/table components |
| localStorage thread persistence | No database needed; threads and spaces survive page refresh |

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.2 (App Router, TypeScript) |
| AI | Anthropic Claude API (`claude-sonnet-4-6`) via `@anthropic-ai/sdk` |
| CSV parsing | `papaparse` — streaming server-side parse with global singleton cache |
| Charts | `recharts` — bar, line, pie; SVG export to PNG |
| Styling | Tailwind CSS v4 |
| Icons | `lucide-react` |
| Persistence | `localStorage` (threads + spaces) |

---

## Dataset

Synthetic Zepto-style inventory dataset generated in `datagenerator/`.

| File | Rows | Description |
|---|---|---|
| `zepto_synthetic_combined_sku_daily_inventory_pricing.csv` | 725,760 | Main fact table: slot-level inventory & pricing per SKU per day |
| `zepto_synthetic_combined_summary.csv` | 376 | Pre-aggregated: city × category × promoIntensity × inventoryHealth |
| `zepto_synthetic_combined_data_dictionary.csv` | 33 | Column definitions injected into the system prompt |

**Coverage:** 168 SKUs · 6 cities (Bengaluru, Chennai, Delhi NCR, Hyderabad, Mumbai, Pune) · 14 categories · 45 days · 4 time bands (Breakfast / Lunch / Evening / Late Night)

**Key columns:** `inventoryHealth`, `impliedStockoutRisk`, `reorderPointUnits`, `leadTimeHours`, `daysOfCoverAtSlotDemand`, `promoIntensity`, `discountPercent`, `openingInventoryUnits`, `closingInventoryUnits`

> The CSV files are excluded from this repo (`.gitignore`) due to size. Run `datagenerator/generate_zepto_combined.py` to regenerate them locally.

---

## Features

### Conversational AI analyst
- Natural language questions mapped to server-side CSV queries via Anthropic tool use
- Multi-turn conversations with prompt caching — no context reset between follow-ups
- Filters by city, category, SKU name (partial match), promo intensity, day type, time band, date range, and more

### Transparent reasoning — Thinking Panel
Every assistant response shows a collapsible step trace:
- 🔑 System prompt loaded (column count, cache status)
- 🔧 Tool called (with expandable JSON parameters)
- 📊 Tool result (row count returned)

### Multi-format outputs
| Format | Download |
|---|---|
| Bar / Line / Pie chart | PNG via SVG export |
| Sortable data table | CSV |
| Full conversation | TXT or PDF (browser print) |

### Thread & Space management
- Conversation history persisted in browser localStorage
- Organize threads into named **Spaces** (project folders)
- Move threads between spaces, rename, delete

### Generation controls
- **Stop button** — cancels mid-stream; partial response preserved
- AbortController propagated through to the Anthropic SDK call

---

## Project structure

```
InventoryRiskAnalyzer/
├── chatbot/                        ← Next.js app
│   ├── app/
│   │   ├── api/chat/route.ts       ← SSE streaming endpoint + agentic loop
│   │   ├── page.tsx                ← Main chat page
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── Sidebar.tsx             ← Thread & Space nav
│   │   ├── ChatWindow.tsx          ← Message list
│   │   ├── MessageBubble.tsx       ← Text / chart / table parser
│   │   ├── ThinkingPanel.tsx       ← Collapsible step trace
│   │   ├── ChartRenderer.tsx       ← Recharts wrapper + PNG download
│   │   ├── TableRenderer.tsx       ← Sortable table + CSV download
│   │   └── InputBar.tsx            ← Textarea + Send/Stop button
│   ├── hooks/
│   │   └── useConversations.ts     ← localStorage thread/space state
│   ├── lib/
│   │   ├── csv-store.ts            ← CSV loader + in-memory query engine
│   │   ├── tools.ts                ← Anthropic tool definitions
│   │   ├── system-prompt.ts        ← System prompt builder (injects dict)
│   │   └── anthropic.ts            ← SDK client singleton
│   ├── .env.local                  ← API key (not committed)
│   └── package.json
├── datagenerator/
│   ├── generate_zepto_combined.py  ← Generates the three CSV files
│   └── *.csv                       ← Generated data (gitignored)
├── CHATBOT_PLAN.md                 ← Architecture plan
└── README.md
```

---

## Getting started

### Prerequisites
- Node.js 18+
- Python 3.10+ with `pandas` and `numpy` (for data generation)
- Anthropic API key — [console.anthropic.com](https://console.anthropic.com)

### 1. Generate the data

```bash
cd datagenerator
pip install pandas numpy
python generate_zepto_combined.py
```

This writes the three CSV files into `datagenerator/`.

### 2. Configure environment

```bash
cd chatbot
cp .env.local.example .env.local   # or create manually
```

Edit `.env.local`:

```
ANTHROPIC_API_KEY=sk-ant-...
DATA_DIR=D:\Mastering-Agentic-AI-Week1\InventoryRiskAnalyzer\datagenerator
```

> `DATA_DIR` must point to the folder containing the generated CSV files.

### 3. Install and run

```bash
cd chatbot
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

On first query, the server parses and caches all CSV files into memory (~5-15 seconds). Subsequent queries are fast.

---

## How the agentic loop works

```
User question
      │
      ▼
Build Anthropic messages (with cache_control on prior turns)
      │
      ▼
Claude decides: answer directly OR call a tool?
      │
      ├── tool_use ──► execute query against 725K-row CSV
      │                      │
      │                 return rows/aggregates as JSON
      │                      │
      └─────────────────► Claude generates final response
                              │
                         Emits chart-json / table-json fences
                              │
                         Frontend renders interactively
```

**Tools available to Claude:**

| Tool | Use case |
|---|---|
| `query_inventory_data` | Filter + aggregate main dataset; supports groupBy, metrics, sorting |
| `query_summary_data` | Fast pre-aggregated summary (376 rows); best for overview questions |

---

## Prompt caching

The system prompt (~1,500 tokens including the full data dictionary) is marked `cache_control: ephemeral` on every request. Prior conversation turns (up to 3) are also cached. This means:

- **Turn 1:** full input tokens billed, cache written
- **Turn 2+:** ~70-80% of tokens served from cache at 10% of the standard rate

The 4-block cache limit (Anthropic) is respected: 1 system + 3 conversation turns maximum.

---

## License

MIT
