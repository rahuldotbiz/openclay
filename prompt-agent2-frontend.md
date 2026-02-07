Read CLAUDE.md in this directory. You are AGENT 2 — responsible for FRONTEND ONLY.

You are building: apps/web. Do NOT touch apps/api or packages/db (another agent is handling backend).

You CAN read and import from packages/shared (types, constants, validators). If it doesn't exist yet, create a minimal version of packages/shared/src/types.ts and packages/shared/src/constants.ts with the types and COLUMN_TYPES from CLAUDE.md so you can develop against them.

Do NOT ask questions. Every decision is in CLAUDE.md.

The backend API will be at http://localhost:3001/api. Build all frontend components assuming the API routes from CLAUDE.md exist. Use the API client to call them.

Execute in this order:

## Step 1: Scaffold
- Setup apps/web with React 18 + Vite 6
- Install: @tanstack/react-table, @tanstack/react-virtual, react-router-dom v7, zustand, tailwindcss v4, lucide-react, @dnd-kit/core, @dnd-kit/sortable, papaparse, ky, sonner (toasts)
- Setup Tailwind v4 (CSS-based config: @import "tailwindcss" in main CSS)
- Import Inter font from Google Fonts
- Setup react-router-dom with routes: /, /login, /signup, /app, /app/table/:tableId
- Create apps/web/src/lib/api.ts — ky instance with baseURL http://localhost:3001/api, credentials include

## Step 2: Layout
- src/components/layout/AppShell.tsx — sidebar (w-64, bg-white, border-r) + main content area
- src/components/layout/Sidebar.tsx — workspace name, table list (fetched from API), "New Table" button, active table highlighted with bg-indigo-50
- src/components/layout/Header.tsx — table name (editable on click), breadcrumbs, dark mode toggle, user avatar menu
- src/pages/AppLayout.tsx — wraps AppShell, fetches tables on mount
- Protected route wrapper: redirects to /login if not authenticated

## Step 3: Auth Pages
- src/pages/Login.tsx — email + password form, calls POST /api/auth/login, redirects to /app
- src/pages/Signup.tsx — name + email + password form, calls POST /api/auth/signup
- src/stores/authStore.ts — Zustand: user object, login(), signup(), logout(), checkAuth()

## Step 4: Zustand Stores
- src/stores/tableStore.ts — as specified in CLAUDE.md: tables[], activeTableId, columns[], rows[], loading, all CRUD actions that call the API
- src/stores/selectionStore.ts — selectedRowIds Set, activeCell, editingCell, all selection actions
- src/stores/enrichmentStore.ts — statuses map, SSE connection, runEnrichment action

## Step 5: DataTable Component (MOST IMPORTANT — spend extra effort here)

src/components/table/DataTable.tsx:
- Use useReactTable from @tanstack/react-table with getCoreRowModel, getSortedRowModel
- Use useVirtualizer from @tanstack/react-virtual for rows
- Table uses CSS Grid layout (display: grid on table, thead, tbody elements)
- Container: overflow auto, height calc(100vh - 120px)
- Sticky header: position sticky, top 0, z-index 10, bg-gray-50
- Dynamic columns generated from tableStore.columns:
  - Prepend checkbox column (width 40px, sticky left)
  - Prepend row number column (width 50px)  
  - Map each DB column to a TanStack ColumnDef with dynamic cell renderer
  - Append "+" add column button (width 40px, sticky right)
- Row height: 40px fixed
- Overscan: 10 rows
- Column resizing via onColumnSizingChange

## Step 6: Cell Renderers
src/components/table/CellRenderer.tsx — switches on column.type:
- TextCell: show text, truncate with ellipsis, click to edit (input type text)
- NumberCell: right-aligned, formatted with toLocaleString, click to edit (input type number)
- UrlCell: truncated URL text + external link icon, click link opens new tab, double-click to edit
- EmailCell: email text, click opens mailto, double-click to edit
- PhoneCell: phone text, click opens tel
- SelectCell: colored badge (use predefined colors cycling through indigo, emerald, amber, rose, sky), click opens dropdown
- MultiSelectCell: multiple colored badges, click opens multi-dropdown
- DateCell: formatted date (MMM D, YYYY), click opens date input
- BooleanCell: checkbox, click toggles
- EnrichmentCell: value text + status indicator:
  - pending: gray circle
  - running: spinning loader (animate-spin, text-indigo-500)
  - done: green dot (text-emerald-500)
  - error: red dot (text-red-500), hover shows error tooltip
  - empty: gray dash + small "Run" button

