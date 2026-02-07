# ClayFlow — Clay.com Clone: Full Architecture Plan

## What is Clay?
Clay is a **"spreadsheet that fills itself"** — a data enrichment + sales automation platform. Think: Google Sheets meets CRM meets AI agent. Users build tables of leads/companies, then enrich them with data from 150+ providers, use AI to write personalized outreach, and push results to CRMs/email tools.

**Clay charges $149-$800/mo.** This is a $500M+ valued company. A solid open-source/indie clone has massive demand.

---

## Core Product: What We're Building

### The Big Picture
A full-stack web app with a **spreadsheet-like UI** where users can:
1. **Import** leads (CSV, manual entry, or scrape from web)
2. **Enrich** each row with data from multiple sources (AI + APIs)
3. **Automate** workflows with conditional logic
4. **Generate** personalized outreach using AI
5. **Export** enriched data to CRM, CSV, or email tools

---

## Tech Stack

### Frontend
| Layer | Tech | Why |
|-------|------|-----|
| Framework | **React 18+ (Vite)** | Fast, ecosystem, hire-ability |
| Table Engine | **TanStack Table v8** | Headless, virtualized, infinite columns — perfect for spreadsheet UI |
| Virtualization | **TanStack Virtual** | Handle 10K+ rows without dying |
| Routing | **TanStack Router** | Type-safe, modern |
| State | **Zustand** | Simple, performant, no boilerplate |
| Styling | **Tailwind CSS** | Fast iteration, consistent design |
| UI Components | **Radix UI + shadcn/ui** | Accessible, composable primitives |
| DnD | **dnd-kit** | Column reordering, row dragging |
| Rich Text | **Tiptap** (for AI prompts/templates) | Extensible editor |

### Backend
| Layer | Tech | Why |
|-------|------|-----|
| Runtime | **Node.js + Hono** | Fast, lightweight, edge-ready |
| Database | **PostgreSQL** | JSONB columns for flexible schemas |
| ORM | **Drizzle ORM** | Type-safe, lightweight, great DX |
| Queue | **BullMQ + Redis** | Async enrichment jobs, rate limiting |
| Auth | **Better Auth / Lucia** | Session-based, simple |
| AI | **Anthropic Claude API** | Best reasoning for data extraction |
| Realtime | **Server-Sent Events (SSE)** | Live enrichment status updates |
| File Storage | **S3-compatible (MinIO local)** | CSV uploads, exports |

### Infrastructure
| Layer | Tech | Why |
|-------|------|-----|
| Monorepo | **Turborepo** | Shared types, coordinated builds |
| Deploy | **Docker Compose** (dev) → **Railway/Fly.io** (prod) | Easy self-host |
| CI | **GitHub Actions** | Standard |

---

## Database Schema (Core Tables)

```
users
├── id, email, name, avatar
├── plan (free/pro/team)
└── created_at, updated_at

workspaces
├── id, name, owner_id
└── settings (JSONB)

tables (the "Clay tables" — each is like a spreadsheet)
├── id, workspace_id, name, icon
├── description
├── column_definitions (JSONB) ← defines all columns + their types
├── row_count (cached)
└── created_at, updated_at

rows
├── id, table_id, position (float for reordering)
├── data (JSONB) ← {col_id: value, col_id: value, ...}
├── enrichment_status (JSONB) ← {col_id: "pending"|"done"|"error"}
└── created_at, updated_at

enrichment_configs
├── id, table_id, column_id
├── provider ("claude_ai"|"hunter"|"clearbit"|"peopledatalabs"|"custom_api")
├── config (JSONB) ← provider-specific settings
├── waterfall_order (int) ← for waterfall enrichment
├── run_condition (JSONB) ← "only run if" logic
└── credits_per_run (int)

enrichment_jobs
├── id, table_id, row_id, column_id
├── status ("queued"|"running"|"done"|"failed")
├── provider_used, result (JSONB)
├── credits_consumed, duration_ms
└── created_at, completed_at

templates (reusable table templates)
├── id, name, description, category
├── column_definitions (JSONB)
└── enrichment_configs (JSONB)

api_keys (user's own API keys for providers)
├── id, user_id, provider
├── encrypted_key
└── created_at

workflows
├── id, table_id, name
├── trigger ("new_row"|"enrichment_complete"|"schedule"|"manual")
├── conditions (JSONB) ← filter logic
├── actions (JSONB) ← what to do (enrich, email, webhook, etc.)
└── enabled (bool)
```

