# CLAUDE.md — ClayFlow Autonomous Build Spec

> **This file is the single source of truth.** Follow it top-to-bottom. Do NOT ask questions. Make decisions based on what's written here. If something is ambiguous, pick the simpler option and move on.

---

## 🚨 TOP PRIORITY RULES

1. Never ask the user for clarification. Use this spec to decide.
2. Never skip steps. Complete each phase fully before moving to the next.
3. Always run `npm run typecheck` and `npm run lint` after each phase.
4. Commit after each completed phase with message: `feat(phase-N): <description>`
5. If a dependency install fails, try an alternative. Don't stop.
6. Write tests for critical paths (enrichment engine, row CRUD, auth).
7. Use TypeScript strict mode everywhere. No `any` types except in provider adapters.
8. All files use ES modules (import/export), never CommonJS (require).

---

## PROJECT OVERVIEW

**ClayFlow** is a Clay.com clone — a spreadsheet-based data enrichment platform.

**What it does:** Users create tables (like spreadsheets), import leads/contacts, then enrich each row with data from AI and external APIs. Think "Google Sheets that fills itself using AI."

**Core loop:** Import CSV → Table with rows → Add enrichment columns → AI/APIs fill data → Export enriched data

---

## TECH STACK (locked — do not change)

| Layer | Tech | Version |
|-------|------|---------|
| Monorepo | Turborepo | latest |
| Frontend | React + Vite | React 18, Vite 6 |
| Table Engine | @tanstack/react-table | v8 |
| Virtualization | @tanstack/react-virtual | v3 |
| Routing | react-router-dom | v7 |
| State | Zustand | v5 |
| Styling | Tailwind CSS | v4 |
| UI Components | shadcn/ui (manually add components) | latest |
| Icons | lucide-react | latest |
| DnD | @dnd-kit/core + @dnd-kit/sortable | latest |
| Backend | Hono | v4 |
| Runtime | Node.js | 20+ |
| Database | PostgreSQL | 16 |
| ORM | Drizzle ORM + drizzle-kit | latest |
| Queue | BullMQ | latest |
| Cache/Queue Backend | Redis (via ioredis) | latest |
| Auth | better-auth | latest |
| Validation | Zod | v3 |
| AI | @anthropic-ai/sdk | latest |
| HTTP Client (frontend) | ky | latest |
| CSV Parsing | papaparse | latest |
| File Upload | multer | latest |
| Realtime | SSE (native, no library) | - |
| Testing | Vitest | latest |

---

## FOLDER STRUCTURE (create exactly this)

```
clayflow/
├── apps/
│   ├── web/                          # Frontend (React + Vite)
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── table/            # Spreadsheet UI components
│   │   │   │   ├── enrichment/       # Enrichment config UI
│   │   │   │   ├── import/           # CSV import UI
│   │   │   │   ├── layout/           # App shell, sidebar, header
│   │   │   │   └── ui/              # shadcn components (button, dialog, etc.)
│   │   │   ├── stores/              # Zustand stores
│   │   │   ├── hooks/               # Custom React hooks
│   │   │   ├── lib/                 # Utilities, API client, types
│   │   │   ├── pages/               # Route pages
│   │   │   └── main.tsx
│   │   ├── index.html
│   │   ├── tailwind.config.ts
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── api/                          # Backend (Hono + Node)
│       ├── src/
│       │   ├── routes/               # API route handlers
│       │   ├── providers/            # Enrichment provider adapters
│       │   ├── engine/               # Enrichment orchestration
│       │   ├── workers/              # BullMQ job workers
│       │   ├── middleware/           # Auth, rate limit, error handler
│       │   ├── lib/                  # DB client, redis, queue setup
│       │   └── index.ts             # Hono app entry point
│       ├── drizzle.config.ts
│       ├── tsconfig.json
│       └── package.json
│
├── packages/
│   ├── shared/                       # Shared types + validators
│   │   ├── src/
│   │   │   ├── types.ts
│   │   │   ├── validators.ts
│   │   │   └── constants.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── db/                           # Drizzle schema + migrations
│       ├── src/
│       │   ├── schema.ts
│       │   ├── migrate.ts
│       │   └── seed.ts
│       ├── drizzle/                   # Generated migrations go here
│       ├── drizzle.config.ts
│       ├── tsconfig.json
│       └── package.json
│
├── docker-compose.yml               # Postgres + Redis
├── turbo.json
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

---

## ENVIRONMENT VARIABLES (.env.example)

```env
# Database
DATABASE_URL=postgresql://clayflow:clayflow@localhost:5432/clayflow

