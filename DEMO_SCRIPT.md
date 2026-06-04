# Demo Script: Inventory Risk Analyzer — Product Walkthrough (~4:45)

> **Format:** Video script. Speaker lines are read aloud. `[SCREEN]` cues are for the presenter/editor.
> **Target audience:** e-Commerce ops, category managers, supply chain leads, B2B SaaS buyers.
> **Pacing:** ~140 wpm → ~4:40 spoken + screen transitions.

---

## SEGMENT 1 — The Problem Hook (0:00–0:22)

When a quick-commerce brand runs a flash sale, category managers face one urgent question:
**"Is my inventory going to hold?"**

Right now, that answer lives buried in spreadsheets, pivot tables, and gut instinct.
By the time someone has a clear picture, the promo is halfway done — and the damage is already happening.

We built a different kind of tool. An AI inventory analyst that reads your data,
thinks through it in real time, and gives you a clear answer in seconds.

---

## SEGMENT 2 — What Was Built, and How (0:22–0:58)

`[SCREEN: Show Claude Code terminal or a quick montage of code being generated]`

This was built entirely using **Claude Code** — Anthropic's AI-powered coding tool.
Not scaffolded by hand. Not assembled from templates.
We described what we needed, iterated with the tool, and had a working application in a single focused session.

The stack is straightforward:
- **Next.js** for a fast, production-ready front end
- **The Anthropic Claude API** for the AI layer — with streaming, tool use, and prompt caching
- A **725,000-row synthetic dataset** modelled on Zepto's inventory structure:
  168 SKUs, 6 Indian cities, 14 product categories, tracked across 45 days and four intraday time slots — Breakfast, Lunch, Evening, Late Night.

The CSV never leaves the server. The model never sees the raw data.
It asks for what it needs through a query tool — and gets back exactly that.

---

## SEGMENT 3 — Live Demo (0:58–4:05)

`[SCREEN: Open app at localhost:3000 — clean light-themed UI fills the frame]`

Here's the application. Clean, minimal interface — deliberately Perplexity-inspired.
Thread history on the left. The conversation panel on the right. Let's use it.

---

### Ask the first question

`[SCREEN: Click the suggestion chip OR type in the input bar:]`
> *"What is the inventory health for Beverages in Mumbai under Deep promo?"*

Watch the **Thinking panel** above the response before the answer arrives.

`[SCREEN: ThinkingPanel expands — point to each step as you narrate]`

The model isn't just generating text. It's working through a plan:
- First, it loads the system prompt — the full data dictionary is injected and **cached**, so we don't re-send it on every turn.
- Then it decides to call the `query_inventory_data` tool — and you can see the **exact parameters it chose**: city Mumbai, category Beverages, promo intensity Deep.
- It ran that filter against 725,000 rows and got back **1,156 matching records**.

Every step is visible. Every decision is auditable.

`[SCREEN: Bar chart renders below the thinking panel]`

The result: all 1,156 observed slots are **Healthy** — no stockouts.
But the implied risk score sits at **70 out of 100**.

Deep promos are stretching the inventory buffer, even if nothing has broken yet.
**That's the signal you'd miss in a standard dashboard.**

---

### Multi-turn follow-up

`[SCREEN: Type in input bar:]`
> *"Which categories across all cities have the highest average stockout risk under Deep promo?"*

No context reset. No re-uploading data. The conversation history is **prompt-cached** —
the model picks up exactly where it left off.

`[SCREEN: Table renders — show sortable columns]`

The model groups by city and category, computes average risk scores, and returns a **sortable table**.
Click any column header to re-rank. Click the CSV button to download it for your team.

---

### Thread management — Spaces

`[SCREEN: Sidebar — click "Create a Space", type "Promo Analysis Q2", press Enter]`

Now a workflow feature. I can create a **Space** — a project folder for related conversations.
I'll call this one "Promo Analysis Q2."

`[SCREEN: Click the ⋯ menu on the thread → Move to Space → Promo Analysis Q2]`

Every question I asked is now organized under that space —
preserved, labeled, and ready to share with the team.

---

### Stop mid-generation

`[SCREEN: Start sending a question, then immediately click the red Stop button]`

If a query is taking too long, or you realise you asked the wrong question —
the **Stop button** cancels generation mid-stream.
The partial answer stays on screen. No lost context. Start fresh immediately.

---

### Export as PDF

`[SCREEN: Click the PDF button in the header → browser print dialog appears]`

When you're ready to share findings — charts, tables, and written analysis included —
one click opens the browser's print dialog.
**Save as PDF. Done.** No third-party export tool. No reformatting.

---

## SEGMENT 4 — What This Demonstrates (4:05–4:45)

`[SCREEN: Fade to clean slide or back to the app overview]`

What you just saw was a **working internal analytics tool**, built from scratch with AI-assisted coding.

Three layers made it possible:

| Layer | What it does |
|---|---|
| **Data layer** | 185 MB CSV queried server-side — zero database setup |
| **AI layer** | Claude with prompt caching, tool use, and a streaming agentic loop |
| **UX layer** | Perplexity-style interface with thread history, spaces, and exportable outputs |

The result is a conversational analyst that a category manager can actually sit down and use —
without SQL, without a BI tool, and without waiting for a data team.

This is what modern B2B internal tooling looks like.
**Fast to build. Grounded in your data. Designed around the questions that matter.**

The architecture is documented. The code is open.
If you're building something like this for your team — let's talk.

---

## Production Notes for Editor

| Timestamp | Visual Cue |
|---|---|
| 0:00–0:22 | B-roll: spreadsheets, Zepto delivery, category manager at screen |
| 0:22–0:58 | Screen: Claude Code terminal or fast-forward code gen montage |
| 0:58–1:20 | Screen: App landing page, zoom into input bar |
| 1:20–2:00 | Screen: Thinking panel expanding — use slow zoom + callout overlays |
| 2:00–2:30 | Screen: Bar chart render — highlight risk score callout |
| 2:30–3:00 | Screen: Multi-turn question → table renders |
| 3:00–3:20 | Screen: Sidebar → Space creation → Move thread |
| 3:20–3:35 | Screen: Stop button click — brief, punchy cut |
| 3:35–3:55 | Screen: PDF export → print dialog |
| 3:55–4:45 | Slide: Three-layer summary table + CTA |
