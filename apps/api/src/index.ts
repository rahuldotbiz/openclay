import { config } from "dotenv";
import { resolve } from "path";

// Load .env from monorepo root
config({ path: resolve(process.cwd(), "../../.env") });

import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { authRoutes } from "./routes/auth.js";
import { workspacesRoutes } from "./routes/workspaces.js";
import { tablesRoutes } from "./routes/tables.js";
import { columnsRoutes } from "./routes/columns.js";
import { rowsRoutes } from "./routes/rows.js";
import { importExportRoutes } from "./routes/import-export.js";
import { enrichmentRoutes } from "./routes/enrichment.js";
import { startEnrichmentWorker } from "./workers/enrichment.js";

const app = new Hono();

// Middleware
app.use("*", logger());
app.use(
  "*",
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);

// Health check
app.get("/api/health", (c) => {
  return c.json({ ok: true });
});

// Auth routes (handled by better-auth)
app.route("/api/auth", authRoutes);

// API routes
app.route("/api/workspaces", workspacesRoutes);
app.route("/api/tables", tablesRoutes);
app.route("/api/columns", columnsRoutes);
app.route("/api/rows", rowsRoutes);

// Also mount rows under tables for convenience
app.route("/api/tables", rowsRoutes);

// Import/Export routes
app.route("/api/tables", importExportRoutes);

// Enrichment routes
app.route("/api/enrichment", enrichmentRoutes);

// Root route
app.get("/", (c) => {
  return c.json({ message: "ClayFlow API" });
});

const port = parseInt(process.env.API_PORT || "3001", 10);

console.log(`Starting ClayFlow API on port ${port}...`);

// Start enrichment worker
startEnrichmentWorker();

serve({
  fetch: app.fetch,
  port,
});

export default app;