# Redis
REDIS_URL=redis://localhost:6379

# Auth
AUTH_SECRET=change-me-to-random-32-char-string
BETTER_AUTH_URL=http://localhost:3001

# AI
ANTHROPIC_API_KEY=sk-ant-xxx

# App
API_PORT=3001
WEB_PORT=5173
CORS_ORIGIN=http://localhost:5173

# Optional: External Providers (users add their own)
# HUNTER_API_KEY=
# CLEARBIT_API_KEY=
```

---

## DOCKER COMPOSE (docker-compose.yml)

```yaml
version: "3.8"
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: clayflow
      POSTGRES_PASSWORD: clayflow
      POSTGRES_DB: clayflow
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redisdata:/data

volumes:
  pgdata:
  redisdata:
```

---

## DATABASE SCHEMA (Drizzle — packages/db/src/schema.ts)

Use `pgTable` from `drizzle-orm/pg-core`. Use `uuid` for all IDs with `defaultRandom()`. Use `jsonb` for flexible data.

```typescript
// All tables need these common columns:
// id: uuid primary key default random
// createdAt: timestamp default now
// updatedAt: timestamp default now

// === TABLES TO CREATE ===

// 1. users
// - id, email (unique), name, avatarUrl (nullable), plan (text, default "free")
// - passwordHash (text)

// 2. workspaces  
// - id, name, ownerId (references users.id)
// - settings (jsonb, default {})

// 3. tables (the Clay "tables" — each is a spreadsheet)
// - id, workspaceId (references workspaces.id), name, icon (text, default "table")
// - description (text, nullable)
// - columnOrder (jsonb, text[] — ordered array of column IDs)

// 4. columns (column definitions — separate table, not JSONB)
// - id, tableId (references tables.id)
// - name (text), type (text — see COLUMN_TYPES below)
// - width (integer, default 200)
// - config (jsonb, default {} — type-specific config like select options)
// - position (integer — for ordering)
// - isVisible (boolean, default true)

// 5. rows
// - id, tableId (references tables.id)
// - data (jsonb — { [columnId]: value })
// - position (real/float — for fractional ordering)
// - enrichmentStatus (jsonb — { [columnId]: "pending"|"running"|"done"|"error" })

// 6. enrichment_configs
// - id, tableId, columnId (references columns.id)
// - provider (text — provider ID)
// - providerConfig (jsonb — provider-specific settings like prompt, API endpoint)
// - waterfallOrder (integer — for waterfall enrichment ordering)
// - runCondition (jsonb, nullable — conditional logic)
// - inputMapping (jsonb — which columns feed into this enrichment)

// 7. enrichment_jobs
// - id, tableId, rowId, columnId
// - status (text: "queued"|"running"|"done"|"failed")
// - providerUsed (text), result (jsonb), error (text, nullable)
// - creditsConsumed (integer, default 0), durationMs (integer, nullable)
// - completedAt (timestamp, nullable)

// 8. api_keys (user's external API keys)
// - id, userId (references users.id)
// - provider (text — "hunter", "clearbit", etc.)
// - encryptedKey (text)
// - label (text, nullable)

// INDEXES: 
// - rows: (tableId, position)
// - columns: (tableId, position)
// - enrichment_jobs: (tableId, status), (rowId, columnId)
// - api_keys: (userId, provider)
```

---

## COLUMN TYPES (packages/shared/src/constants.ts)

```typescript
export const COLUMN_TYPES = {
  // Data columns (user-inputted)
  TEXT: "text",
  NUMBER: "number", 
  URL: "url",
  EMAIL: "email",
  PHONE: "phone",
  SELECT: "select",           // config: { options: string[] }
  MULTI_SELECT: "multi_select", // config: { options: string[] }
  DATE: "date",
  BOOLEAN: "boolean",
  
  // Enrichment columns (auto-filled)
  AI_RESEARCH: "ai_research",     // config: { prompt: string }
  AI_WRITE: "ai_write",           // config: { prompt: string }
  AI_CATEGORIZE: "ai_categorize", // config: { prompt: string, categories: string[] }
  WEB_SCRAPE: "web_scrape",       // config: { prompt: string, sourceColumnId: string }
  API_ENRICHMENT: "api_enrichment", // config: { url: string, method: string, headers: object, bodyTemplate: string, resultPath: string }
} as const;