---

## Column Types (The Heart of Clay)

Each column has a `type` that determines its behavior:

### Data Columns (user-inputted or imported)
- `text` — free text
- `number` — numeric
- `url` — validated URL
- `email` — validated email
- `phone` — phone number
- `select` — single select from options
- `multi_select` — multiple selections
- `date` — date/datetime
- `boolean` — checkbox
- `json` — raw JSON viewer

### Enrichment Columns (auto-filled by providers)
- `enrichment_email` — find email via waterfall (Hunter → Apollo → Snov.io)
- `enrichment_phone` — find phone number
- `enrichment_company` — company firmographics (size, revenue, industry)
- `enrichment_person` — person details (title, LinkedIn, bio)
- `enrichment_tech_stack` — what tools a company uses
- `enrichment_funding` — funding history
- `enrichment_news` — recent news about company/person
- `enrichment_social` — social media profiles

### AI Columns (powered by Claude)
- `ai_research` — Claygent-style: "research this company and find X"
- `ai_categorize` — classify/score based on criteria
- `ai_write` — generate personalized copy (email intro, LinkedIn message)
- `ai_extract` — extract specific info from a URL or text
- `ai_formula` — natural language → computed column

### Computed Columns
- `formula` — reference other columns, math, string ops
- `lookup` — cross-table lookups
- `conditional` — if/then logic across columns

---

## Key Features Breakdown

### 1. Spreadsheet UI (P0 — Week 1-2)
The foundation. Must feel snappy and familiar.

