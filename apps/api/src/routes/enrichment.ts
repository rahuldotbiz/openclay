import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { eq, and } from "drizzle-orm";
import { db } from "../lib/db.js";
import {
  tables,
  columns,
  enrichmentConfigs,
  workspaces,
} from "@clayflow/db/schema";
import { authMiddleware, type AuthUser } from "../middleware/auth.js";
import { configureEnrichmentSchema, runEnrichmentSchema } from "@clayflow/shared";
import { queueEnrichmentJobs } from "../engine/enrichment.js";
import { pubsub } from "../lib/redis.js";
import { getAllProviders } from "../providers/index.js";

const enrichmentRoutes = new Hono<{ Variables: { user: AuthUser } }>();

enrichmentRoutes.use("*", authMiddleware);

// Helper to verify table ownership
async function verifyTableOwnership(
  tableId: string,
  userId: string
): Promise<{ table: typeof tables.$inferSelect | null; error?: string }> {
  const [table] = await db.select().from(tables).where(eq(tables.id, tableId));

  if (!table) {
    return { table: null, error: "Table not found" };
  }

  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(
      and(eq(workspaces.id, table.workspaceId), eq(workspaces.ownerId, userId))
    );

  if (!workspace) {
    return { table: null, error: "Table not found" };
  }

  return { table };
}

// GET /api/enrichment/providers - List available providers
enrichmentRoutes.get("/providers", (c) => {
  const providers = getAllProviders().map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
  }));
  return c.json(providers);
});

// POST /api/enrichment/configure - Configure enrichment for a column
enrichmentRoutes.post("/configure", async (c) => {
  const user = c.get("user");
  const body = await c.req.json();

  const parsed = configureEnrichmentSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", details: parsed.error.issues }, 400);
  }

  const { tableId, columnId, provider, providerConfig, inputMapping } = parsed.data;

  // Verify ownership
  const { table, error } = await verifyTableOwnership(tableId, user.id);
  if (!table) {
    return c.json({ error }, 404);
  }

  // Verify column exists
  const [column] = await db
    .select()
    .from(columns)
    .where(eq(columns.id, columnId));

  if (!column || column.tableId !== tableId) {
    return c.json({ error: "Column not found" }, 404);
  }

  // Upsert enrichment config
  const existing = await db
    .select()
    .from(enrichmentConfigs)
    .where(eq(enrichmentConfigs.columnId, columnId));

  if (existing.length > 0) {
    await db
      .update(enrichmentConfigs)
      .set({
        provider,
        providerConfig,
        inputMapping,
        updatedAt: new Date(),
      })
      .where(eq(enrichmentConfigs.columnId, columnId));
  } else {
    await db.insert(enrichmentConfigs).values({
      tableId,
      columnId,
      provider,
      providerConfig,
      inputMapping,
      waterfallOrder: 0,
    });
  }

  // Update column config
  const existingConfig = (column.config || {}) as Record<string, unknown>;
  await db
    .update(columns)
    .set({
      config: { ...existingConfig, provider, ...providerConfig },
      updatedAt: new Date(),
    })
    .where(eq(columns.id, columnId));

  return c.json({ success: true });
});

// POST /api/enrichment/run - Run enrichment for rows
enrichmentRoutes.post("/run", async (c) => {
  const user = c.get("user");
  const body = await c.req.json();

  const parsed = runEnrichmentSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", details: parsed.error.issues }, 400);
  }

  const { tableId, columnId, rowIds } = parsed.data;

  // Verify ownership
  const { table, error } = await verifyTableOwnership(tableId, user.id);
  if (!table) {
    return c.json({ error }, 404);
  }

  try {
    const result = await queueEnrichmentJobs(tableId, columnId, rowIds);
    return c.json(result, 202);
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : "Failed to queue jobs" },
      400
    );
  }
});

// GET /api/enrichment/status/:tableId - SSE stream of enrichment updates
enrichmentRoutes.get("/status/:tableId", async (c) => {
  const user = c.get("user");
  const tableId = c.req.param("tableId");

  // Verify ownership
  const { table, error } = await verifyTableOwnership(tableId, user.id);
  if (!table) {
    return c.json({ error }, 404);
  }

  return streamSSE(c, async (stream) => {
    const subscriber = pubsub.subscriber.duplicate();

    await subscriber.subscribe(`enrichment:${tableId}`);

    subscriber.on("message", async (channel, message) => {
      if (channel === `enrichment:${tableId}`) {
        await stream.writeSSE({
          data: message,
          event: "update",
        });
      }
    });

    // Keep connection alive with heartbeat
    const heartbeat = setInterval(async () => {
      try {
        await stream.writeSSE({
          data: "ping",
          event: "heartbeat",
        });
      } catch {
        clearInterval(heartbeat);
      }
    }, 30000);

    // Wait for client disconnect
    try {
      await stream.sleep(Number.MAX_SAFE_INTEGER);
    } finally {
      clearInterval(heartbeat);
      await subscriber.unsubscribe(`enrichment:${tableId}`);
      subscriber.disconnect();
    }
  });
});

// GET /api/enrichment/config/:columnId - Get enrichment config for a column
enrichmentRoutes.get("/config/:columnId", async (c) => {
  const user = c.get("user");
  const columnId = c.req.param("columnId");

  const [column] = await db
    .select()
    .from(columns)
    .where(eq(columns.id, columnId));

  if (!column) {
    return c.json({ error: "Column not found" }, 404);
  }

  // Verify ownership
  const { table, error } = await verifyTableOwnership(column.tableId, user.id);
  if (!table) {
    return c.json({ error }, 404);
  }

  const [config] = await db
    .select()
    .from(enrichmentConfigs)
    .where(eq(enrichmentConfigs.columnId, columnId));

  return c.json(config || null);
});

export { enrichmentRoutes };