export type ColumnType = typeof COLUMN_TYPES[keyof typeof COLUMN_TYPES];

// Helper: is this an enrichment-type column?
export const isEnrichmentColumn = (type: ColumnType): boolean => {
  return ["ai_research", "ai_write", "ai_categorize", "web_scrape", "api_enrichment"].includes(type);
};
```

---

## API ROUTES (apps/api/src/routes/)

All routes prefixed with `/api`. Return JSON. Use Zod validation on all inputs. Use auth middleware on all routes except auth endpoints.

```
POST   /api/auth/signup          { email, password, name }
POST   /api/auth/login           { email, password }
POST   /api/auth/logout
GET    /api/auth/me              → current user

GET    /api/workspaces           → list user's workspaces
POST   /api/workspaces           { name }

GET    /api/tables               ?workspaceId=xxx → list tables
POST   /api/tables               { workspaceId, name, description? }
GET    /api/tables/:id           → table with columns
PUT    /api/tables/:id           { name?, description?, icon? }
DELETE /api/tables/:id

POST   /api/tables/:id/columns   { name, type, config?, position? }
PUT    /api/columns/:id          { name?, type?, width?, config?, isVisible? }
DELETE /api/columns/:id
PUT    /api/tables/:id/columns/reorder  { columnIds: string[] }

GET    /api/tables/:id/rows      ?page=1&limit=50&sort=position&order=asc&filter=json
POST   /api/tables/:id/rows      { data: { [columnId]: value } } or array for bulk
PUT    /api/rows/:id             { data: { [columnId]: value } }  ← partial update (merge)
DELETE /api/rows/:id             or POST /api/tables/:id/rows/bulk-delete { rowIds: string[] }

POST   /api/tables/:id/import    multipart form: csv file + columnMapping JSON
GET    /api/tables/:id/export    ?format=csv|json

POST   /api/enrichment/configure   { tableId, columnId, provider, providerConfig, inputMapping }
POST   /api/enrichment/run         { tableId, columnId, rowIds?: string[] } ← run for specific rows or all
GET    /api/enrichment/status/:tableId  → SSE stream of enrichment updates

GET    /api/api-keys              → list user's stored API keys (masked)
POST   /api/api-keys              { provider, key, label? }
DELETE /api/api-keys/:id
```

---

## ENRICHMENT ENGINE (apps/api/src/engine/)

### Architecture

```
User clicks "Enrich" 
  → POST /api/enrichment/run
  → Creates EnrichmentJob records (status: "queued")
  → Adds jobs to BullMQ queue "enrichment"
  → Returns 202 Accepted

BullMQ Worker picks up job
  → Reads enrichment_config for this column
  → Evaluates runCondition (skip if condition not met)
  → Runs provider.execute(input)
  → If waterfall: try next provider on failure
  → Saves result to rows.data[columnId]
  → Updates enrichmentStatus to "done" or "error"
  → Publishes update to Redis pub/sub channel "enrichment:{tableId}"

SSE Endpoint (/api/enrichment/status/:tableId)
  → Subscribes to Redis pub/sub channel
  → Streams updates: { rowId, columnId, status, value? }
  → Frontend updates cell in real-time
```

### Provider Interface (apps/api/src/providers/base.ts)

```typescript
export interface ProviderInput {
  rowData: Record<string, any>;       // all column values for this row
  columnConfig: Record<string, any>;  // the enrichment column's config
  inputMapping: Record<string, string>; // maps provider input fields → column IDs
}

export interface ProviderResult {
  success: boolean;
  value: any;           // the enriched value to store
  rawResponse?: any;    // full API response for debugging
  error?: string;
}

