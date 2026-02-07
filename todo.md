# ClayFlow — TODO.md

> Master task list. Check off as you go. Grouped by phase.
> Estimated total: 6-8 weeks for MVP (solo dev, full-time)

---

## Phase 0: Project Setup (Day 1-2)

### Monorepo & Tooling
- [ ] Init Turborepo monorepo
- [ ] Create `apps/web` (React + Vite frontend)
- [ ] Create `apps/api` (Hono backend)
- [ ] Create `packages/shared` (shared types, validators, constants)
- [ ] Create `packages/db` (Drizzle schema + migrations)
- [ ] Setup TypeScript config (strict mode)
- [ ] Setup ESLint + Prettier
- [ ] Setup Docker Compose (Postgres + Redis)
- [ ] Create `.env.example` with all config vars
- [ ] Setup hot reload for both frontend + backend

### Database
- [ ] Define Drizzle schema: `users` table
- [ ] Define Drizzle schema: `workspaces` table
- [ ] Define Drizzle schema: `tables` table (with JSONB column_definitions)
- [ ] Define Drizzle schema: `rows` table (with JSONB data)
- [ ] Define Drizzle schema: `enrichment_configs` table
- [ ] Define Drizzle schema: `enrichment_jobs` table
- [ ] Define Drizzle schema: `api_keys` table
- [ ] Define Drizzle schema: `workflows` table
- [ ] Define Drizzle schema: `templates` table
- [ ] Run initial migration
- [ ] Seed script with demo data (sample table with 50 rows)

### Auth
- [ ] Setup Better Auth (or Lucia)
- [ ] Email + password signup/login
- [ ] Google OAuth
- [ ] Session management with Redis
- [ ] Auth middleware for API routes
- [ ] Frontend auth context + protected routes

---

## Phase 1: Spreadsheet Core (Week 1-2) ⭐ CRITICAL PATH

### Table Management
- [ ] API: Create table endpoint
- [ ] API: List tables for workspace
- [ ] API: Get table with column definitions
- [ ] API: Update table (name, icon, description)
- [ ] API: Delete table
- [ ] API: Duplicate table
- [ ] Frontend: Tables sidebar/dashboard
- [ ] Frontend: Create new table modal
- [ ] Frontend: Table settings panel

### Column System
- [ ] Define column type enum (text, number, url, email, phone, select, multi_select, date, boolean, json, enrichment_*, ai_*, formula)
- [ ] API: Add column to table
- [ ] API: Update column (name, type, width, config)
- [ ] API: Delete column
- [ ] API: Reorder columns
- [ ] Frontend: "Add column" button (+ dropdown with type selector)
- [ ] Frontend: Column header with name, type icon, menu
- [ ] Frontend: Column header context menu (sort, filter, hide, rename, delete, resize)
- [ ] Frontend: Column resize drag handle
- [ ] Frontend: Column reorder via drag & drop (dnd-kit)
- [ ] Frontend: Column type-specific icons

### Row System
- [ ] API: Create row(s) — single and bulk
- [ ] API: Get rows (paginated, with filters + sorting)
- [ ] API: Update row (partial — single cell update)
- [ ] API: Delete row(s) — single and bulk
- [ ] API: Reorder rows
- [ ] Frontend: Add row button (bottom of table)
- [ ] Frontend: Row selection (checkbox column)
- [ ] Frontend: Shift+click range selection
- [ ] Frontend: Bulk action bar (delete, enrich, export selected)
- [ ] Frontend: Row number column (auto-incrementing)

### TanStack Table Integration
- [ ] Setup TanStack Table with dynamic columns from column_definitions
- [ ] Setup TanStack Virtual for row virtualization
- [ ] Cell renderer: `text` — inline editable text
- [ ] Cell renderer: `number` — numeric input with formatting
- [ ] Cell renderer: `url` — clickable link + edit mode
- [ ] Cell renderer: `email` — mailto link + edit mode
- [ ] Cell renderer: `phone` — tel link + edit mode
- [ ] Cell renderer: `select` — dropdown with options
- [ ] Cell renderer: `multi_select` — tag-style multi dropdown
- [ ] Cell renderer: `date` — date picker
- [ ] Cell renderer: `boolean` — checkbox
- [ ] Cell renderer: `json` — expandable JSON viewer
- [ ] Cell renderer: `enrichment_*` — value + status indicator (⏳✅❌)
- [ ] Cell renderer: `ai_*` — value + "re-run" button
- [ ] Inline editing: click to edit, Enter/Tab to save, Escape to cancel
- [ ] Keyboard nav: Arrow keys, Tab between cells
- [ ] Column sorting (click header)
- [ ] Column filtering (filter row below header)
- [ ] Sticky first column + header row
- [ ] Empty state: "Add your first row or import CSV"