- **TanStack Table** as the engine
- **Virtual scrolling** for 10K+ rows
- **Column resizing** (drag handles)
- **Column reordering** (drag & drop)
- **Row selection** (checkbox column, shift+click range)
- **Inline editing** (click cell → edit, Enter to save)
- **Column type indicators** (icons showing type)
- **Cell renderers** per type (URL → clickable link, email → mailto, etc.)
- **Sticky first column** (like Clay's name/company column)
- **Column header menus** (sort, filter, hide, rename, delete)
- **Keyboard navigation** (arrow keys, Tab, Enter)
- **Undo/Redo** (command stack)
- **Copy/paste** (cells, rows, from Excel)
- **Right-click context menu**

### 2. Data Import (P0 — Week 2)
- **CSV upload** with column mapping UI
- **Copy-paste from spreadsheet** (parse TSV)
- **Manual add row** (+ button)
- **Bulk add** (paste list of URLs/emails/names)
- **API endpoint** (POST rows via REST)
- **Chrome extension** (Phase 2 — scrape from LinkedIn, websites)

### 3. Enrichment Engine (P0 — Week 2-3)
The money feature. This is what makes Clay, Clay.

**Waterfall Enrichment:**
```
User wants: Work email for "John Smith at Acme Corp"
↓
Provider 1: Hunter.io API → not found
↓
Provider 2: Apollo API → found: john@acme.com
↓
Verify: ZeroBounce → valid ✓
↓
Write to cell, mark as enriched
```

**Implementation:**
- Each enrichment column has a **provider chain** (ordered list)
- BullMQ processes enrichment jobs async
- SSE pushes status updates to frontend (cell goes from ⏳ → ✅)
- "Only run if" conditions (e.g., only enrich if company size > 50)
- Credit tracking per enrichment
- Rate limiting per provider
- Caching (don't re-enrich same input)

**MVP Providers:**
1. **Claude AI** (our Claygent) — research anything, extract from URLs
2. **Hunter.io** — email finding
3. **Clearbit/Apollo** — company data
4. **Google Search API** — web research
5. **Custom HTTP** — user adds their own API

### 4. AI Agent — "ClayAgent" (P0 — Week 3-4)
This is the "Claygent" equivalent. Users describe what they want in natural language.

**How it works:**
1. User adds an "AI Research" column
2. Writes a prompt: "Find this person's most recent podcast appearance"
3. For each row, ClayAgent:
   - Takes the prompt + row context (name, company, etc.)
   - Uses Claude to plan a research approach
   - Optionally uses web search tool
   - Extracts and formats the answer
   - Writes result to the cell

**Prompt template variables:**
```
"Write a personalized cold email intro for {{person_name}} who is {{job_title}} at {{company_name}}. 
Reference their recent {{ai_research_column}} to make it relevant."
```

### 5. Workflow Automation (P1 — Week 4-5)
Conditional logic and triggers.

- **Triggers:** new row added, enrichment complete, schedule (cron), manual
- **Conditions:** if column X = Y, if enrichment found, if score > N
- **Actions:** enrich column, send webhook, update CRM, send email, add tag
- **Visual builder:** simple node-based or form-based UI

### 6. Templates (P1 — Week 4)
Pre-built table configurations:
- "Find emails for a list of companies"
- "Enrich LinkedIn profiles"
- "Research competitors"
- "Score inbound leads"

### 7. Export & Integrations (P1 — Week 5)
- **CSV/Excel export**
- **Webhook push** (on row complete)
- **HubSpot sync** (Phase 2)
- **Salesforce sync** (Phase 2)
- **Zapier/Make webhook** (works from Day 1 via webhooks)

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────┐
│                    FRONTEND                          │
│  React + Vite + TanStack Table + Zustand            │
│                                                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │Spreadsheet│ │ Sidebar  │ │ Workflow │            │
│  │   View    │ │(Enrichment│ │ Builder  │            │
│  │          │ │ Config)   │ │          │            │
│  └──────────┘ └──────────┘ └──────────┘            │
└──────────────────┬──────────────────────────────────┘
                   │ REST API + SSE
┌──────────────────▼──────────────────────────────────┐
│                   BACKEND (Hono)                     │
│                                                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │  Table    │ │Enrichment│ │ Workflow │            │
│  │  CRUD     │ │  Engine  │ │  Engine  │            │
│  └──────────┘ └──────────┘ └──────────┘            │
│        │             │            │                  │
│  ┌─────▼─────────────▼────────────▼─────┐           │
│  │          Job Queue (BullMQ)          │           │
│  └──────────────────┬───────────────────┘           │
│                     │                                │
│  ┌──────────────────▼───────────────────┐           │
│  │       Provider Adapters              │           │
│  │  ┌───────┐ ┌───────┐ ┌───────┐      │           │
│  │  │Claude │ │Hunter │ │Apollo │ ...   │           │
│  │  │  AI   │ │  API  │ │  API  │       │           │
│  │  └───────┘ └───────┘ └───────┘       │           │
│  └──────────────────────────────────────┘           │
└──────────────────┬──────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────────┐
│              DATA LAYER                              │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │PostgreSQL│ │  Redis   │ │  S3/     │            │
│  │(tables,  │ │(queues,  │ │  MinIO   │            │
│  │ rows,    │ │ cache,   │ │(uploads, │            │
│  │ configs) │ │ sessions)│ │ exports) │            │
│  └──────────┘ └──────────┘ └──────────┘            │
└─────────────────────────────────────────────────────┘
```

---

## Monetization Model (for YOUR business)

### Free Tier
- 1 table, 100 rows, 50 AI credits/month
- CSV import/export
- 2 enrichment providers (Claude AI + 1 other)

### Pro — $49/mo
- Unlimited tables, 5,000 rows
- 500 AI credits/month
- All providers, waterfall enrichment
- Workflows, templates

### Team — $149/mo
- Everything in Pro
- 25,000 rows, 2,000 AI credits
- Team collaboration
- CRM integrations
- Priority support

### Enterprise — Custom
- Unlimited everything
- Custom providers
- SSO, audit logs
- Dedicated support

---

## What Makes This Different from Just Using Clay

1. **Open source / self-hostable** — huge market of people who want Clay but can't justify $500/mo
2. **Claude-native** — Clay uses GPT. We use Claude. Better reasoning = better enrichment.
3. **India/SEA pricing** — Clay is US-priced. A $49/mo version for non-US markets is a gap.
4. **Developer-friendly** — custom API providers, webhooks, self-host option
5. **Teaching opportunity** — YOU built it, YOU can teach people how to use AI tools like this

---

## Risk & Reality Check

| Risk | Mitigation |
|------|------------|
| Data providers need API keys ($$) | Start with Claude AI + free tiers. Let users BYO API keys |
| Spreadsheet UI is HARD | TanStack Table does the heavy lifting. Start simple, iterate |
| Scale concerns with JSONB | Fine up to 100K rows. Shard later if needed |
| Competing with $500M Clay | Target the underserved: freelancers, small agencies, non-US |
| Building alone | Ship MVP fast, open source it, build community |