export interface EnrichmentProvider {
  id: string;
  name: string;
  description: string;
  configSchema: z.ZodSchema;  // Zod schema for providerConfig validation
  execute(input: ProviderInput): Promise<ProviderResult>;
}
```

### Provider Implementations

#### 1. Claude AI Research (PRIORITY — build first)
```
id: "claude_research"
Purpose: Research anything about a person/company using AI
Input: prompt template + row data
Process:
  1. Substitute {{columnName}} variables in prompt with row data
  2. Call Anthropic API: model "claude-sonnet-4-5-20250929", max_tokens 1024
  3. System prompt: "You are a data research assistant. Answer concisely in 1-3 sentences. Return ONLY the answer, no preamble."
  4. User message: the substituted prompt
  5. Return content[0].text as the value
Config schema: { prompt: string }
Example prompt: "What does {{Company Name}} do? One sentence."
```

#### 2. Claude AI Writer
```
id: "claude_writer"
Purpose: Generate personalized copy
Input: writing prompt + row data
Process: Same as research but system prompt is:
  "You are an expert copywriter. Write the requested content. Be concise and personalized. Return ONLY the content, no quotes or preamble."
Config schema: { prompt: string, tone?: "professional"|"casual"|"friendly" }
Example: "Write a cold email intro for {{Full Name}} at {{Company Name}} referencing their role as {{Job Title}}"
```

#### 3. Claude AI Categorizer
```
id: "claude_categorizer" 
Purpose: Classify/score rows
Input: classification prompt + categories + row data
Process: System prompt includes the categories. Ask Claude to pick one and explain briefly.
  Response format: JSON { "category": "...", "confidence": 0.9, "reason": "..." }
  Parse and store the category as the cell value. Store full response in rawResponse.
Config schema: { prompt: string, categories: string[] }
Example: categories=["Hot Lead", "Warm Lead", "Cold Lead", "Not a Fit"], prompt="Classify {{Company Name}} ({{Industry}}, {{Employee Count}} employees) as a potential customer for our B2B SaaS product"
```

#### 4. Web Scraper
```
id: "web_scraper"
Purpose: Fetch a URL and extract info using AI
Input: URL from another column + extraction prompt
Process:
  1. Get URL from sourceColumnId
  2. Fetch the URL (use fetch with timeout 10s, extract text from HTML — strip tags)
  3. Truncate to 4000 chars
  4. Send to Claude: "Extract from this webpage: {prompt}\n\nWebpage content:\n{text}"
  5. Return extracted value
Config schema: { prompt: string, sourceColumnId: string }
Example: sourceColumnId points to "Website" column, prompt="Extract the company's one-line description"
```

#### 5. Custom HTTP API
```
id: "custom_http"
Purpose: Call any external API
Input: URL template, method, headers, body template
Process:
  1. Substitute {{columnName}} in URL, headers, body
  2. Make HTTP request
  3. Extract value from response using resultPath (dot notation: "data.results[0].email")
Config schema: { url: string, method: "GET"|"POST", headers?: object, bodyTemplate?: string, resultPath: string }
```

---

## FRONTEND COMPONENTS SPEC

### 1. AppShell (components/layout/AppShell.tsx)
- Left sidebar (280px, collapsible): workspace name, table list, "New Table" button
- Top bar: current table name (editable), breadcrumbs
- Main area: full-width table view
- Use Tailwind: bg-gray-50 body, white sidebar, gray-900 text

### 2. DataTable (components/table/DataTable.tsx) — THE CORE COMPONENT
This is the most important component. It must feel like a real spreadsheet.

**Setup:**
- Use `useReactTable` from @tanstack/react-table
- Use `useVirtualizer` from @tanstack/react-virtual for row virtualization
- Table container: `overflow: auto, height: calc(100vh - 120px)`
- Use CSS Grid layout for the table (display: grid on table/thead/tbody)
- Sticky header row (position: sticky, top: 0, z-10)
- First column sticky (position: sticky, left: 0)

**Column definitions — dynamically generated from DB columns:**
```tsx
// For each column from the API, create a TanStack ColumnDef:
const columnDefs = columns.map(col => ({
  id: col.id,
  accessorFn: (row) => row.data[col.id],
  header: () => <ColumnHeader column={col} />,
  cell: (info) => <CellRenderer column={col} value={info.getValue()} row={info.row.original} />,
  size: col.width,
  enableSorting: true,
  enableResizing: true,
}));