### Table Toolbar
- [ ] Search across all cells
- [ ] Filter builder (column + operator + value)
- [ ] Sort builder (multi-column sort)
- [ ] Hide/show columns toggle
- [ ] View modes: Table (default), Board (Kanban-like, Phase 2)
- [ ] Row count display
- [ ] "Enrich All" button
- [ ] Export button (CSV)

### Copy/Paste & Undo
- [ ] Copy cell(s) to clipboard (Cmd+C)
- [ ] Paste into cell(s) (Cmd+V)
- [ ] Paste from Excel/Sheets (parse TSV)
- [ ] Undo/Redo stack (Cmd+Z / Cmd+Shift+Z)
- [ ] Undo toast notification ("Undid delete of 3 rows")

---

## Phase 2: Data Import (Week 2)

### CSV Import
- [ ] Frontend: Upload CSV file
- [ ] Backend: Parse CSV (use papaparse)
- [ ] Frontend: Column mapping UI (map CSV columns → table columns)
- [ ] Frontend: Preview first 5 rows before import
- [ ] Frontend: Data type auto-detection (emails, URLs, numbers)
- [ ] Backend: Bulk insert mapped rows
- [ ] Handle: duplicate detection option
- [ ] Handle: large files (stream processing for 10K+ rows)

### Other Import Methods
- [ ] Copy-paste import (paste TSV/CSV text → create rows)
- [ ] Manual add (inline, like adding a row in Sheets)
- [ ] API import endpoint (POST /api/tables/:id/rows with JSON body)
- [ ] Import from URL (paste a list of URLs, one per line)

---

## Phase 3: Enrichment Engine (Week 2-3) ⭐ CORE VALUE

### Enrichment Architecture
- [ ] Define `EnrichmentProvider` interface:
  ```ts
  interface EnrichmentProvider {
    id: string;
    name: string;
    description: string;
    inputSchema: ZodSchema;    // what it needs (e.g., company domain)
    outputSchema: ZodSchema;   // what it returns
    creditsPerRun: number;
    run(input: any): Promise<EnrichmentResult>;
  }
  ```
- [ ] Provider registry (register/discover providers)
- [ ] BullMQ job queue setup
- [ ] Job processor: pick provider → run → save result → update row
- [ ] Waterfall logic: try provider 1 → if fail → try provider 2 → ...
- [ ] "Only run if" condition evaluator
- [ ] Credit tracking per user
- [ ] Rate limiter per provider (token bucket)
- [ ] Result caching (same input = cached output)
- [ ] SSE endpoint: stream enrichment status to frontend
- [ ] Frontend: enrichment status per cell (loading spinner, checkmark, error)
- [ ] Frontend: click cell to see enrichment details (provider used, raw response)
- [ ] Frontend: retry failed enrichment button
- [ ] Frontend: "Enrich column" button (run for all rows)
- [ ] Frontend: "Enrich row" button (run all enrichment columns for row)

### Provider: Claude AI Research (MVP PRIORITY #1)
- [ ] Implement `ClaudeResearchProvider`
- [ ] Accept: natural language prompt + row context variables
- [ ] Process: call Claude API with prompt + context
- [ ] Optionally: enable web search tool in Claude call
- [ ] Return: structured text response
- [ ] Handle: prompt template variable substitution ({{company_name}}, etc.)
- [ ] Test: "Find this person's LinkedIn bio summary"
- [ ] Test: "What does this company do in one sentence?"
- [ ] Test: "Find the CEO's email for this company"

### Provider: Claude AI Writer
- [ ] Implement `ClaudeWriterProvider`
- [ ] Accept: writing prompt + row context
- [ ] Process: Claude API call optimized for copywriting
- [ ] Return: generated text (email, LinkedIn message, etc.)
- [ ] Test: "Write a cold email intro referencing {{recent_news}}"

