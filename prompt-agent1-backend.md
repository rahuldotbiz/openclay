Read CLAUDE.md in this directory. You are AGENT 1 — responsible for BACKEND ONLY.

You are building: packages/db, packages/shared, and apps/api. Do NOT touch apps/web (another agent is handling frontend).

Do NOT ask questions. Every decision is in CLAUDE.md.

Execute in this order:

## Step 1: Shared Package
Create packages/shared with:
- src/types.ts — all TypeScript interfaces (Table, Column, Row, EnrichmentConfig, EnrichmentJob, User, Workspace, ApiKey)
- src/constants.ts — COLUMN_TYPES enum, isEnrichmentColumn helper
- src/validators.ts — Zod schemas for all API inputs (createTable, createColumn, createRow, updateCell, enrichmentConfig, importCSV, etc.)
- package.json with name "@clayflow/shared", exports properly configured
- tsconfig.json

## Step 2: Database Package
Create packages/db with:
- src/schema.ts — complete Drizzle schema (all 8 tables from CLAUDE.md: users, workspaces, tables, columns, rows, enrichment_configs, enrichment_jobs, api_keys) with all indexes
- src/migrate.ts — migration runner script
- src/seed.ts — seed script with exact data from CLAUDE.md (1 user, 1 workspace, 1 table, 7 columns, 10 rows)
- drizzle.config.ts pointing to DATABASE_URL
- Run: npx drizzle-kit generate && npx drizzle-kit migrate
- Run seed script to verify

## Step 3: API Server
Create apps/api with Hono v4:
- src/index.ts — Hono app with CORS, error handler, all route groups
- src/lib/db.ts — Drizzle client connection
- src/lib/redis.ts — ioredis client
- src/lib/queue.ts — BullMQ queue setup
- src/lib/encryption.ts — encrypt/decrypt API keys (use crypto.createCipheriv with aes-256-gcm)
- src/middleware/auth.ts — better-auth session validation middleware
- src/middleware/errorHandler.ts — global error handler returning JSON errors

## Step 4: Auth Routes
- src/routes/auth.ts — POST /signup, POST /login, POST /logout, GET /me
- Setup better-auth with email+password strategy
- Hash passwords, create sessions in Redis

## Step 5: CRUD Routes
All routes use auth middleware. All inputs validated with Zod from @clayflow/shared.
- src/routes/workspaces.ts — GET /api/workspaces, POST /api/workspaces
- src/routes/tables.ts — full CRUD as specified in CLAUDE.md
- src/routes/columns.ts — CRUD + reorder
- src/routes/rows.ts — CRUD + bulk delete + partial cell update (merge into JSONB)
- src/routes/api-keys.ts — CRUD with encrypted storage
- src/routes/import.ts — POST multipart CSV upload, parse with papaparse, bulk insert
- src/routes/export.ts — GET /api/tables/:id/export?format=csv

## Step 6: Enrichment Engine (MOST IMPORTANT)
- src/providers/base.ts — EnrichmentProvider interface + ProviderRegistry
- src/providers/claude-research.ts — Claude AI Research provider (uses @anthropic-ai/sdk, model claude-sonnet-4-5-20250929, substitutes {{variables}} in prompts)
- src/providers/claude-writer.ts — Claude AI Writer provider
- src/providers/claude-categorizer.ts — Claude AI Categorizer (returns JSON with category + confidence)
- src/providers/web-scraper.ts — fetches URL, strips HTML, sends to Claude for extraction
- src/providers/custom-http.ts — calls user-defined APIs with template substitution
- src/engine/enrichment-engine.ts — orchestrates: resolve config → evaluate conditions → pick provider → execute → save result → publish update
- src/engine/waterfall.ts — tries providers in order, stops on first success
- src/engine/condition-eval.ts — evaluates "only run if" conditions
- src/workers/enrichment-worker.ts — BullMQ worker, concurrency 5, timeout 30s
- src/routes/enrichment.ts — POST /configure, POST /run, GET /status/:tableId (SSE via Redis pub/sub)

## Step 7: SSE Endpoint
- GET /api/enrichment/status/:tableId returns SSE stream
- Subscribe to Redis pub/sub channel "enrichment:{tableId}"
- Each message: { event: "update", data: { rowId, columnId, status, value, error? } }
- Keep connection alive with heartbeat every 15s

After each step: git add -A && git commit -m "backend(step-N): description"

Run typecheck after Steps 2, 5, and 6. Fix all errors before continuing.

Start now. Step 1: Shared Package.