// Prepend a checkbox column and row number column
// Append an "Add Column" button column (sticky right)
```

**Row virtualization:**
```tsx
const rowVirtualizer = useVirtualizer({
  count: rows.length,
  getScrollElement: () => tableContainerRef.current,
  estimateSize: () => 40, // row height 40px
  overscan: 10,
});
```

**Features to implement (in order):**
1. Render columns and rows from API data
2. Column resizing (drag handle on header right edge, cursor: col-resize)
3. Inline cell editing (click cell → show input, blur/Enter → save via PATCH API, Escape → cancel)
4. Row selection (checkbox column, Shift+click for range)
5. Add row (button at bottom: "+" → POST new row with empty data)
6. Add column (button on right: "+" → opens dropdown to pick column type → POST new column)
7. Column header right-click menu: Rename, Change Type, Sort Asc, Sort Desc, Hide, Delete
8. Keyboard: Tab moves to next cell, Enter moves down, Escape cancels edit
9. Bulk actions bar (appears when rows selected): Delete, Enrich Selected, Export Selected

### 3. CellRenderer (components/table/CellRenderer.tsx)
Switch on column.type to render appropriate cell:

```tsx
switch (column.type) {
  case "text": return <TextCell />;        // plain text, truncate with ellipsis
  case "number": return <NumberCell />;     // right-aligned, formatted
  case "url": return <UrlCell />;          // clickable link icon + text
  case "email": return <EmailCell />;      // mailto link
  case "phone": return <PhoneCell />;      // tel link
  case "select": return <SelectCell />;    // colored badge
  case "multi_select": return <MultiSelectCell />; // multiple colored badges
  case "date": return <DateCell />;        // formatted date
  case "boolean": return <BooleanCell />;  // checkbox
  case "ai_research":
  case "ai_write":
  case "ai_categorize":
  case "web_scrape":
  case "api_enrichment":
    return <EnrichmentCell />;             // value + status indicator (spinner/check/error)
}
```

**EnrichmentCell specifics:**
- Show a small spinner (⏳) when status is "running"
- Show a green dot (●) when "done"
- Show a red dot (●) when "error" — hover to see error message
- Show "—" with a gray "Run" button when empty/pending
- Click on cell to see full enrichment result in a slide-over panel

### 4. ColumnHeader (components/table/ColumnHeader.tsx)
- Column type icon (from lucide: Type for text, Hash for number, Link for url, Mail for email, Brain for AI columns, etc.)
- Column name (text, editable on double-click)
- Resize handle (absolute right, 4px wide, cursor: col-resize)
- Click: toggle sort
- Right-click or dropdown button: context menu

### 5. EnrichmentSidebar (components/enrichment/EnrichmentSidebar.tsx)
Opens as a right sidebar (400px) when configuring an enrichment column.
- Provider selector: dropdown with available providers
- Prompt editor: textarea with {{variable}} autocomplete
- Input mapping: for each provider input, select which table column feeds it
- "Test on first row" button: runs enrichment on row 1, shows preview
- "Run All" button: triggers enrichment for all rows
- "Run Selected" button: triggers for selected rows only

### 6. CSVImport (components/import/CSVImport.tsx)
- File drop zone (dashed border, accepts .csv)
- After upload: show column mapping UI
  - Left: CSV column names (auto-detected)
  - Right: dropdown to map to existing table column OR create new column (with type auto-detect)
  - Preview: first 5 rows
- "Import" button: sends to API

### 7. TableSidebar (components/layout/TableSidebar.tsx)
- Workspace name at top
- "New Table" button
- List of tables: icon + name, click to navigate
- Active table highlighted
- Right-click on table: Rename, Duplicate, Delete

---

## ZUSTAND STORES

### tableStore.ts
```typescript
interface TableStore {
  tables: Table[];
  activeTableId: string | null;
  columns: Column[];
  rows: Row[];
  loading: boolean;
  
  // Actions
  fetchTables: (workspaceId: string) => Promise<void>;
  setActiveTable: (tableId: string) => Promise<void>; // fetches columns + rows
  addColumn: (column: Partial<Column>) => Promise<void>;
  updateColumn: (id: string, updates: Partial<Column>) => Promise<void>;
  deleteColumn: (id: string) => Promise<void>;
  addRow: (data?: Record<string, any>) => Promise<void>;
  updateCell: (rowId: string, columnId: string, value: any) => Promise<void>; // optimistic
  deleteRows: (rowIds: string[]) => Promise<void>;
  importCSV: (file: File, mapping: Record<string, string>) => Promise<void>;
}
```

### selectionStore.ts
```typescript
interface SelectionStore {
  selectedRowIds: Set<string>;
  activeCell: { rowId: string; columnId: string } | null;
  editingCell: { rowId: string; columnId: string } | null;
  