### Provider: Claude AI Categorizer
- [ ] Implement `ClaudeCategoryProvider`
- [ ] Accept: categories/criteria + row context
- [ ] Process: Claude classifies/scores the row
- [ ] Return: category label + confidence
- [ ] Test: "Score this lead 1-10 based on ICP fit"

### Provider: Web Scraper
- [ ] Implement `WebScraperProvider`
- [ ] Accept: URL column reference
- [ ] Process: fetch URL, extract text, use Claude to parse
- [ ] Return: extracted data
- [ ] Test: "Extract company description from homepage"

### Provider: Custom HTTP API
- [ ] Implement `CustomHTTPProvider`
- [ ] Accept: URL template, method, headers, body template
- [ ] Process: make HTTP request with row data interpolated
- [ ] Return: parse JSON response with user-defined extraction
- [ ] Frontend: config UI for custom API setup

### Provider: Hunter.io (Email Finder)
- [ ] Implement `HunterProvider`
- [ ] Accept: domain or company name + person name
- [ ] Process: Hunter API call
- [ ] Return: email + confidence score
- [ ] Requires: user's Hunter API key

### Provider: Clearbit (Company Data)
- [ ] Implement `ClearbitProvider`
- [ ] Accept: company domain
- [ ] Process: Clearbit API call
- [ ] Return: company size, industry, revenue, tech stack, etc.
- [ ] Requires: user's Clearbit API key

### Provider: People Data Labs
- [ ] Implement `PDLProvider`
- [ ] Accept: person name + company
- [ ] Process: PDL API call
- [ ] Return: full person profile
- [ ] Requires: user's PDL API key

### Enrichment Config UI
- [ ] Frontend: "Configure enrichment" sidebar (opens when adding enrichment column)
- [ ] Select provider(s) for this column
- [ ] Configure provider settings (API key, prompt, etc.)
- [ ] Set waterfall order (drag to reorder providers)
- [ ] Set "Only run if" conditions
- [ ] Map input columns (which existing columns feed into this enrichment)
- [ ] Preview: test enrichment on first row before running all

---

## Phase 4: AI Agent — ClayAgent (Week 3-4)

### Agent Core
- [ ] Agent prompt system: take user instruction + row data → research plan
- [ ] Multi-step reasoning: Claude decides what to search/fetch
- [ ] Tool use: web_search, web_fetch, extract_from_url
- [ ] Result formatting: agent returns structured answer
- [ ] Conversation memory within a single enrichment run
- [ ] Token usage tracking

### Agent UI
- [ ] "Add AI column" flow — user types natural language instruction
- [ ] Prompt editor with variable autocomplete ({{column_name}})
- [ ] "Test on this row" button (preview before bulk run)
- [ ] Agent thinking/steps viewer (show what the agent did)
- [ ] Edit prompt and re-run capability

### Pre-built Agent Templates
- [ ] "Find work email" agent
- [ ] "Summarize company" agent
- [ ] "Find decision maker" agent
- [ ] "Research recent news" agent
- [ ] "Score lead fit" agent
- [ ] "Write cold email" agent
- [ ] "Find tech stack" agent
- [ ] "Find LinkedIn URL" agent

---

## Phase 5: Workflows & Automation (Week 4-5)

### Workflow Engine
- [ ] Define workflow schema (trigger → conditions → actions)
- [ ] Trigger: on new row added
- [ ] Trigger: on enrichment complete
- [ ] Trigger: on schedule (cron via BullMQ)
- [ ] Trigger: manual (button click)
- [ ] Trigger: webhook (external system POSTs to us)
- [ ] Condition evaluator: if column X operator Y
- [ ] Operators: equals, not_equals, contains, gt, lt, is_empty, is_not_empty
- [ ] Boolean logic: AND, OR grouping
- [ ] Action: enrich column(s)
- [ ] Action: send webhook (POST to URL with row data)
- [ ] Action: update column value
- [ ] Action: add tag
- [ ] Action: move to another table
- [ ] Action: send email (via SendGrid/Resend)
- [ ] Action: create row in another table

### Workflow UI
- [ ] Workflow list page
- [ ] Create/edit workflow form
- [ ] Trigger selector
- [ ] Condition builder (visual filter-style)
- [ ] Action selector + config
- [ ] Enable/disable toggle
- [ ] Workflow run history / logs