src/components/table/InlineEditor.tsx:
- Activated when editingCell matches this cell
- Auto-focuses input on mount
- Blur or Enter: save via tableStore.updateCell (optimistic update)
- Escape: cancel editing
- Tab: save and move to next cell

## Step 7: Column Components
- src/components/table/ColumnHeader.tsx: type icon (lucide) + name + sort indicator + resize handle (4px wide, cursor col-resize, absolute right) + dropdown menu trigger
- src/components/table/ColumnMenu.tsx: dropdown with Sort Asc, Sort Desc, separator, Rename, Change Width, separator, Hide Column, Delete Column
- src/components/table/AddColumn.tsx: "+" button that opens a dropdown/popover with column type grid (icon + label for each type from COLUMN_TYPES)

## Step 8: Row & Selection Components
- src/components/table/AddRow.tsx: row at bottom of table with "+" button, click creates empty row via API
- src/components/table/RowCheckbox.tsx: checkbox in first column, onClick toggles selection, shift+click selects range
- src/components/table/BulkActions.tsx: floating bar at bottom (appears when rows selected): "N selected" + Delete button + Enrich button + Export button + Clear selection
- src/hooks/useKeyboardNav.ts: arrow keys move activeCell, Enter starts editing, Escape stops, Tab moves right

## Step 9: CSV Import
- src/components/import/CSVImportDialog.tsx: modal dialog
  - File dropzone (dashed border, accepts .csv, drag & drop + click to browse)
  - After file selected: show column mapping
  - Left column: CSV headers (auto-detected by papaparse on client)
  - Right column: dropdown → map to existing table column OR "Create new (type)" 
  - Preview: first 5 rows in mini table
  - "Import" button: sends file + mapping to POST /api/tables/:id/import
  - Progress indicator during import
  - Success toast with row count

## Step 10: Enrichment UI
- src/components/enrichment/EnrichmentSidebar.tsx: right slide-over panel (w-96)
  - Opens when configuring an enrichment column (ai_research, ai_write, etc.)
  - Provider info: name, description
  - Prompt textarea: with {{variable}} highlighting (use regex to style them in indigo)
  - Variable autocomplete: when user types {{ show dropdown of available column names
  - Input mapping: for web_scrape, show "Source URL column" dropdown
  - "Test on first row" button: calls API, shows result preview in a box
  - "Run All Rows" button: triggers enrichment for all rows
  - "Run Selected" button: triggers for selected rows only
  - Close button

- src/hooks/useEnrichmentSSE.ts:
  - Connects to GET /api/enrichment/status/:tableId via EventSource
  - On message: parse data, call enrichmentStore.updateStatus
  - Also update the row value in tableStore.rows
  - Auto-reconnect on disconnect (with backoff)
  - Disconnect on table change or unmount

## Step 11: Polish
- Dark mode: add "dark" class toggle on html element, store preference in localStorage, use dark: variants
- Loading skeleton: for table (gray pulsing rows), for sidebar (gray pulsing list items)
- Empty states: "No tables yet" with create button, "No rows" with import/add button, "No enrichment configured" with setup prompt
- Toast notifications (sonner): on row create, delete, cell save error, enrichment complete, CSV import done
- Error boundary: src/components/ErrorBoundary.tsx wrapping main content

## Step 12: Landing Page
- src/pages/Landing.tsx (shown at "/" for unauthenticated users):
  - Hero section: "The spreadsheet that fills itself" + subheading about AI enrichment
  - Fake screenshot/illustration of the spreadsheet UI (can be a styled div that looks like a mini table)
  - 3 feature cards: "AI-Powered Enrichment" (Brain icon), "Import Anything" (Upload icon), "Real-time Updates" (Zap icon)
  - CTA button: "Get Started Free" → /signup
  - Clean, modern design. bg-white, indigo accents.

After each step: git add -A && git commit -m "frontend(step-N): description"

Run typecheck after Steps 5, 8, and 11.

Start now. Step 1: Scaffold.