  toggleRowSelection: (rowId: string) => void;
  selectRange: (fromRowId: string, toRowId: string) => void;
  selectAll: () => void;
  clearSelection: () => void;
  setActiveCell: (rowId: string, columnId: string) => void;
  startEditing: (rowId: string, columnId: string) => void;
  stopEditing: () => void;
}
```

### enrichmentStore.ts
```typescript
interface EnrichmentStore {
  // Status per cell: { [rowId-columnId]: "pending"|"running"|"done"|"error" }
  statuses: Record<string, string>;
  
  // SSE connection management
  connectSSE: (tableId: string) => void;
  disconnectSSE: () => void;
  
  // Actions
  runEnrichment: (tableId: string, columnId: string, rowIds?: string[]) => Promise<void>;
  updateStatus: (rowId: string, columnId: string, status: string, value?: any) => void;
}
```

---

## BUILD PHASES — Execute in order. Do NOT skip ahead.

### PHASE 1: Scaffold (do this first, ~30 min)

```bash
# 1. Create monorepo
mkdir clayflow && cd clayflow
npm init -y
npx create-turbo@latest . --skip-install

# 2. Create the three packages
mkdir -p apps/web apps/api packages/shared packages/db

# 3. Setup each package.json, tsconfig.json
# 4. Install all dependencies (see TECH STACK)
# 5. Create docker-compose.yml
# 6. docker compose up -d
# 7. Setup Vite for web, tsx/tsup for api
# 8. Create turbo.json with dev/build/typecheck/lint pipelines
# 9. Verify: `npm run dev` starts both web (5173) and api (3001)
```

**Acceptance: Both `localhost:5173` (shows "ClayFlow" heading) and `localhost:3001/api/health` (returns `{ok: true}`) work.**

### PHASE 2: Database + Auth (~1 hour)

1. Write complete Drizzle schema in `packages/db/src/schema.ts`
2. Configure `drizzle.config.ts` pointing to DATABASE_URL
3. Run `npx drizzle-kit generate` and `npx drizzle-kit migrate`
4. Write seed script: creates 1 user, 1 workspace, 1 table with 5 columns (Name/text, Company/text, Email/email, Website/url, Notes/text) and 10 sample rows
5. Setup better-auth in API with email+password
6. Create auth routes: signup, login, logout, me
7. Create auth middleware that validates session on all /api/* routes (except auth routes)
8. Frontend: create login/signup pages, auth store, protected route wrapper

**Acceptance: Can signup, login, and GET /api/auth/me returns user. Unauthorized requests get 401.**

### PHASE 3: Table CRUD + Spreadsheet UI (~3 hours) ⭐ CRITICAL

1. Create all API routes for tables, columns, rows (see API ROUTES section)
2. Build the `AppShell` layout with sidebar
3. Build `TableSidebar` with table list, new table button
4. Build `DataTable` with TanStack Table:
   - Dynamic columns from API
   - Virtual scrolling with TanStack Virtual
   - All cell renderers for data types (text, number, url, email, phone, select, date, boolean)
   - Inline editing (click → input → blur saves)
   - Column resizing
   - Row selection with checkboxes
   - Add row button
   - Add column button with type picker dropdown
5. Build column header with sort toggle and context menu
6. Build bulk actions bar (delete selected)
7. Add keyboard navigation (Tab, Enter, Escape)

**Acceptance: Can create a table, add columns of different types, add/edit/delete rows, resize columns, sort by column. Feels responsive with 100+ rows.**

### PHASE 4: CSV Import/Export (~1 hour)

1. Build CSV import endpoint (multipart upload, papaparse on server)
2. Build CSVImport component with file drop, column mapping, preview
3. Build CSV export endpoint (stream rows as CSV)
4. Add "Import CSV" button to table toolbar
5. Add "Export" button to table toolbar

**Acceptance: Can upload a CSV with 500 rows, map columns, import. Can export the table as CSV.**

### PHASE 5: Enrichment Engine (~3 hours) ⭐ CORE VALUE

1. Setup BullMQ queue named "enrichment" with Redis connection
2. Implement the EnrichmentProvider interface and registry
3. Build `claude_research` provider (see spec above)
4. Build `claude_writer` provider
5. Build `claude_categorizer` provider
6. Build enrichment engine: receives job → resolves provider → executes → saves result
7. Build BullMQ worker that processes the queue
8. Build enrichment API routes (configure, run, status SSE)
9. Build SSE endpoint using Redis pub/sub for real-time updates
10. Frontend: when adding a column with AI type, open EnrichmentSidebar
11. Frontend: EnrichmentSidebar with prompt editor, variable autocomplete, test button
12. Frontend: EnrichmentCell component showing status + value
13. Frontend: "Enrich" button in column header menu and bulk actions
14. Frontend: connect to SSE, update cells in real-time as enrichment completes
15. Build `web_scraper` provider
16. Build `custom_http` provider

**Acceptance: Can add an "AI Research" column with prompt "What does {{Company}} do?", click "Run All", and watch cells fill in one by one in real-time via SSE.**

### PHASE 6: Polish + Settings (~2 hours)

1. API keys management page (CRUD for user's external API keys, encrypted storage)
2. Table settings: rename, delete, duplicate table
3. Column reordering via drag and drop (dnd-kit)
4. Empty states for every view
5. Loading skeletons for table
6. Toast notifications (use sonner) for all actions
7. Error boundaries with friendly error pages
8. Dark mode (Tailwind dark: classes, toggle in header)
9. Responsive sidebar (collapse on small screens)

**Acceptance: App feels polished. No broken states. Dark mode works. API keys can be saved and used by providers.**

### PHASE 7: Landing Page + Deploy (~1 hour)

1. Create a landing page at "/" (unauthenticated users see this):
   - Hero: "The spreadsheet that fills itself" + screenshot
   - Features: 3 cards (AI Enrichment, CSV Import, Multiple Providers)
   - CTA: "Get Started Free" → /signup
2. Dockerfile for API (Node 20 Alpine, multi-stage build)
3. Dockerfile for Web (build Vite, serve with nginx)
4. docker-compose.prod.yml with all services
5. README with setup instructions

**Acceptance: Can `docker compose -f docker-compose.prod.yml up` and access the full working app.**

---

## UI DESIGN SYSTEM

- **Colors:** Primary: indigo-600. Success: emerald-500. Error: red-500. Warning: amber-500.
- **Font:** Inter (import from Google Fonts), system-ui fallback
- **Border radius:** rounded-lg for cards/modals, rounded-md for buttons/inputs, rounded-sm for table cells
- **Shadows:** shadow-sm for cards, shadow-lg for modals/dropdowns
- **Table cell height:** 40px. Font size: 14px. Padding: 8px 12px.
- **Table header:** bg-gray-50, font-medium, text-gray-600, text-xs uppercase tracking-wider
- **Sidebar:** bg-white, border-r border-gray-200, w-64
- **Active table in sidebar:** bg-indigo-50, text-indigo-700, font-medium
- **Enrichment status icons:** 
  - Pending: gray circle (text-gray-300)
  - Running: animate-spin loader (text-indigo-500)
  - Done: green circle (text-emerald-500)
  - Error: red circle (text-red-500)

---

## COMMON GOTCHAS — READ BEFORE CODING

1. **TanStack Table + Virtual:** Use CSS Grid (`display: grid`) for the table layout, NOT default table display. This is required for virtual scrolling to work with sticky headers. See the TanStack virtualized-rows example.

2. **JSONB in Drizzle:** Use `jsonb()` type. When querying, cast with `sql` template if needed. For partial updates to rows.data, use `sql\`jsonb_set(data, '{${columnId}}', '${JSON.stringify(value)}')\`` or fetch-merge-save in the app layer.