---

## Phase 6: Templates & Onboarding (Week 5)

### Template System
- [ ] Template data model (column definitions + enrichment configs)
- [ ] Pre-built templates:
  - [ ] "Enrich a list of companies"
  - [ ] "Find emails for a contact list"
  - [ ] "Research competitors"
  - [ ] "Score inbound leads"
  - [ ] "LinkedIn profile enrichment"
  - [ ] "Job board scraper"
- [ ] "Use template" → creates new table with pre-configured columns
- [ ] Template gallery UI
- [ ] "Save as template" from existing table

### Onboarding
- [ ] Welcome screen with template selection
- [ ] Guided tour (highlight key features)
- [ ] Sample data pre-loaded
- [ ] "Getting started" checklist

---

## Phase 7: Export & Basic Integrations (Week 5-6)

### Export
- [ ] CSV export (all rows or filtered/selected)
- [ ] JSON export
- [ ] Excel export (.xlsx)
- [ ] Scheduled export (daily CSV to email)

### Integrations
- [ ] Webhook: send enriched row data to any URL
- [ ] Zapier-compatible webhook format
- [ ] REST API: full CRUD for tables, rows, columns
- [ ] API documentation (auto-generated from Hono)
- [ ] API key management for external access

---

## Phase 8: Polish & Production (Week 6-8)

### UI Polish
- [ ] Responsive design (tablet-friendly at minimum)
- [ ] Dark mode
- [ ] Loading skeletons for table
- [ ] Empty states for every view
- [ ] Error boundaries + friendly error messages
- [ ] Toast notifications for actions
- [ ] Keyboard shortcuts cheat sheet (? key)
- [ ] Table tab bar (switch between tables)
- [ ] Breadcrumb navigation

### Performance
- [ ] Virtual scrolling tuning (test with 10K rows)
- [ ] Debounced cell updates (batch saves)
- [ ] Optimistic UI updates
- [ ] API response caching
- [ ] Database query optimization (indexes on rows.table_id, etc.)
- [ ] Lazy load enrichment results

### Security
- [ ] API key encryption at rest
- [ ] Rate limiting on all endpoints
- [ ] Input sanitization (XSS prevention)
- [ ] CORS configuration
- [ ] Content Security Policy headers
- [ ] Row-level security (users can only see their data)

### Billing (if SaaS)
- [ ] Stripe integration
- [ ] Plan management (free/pro/team)
- [ ] Credit balance tracking
- [ ] Usage dashboard
- [ ] Upgrade prompts when limits hit

### Deployment
- [ ] Docker Compose for local/self-host
- [ ] Production Dockerfile (multi-stage build)
- [ ] Railway/Fly.io deployment config
- [ ] Environment variable documentation
- [ ] Health check endpoints
- [ ] Basic monitoring (uptime, error rates)
- [ ] Backup strategy for Postgres

---

## Phase 9: Growth Features (Post-MVP)

### Collaboration
- [ ] Invite team members to workspace
- [ ] Role-based access (admin, editor, viewer)
- [ ] Real-time collaboration (multiple users editing)
- [ ] Comments on cells
- [ ] Activity log

### Advanced Features
- [ ] Chrome extension (scrape from any website)
- [ ] LinkedIn integration (via extension)
- [ ] Google Maps import
- [ ] CRM sync (HubSpot, Salesforce)
- [ ] Email sequencing (built-in or via integration)
- [ ] A/B testing for AI-generated copy
- [ ] Custom formula language
- [ ] Table relationships (foreign keys between tables)
- [ ] Board/Kanban view
- [ ] Chart/analytics view

### Content & Teaching (YOUR BUSINESS)
- [ ] Blog: "How I built a Clay clone" (dev audience)
- [ ] YouTube: walkthrough videos
- [ ] Course: "AI-powered sales automation from scratch"
- [ ] Templates marketplace (free → paid)
- [ ] Affiliate program for agencies

---

## Quick Win Milestones 🎯