3. **SSE with Hono:** Use `c.header('Content-Type', 'text/event-stream')`, `c.header('Cache-Control', 'no-cache')`, `c.header('Connection', 'keep-alive')`. Return a ReadableStream. Subscribe to Redis pub/sub and pipe messages.

4. **BullMQ concurrency:** Set worker concurrency to 5. Each job should have a timeout of 30 seconds. Use `removeOnComplete: { count: 1000 }` and `removeOnFail: { count: 5000 }`.

5. **Optimistic updates:** When user edits a cell, update Zustand store immediately, then PATCH API in background. If API fails, revert the store and show error toast.

6. **Claude API calls:** Always use `claude-sonnet-4-5-20250929` model. Set max_tokens to 1024. Add timeout of 30 seconds. Wrap in try-catch. If rate limited, retry with exponential backoff (1s, 2s, 4s, max 3 retries).

7. **Column ID generation:** Use `crypto.randomUUID()` on the server when creating columns. Never let the client generate IDs.

8. **Row position:** Use float/real for position. When inserting between rows at position 3.0 and 4.0, use 3.5. When reordering, recalculate positions to normalize (1.0, 2.0, 3.0...) if gaps get too small (< 0.001).

9. **Tailwind v4:** Uses the new CSS-based configuration. Import with `@import "tailwindcss"` in your main CSS file. Use `@theme` for customization instead of tailwind.config.ts.

10. **CORS:** Configure Hono CORS middleware to allow `CORS_ORIGIN` env var. Include credentials.

---

## SEED DATA (packages/db/src/seed.ts)

Create this exact seed data for demo purposes:

**User:** email: demo@clayflow.com, password: "password123", name: "Demo User"

**Workspace:** name: "My Workspace"

**Table:** name: "Prospect List", description: "My first prospect list"

**Columns (in order):**
1. "Full Name" (text)
2. "Company" (text)
3. "Job Title" (text)
4. "Email" (email)
5. "Website" (url)
6. "Company Size" (select, options: ["1-10", "11-50", "51-200", "201-1000", "1000+"])
7. "Notes" (text)

**Rows (10 rows with realistic fake data):**
| Full Name | Company | Job Title | Email | Website | Company Size | Notes |
|-----------|---------|-----------|-------|---------|-------------|-------|
| Sarah Chen | Acme Corp | VP Marketing | sarah@acme.com | https://acme.com | 201-1000 | Met at SaaStr |
| James Wilson | TechStart Inc | CTO | james@techstart.io | https://techstart.io | 11-50 | Series A funded |
| Priya Patel | DataFlow | Head of Growth | priya@dataflow.com | https://dataflow.com | 51-200 | Uses HubSpot |
| Marcus Johnson | CloudScale | CEO | marcus@cloudscale.ai | https://cloudscale.ai | 11-50 | AI infrastructure |
| Lisa Thompson | BrightEdge | Dir. of Sales | lisa@brightedge.co | https://brightedge.co | 201-1000 | Enterprise focus |
| Alex Rivera | Nimbus Labs | Product Lead | alex@nimbuslabs.dev | https://nimbuslabs.dev | 1-10 | Pre-seed |
| Emma Davis | GrowthOS | CMO | emma@growthos.com | https://growthos.com | 51-200 | PLG motion |
| Ryan Kim | Vertex AI | Eng Manager | ryan@vertex-ai.com | https://vertex-ai.com | 201-1000 | ML/AI focus |
| Nina Sharma | SalesForge | VP Revenue | nina@salesforge.io | https://salesforge.io | 51-200 | Outbound heavy |
| Tom Anderson | LaunchPad | Founder | tom@launchpad.vc | https://launchpad.vc | 1-10 | Investor |

---

## FINAL CHECKLIST — VERIFY BEFORE MARKING DONE

- [ ] `docker compose up -d` starts Postgres + Redis
- [ ] `npm run dev` starts both frontend and backend
- [ ] Can signup and login
- [ ] Can create a table with columns
- [ ] Can add, edit, delete rows
- [ ] Inline cell editing works (click, type, blur saves)
- [ ] Column resizing works
- [ ] CSV import works with column mapping
- [ ] CSV export works
- [ ] Can add an AI Research column with a prompt
- [ ] Enrichment runs and cells update in real-time via SSE
- [ ] AI Writer and AI Categorizer enrichment types work
- [ ] Web scraper enrichment works
- [ ] API keys can be saved and used
- [ ] Dark mode toggle works
- [ ] App looks professional (not like a dev prototype)
- [ ] No TypeScript errors (`npm run typecheck` passes)
- [ ] Core flows have tests
- [ ] Seed data loads correctly
- [ ] Landing page looks good for unauthenticated users