| Milestone | What you can show | When |
|-----------|-------------------|------|
| **M1: Spreadsheet works** | Editable table with columns, inline editing, CSV import | End of Week 2 |
| **M2: AI enrichment works** | Add AI column → Claude fills it in for each row | End of Week 3 |
| **M3: Waterfall enrichment** | Chain multiple providers, see status updates live | End of Week 4 |
| **M4: Usable product** | Templates, export, workflows, polished UI | End of Week 6 |
| **M5: Public launch** | Landing page, docs, free tier, Stripe billing | End of Week 8 |

---

## Files & Folder Structure

```
clayflow/
├── apps/
│   ├── web/                          # Frontend
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── table/
│   │   │   │   │   ├── DataTable.tsx         # Main TanStack Table wrapper
│   │   │   │   │   ├── TableToolbar.tsx      # Search, filter, sort, actions
│   │   │   │   │   ├── ColumnHeader.tsx      # Header with menu, resize, DnD
│   │   │   │   │   ├── CellRenderer.tsx      # Dynamic cell by column type
│   │   │   │   │   ├── InlineEditor.tsx      # Click-to-edit cell
│   │   │   │   │   ├── RowSelector.tsx       # Checkbox + range select
│   │   │   │   │   ├── AddColumn.tsx         # "+ Add column" with type picker
│   │   │   │   │   ├── AddRow.tsx            # "+ Add row" button
│   │   │   │   │   ├── BulkActions.tsx       # Selected rows action bar
│   │   │   │   │   ├── EnrichmentStatus.tsx  # Cell enrichment indicator
│   │   │   │   │   └── FilterBuilder.tsx     # Visual filter UI
│   │   │   │   ├── enrichment/
│   │   │   │   │   ├── EnrichmentSidebar.tsx # Configure enrichment for column
│   │   │   │   │   ├── ProviderSelector.tsx  # Pick & order providers
│   │   │   │   │   ├── WaterfallConfig.tsx   # Drag to reorder providers
│   │   │   │   │   ├── ConditionBuilder.tsx  # "Only run if" conditions
│   │   │   │   │   └── EnrichmentPreview.tsx # Test on one row
│   │   │   │   ├── ai/
│   │   │   │   │   ├── AgentPromptEditor.tsx # Write AI column prompt
│   │   │   │   │   ├── VariableAutocomplete.tsx
│   │   │   │   │   └── AgentStepsViewer.tsx  # Show agent reasoning
│   │   │   │   ├── import/
│   │   │   │   │   ├── CSVImport.tsx         # Upload + map columns
│   │   │   │   │   ├── ColumnMapper.tsx      # Map CSV cols → table cols
│   │   │   │   │   └── ImportPreview.tsx     # Preview before import
│   │   │   │   ├── workflow/
│   │   │   │   │   ├── WorkflowList.tsx
│   │   │   │   │   ├── WorkflowEditor.tsx
│   │   │   │   │   └── WorkflowLogs.tsx
│   │   │   │   ├── layout/
│   │   │   │   │   ├── AppShell.tsx          # Main layout
│   │   │   │   │   ├── Sidebar.tsx           # Table list sidebar
│   │   │   │   │   └── Header.tsx
│   │   │   │   └── ui/                       # shadcn components
│   │   │   ├── stores/
│   │   │   │   ├── tableStore.ts             # Zustand: table state
│   │   │   │   ├── rowStore.ts               # Zustand: rows + editing
│   │   │   │   ├── enrichmentStore.ts        # Zustand: enrichment status
│   │   │   │   ├── undoStore.ts              # Undo/redo command stack
│   │   │   │   └── authStore.ts
│   │   │   ├── hooks/
│   │   │   │   ├── useTableData.ts           # Fetch + cache table data
│   │   │   │   ├── useEnrichmentSSE.ts       # SSE connection for live status
│   │   │   │   ├── useInlineEdit.ts          # Cell editing logic
│   │   │   │   ├── useKeyboardNav.ts         # Arrow key navigation
│   │   │   │   └── useCopyPaste.ts           # Clipboard operations
│   │   │   ├── lib/
│   │   │   │   ├── api.ts                    # API client (fetch wrapper)
│   │   │   │   ├── columnTypes.ts            # Column type definitions
│   │   │   │   └── formatters.ts             # Cell value formatters
│   │   │   ├── routes/                       # TanStack Router pages
│   │   │   │   ├── index.tsx                 # Dashboard
│   │   │   │   ├── table.$tableId.tsx        # Table view
│   │   │   │   ├── templates.tsx             # Template gallery
│   │   │   │   ├── workflows.tsx             # Workflow management
│   │   │   │   ├── settings.tsx              # Account + API keys
│   │   │   │   ├── login.tsx
│   │   │   │   └── signup.tsx
│   │   │   └── main.tsx
│   │   ├── index.html
│   │   ├── tailwind.config.ts
│   │   ├── vite.config.ts
│   │   └── package.json
│   │
│   └── api/                            # Backend
│       ├── src/
│       │   ├── routes/
│       │   │   ├── auth.ts               # Login, signup, session
│       │   │   ├── tables.ts             # CRUD tables
│       │   │   ├── columns.ts            # CRUD columns
│       │   │   ├── rows.ts               # CRUD rows + bulk ops
│       │   │   ├── enrichment.ts         # Trigger enrichment, get status
│       │   │   ├── workflows.ts          # CRUD workflows
│       │   │   ├── templates.ts          # List/use templates
│       │   │   ├── import.ts             # CSV upload + processing
│       │   │   ├── export.ts             # CSV/JSON/Excel export
│       │   │   ├── api-keys.ts           # Manage provider API keys
│       │   │   └── sse.ts                # SSE endpoint for live updates
│       │   ├── providers/
│       │   │   ├── registry.ts           # Provider registration
│       │   │   ├── base.ts               # Base provider interface
│       │   │   ├── claude-research.ts    # Claude AI research
│       │   │   ├── claude-writer.ts      # Claude AI copywriting
│       │   │   ├── claude-categorizer.ts # Claude AI classification
│       │   │   ├── web-scraper.ts        # URL scraping + extraction
│       │   │   ├── custom-http.ts        # User-defined API calls
│       │   │   ├── hunter.ts             # Hunter.io email finder
│       │   │   ├── clearbit.ts           # Clearbit company data
│       │   │   └── pdl.ts               # People Data Labs
│       │   ├── engine/
│       │   │   ├── enrichment-engine.ts  # Core enrichment orchestration
│       │   │   ├── waterfall.ts          # Waterfall logic
│       │   │   ├── condition-eval.ts     # "Only run if" evaluator
│       │   │   ├── credit-tracker.ts     # Credit consumption
│       │   │   └── cache.ts             # Enrichment result caching
│       │   ├── workers/
│       │   │   ├── enrichment-worker.ts  # BullMQ worker for enrichments
│       │   │   └── export-worker.ts      # Async export generation
│       │   ├── middleware/
│       │   │   ├── auth.ts               # Session validation
│       │   │   ├── rateLimit.ts          # Per-route rate limiting
│       │   │   └── errorHandler.ts       # Global error handler
│       │   ├── lib/
│       │   │   ├── db.ts                 # Drizzle client
│       │   │   ├── redis.ts              # Redis client
│       │   │   ├── queue.ts              # BullMQ setup
│       │   │   └── encryption.ts         # API key encryption
│       │   └── index.ts                  # Hono app entry
│       ├── drizzle.config.ts
│       └── package.json
│
├── packages/
│   ├── shared/
│   │   ├── src/
│   │   │   ├── types.ts                  # Shared TypeScript types
│   │   │   ├── validators.ts             # Zod schemas
│   │   │   ├── constants.ts              # Column types, provider IDs
│   │   │   └── utils.ts                  # Shared utilities
│   │   └── package.json
│   └── db/
│       ├── src/
│       │   ├── schema.ts                 # All Drizzle table definitions
│       │   ├── migrations/               # SQL migrations
│       │   └── seed.ts                   # Demo data seeder
│       └── package.json
│
├── docker-compose.yml
├── turbo.json
├── package.json
└── README.md
```

---

## TODAY: What to build first

If you're starting RIGHT NOW, here's the order:

1. ✅ Read this plan
2. [ ] `npx create-turbo@latest clayflow`
3. [ ] Setup Docker Compose (Postgres + Redis)
4. [ ] Define the Drizzle schema (tables + rows — JSONB approach)
5. [ ] Build the **DataTable component** with TanStack Table
6. [ ] Make cells editable
7. [ ] Add CSV import
8. [ ] Add one Claude AI enrichment column
9. [ ] **You now have a demo-able product**

That's your Saturday launch right there. Not a website — a working prototype.
