import { Hono } from "hono";
import { eq, and, asc, desc, sql } from "drizzle-orm";
import { db } from "../lib/db.js";
import { tables, rows, workspaces } from "@clayflow/db/schema";
import { authMiddleware, type AuthUser } from "../middleware/auth.js";
import { updateRowSchema, bulkDeleteRowsSchema } from "@clayflow/shared";

const rowsRoutes = new Hono<{ Variables: { user: AuthUser } }>();

rowsRoutes.use("*", authMiddleware);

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

// GET /api/tables/:id/rows - Get rows with pagination
rowsRoutes.get("/:tableId/rows", async (c) => {
  const user = c.get("user");
  const tableId = c.req.param("tableId");
  const page = parseInt(c.req.query("page") || "1", 10);
  const limit = Math.min(parseInt(c.req.query("limit") || "50", 10), 100);
  const sortBy = c.req.query("sort") || "position";
  const order = c.req.query("order") || "asc";

  const { table, error } = await verifyTableOwnership(tableId, user.id);
  if (!table) {
    return c.json({ error }, 404);
  }

  const offset = (page - 1) * limit;

  // Get total count
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(rows)
    .where(eq(rows.tableId, tableId));

  // Get rows
  const orderColumn = sortBy === "position" ? rows.position : rows.createdAt;
  const orderFn = order === "desc" ? desc : asc;

  const tableRows = await db
    .select()
    .from(rows)
    .where(eq(rows.tableId, tableId))
    .orderBy(orderFn(orderColumn))
    .limit(limit)
    .offset(offset);

  return c.json({
    rows: tableRows,
    total: Number(count),
    page,
    limit,
    hasMore: offset + tableRows.length < Number(count),
  });
});

// POST /api/tables/:id/rows - Create row(s)
rowsRoutes.post("/:tableId/rows", async (c) => {
  const user = c.get("user");
  const tableId = c.req.param("tableId");
  const body = await c.req.json();

  const { table, error } = await verifyTableOwnership(tableId, user.id);
  if (!table) {
    return c.json({ error }, 404);
  }

  // Get max position
  const [maxRow] = await db
    .select({ maxPos: sql<number>`coalesce(max(position), 0)` })
    .from(rows)
    .where(eq(rows.tableId, tableId));

  let nextPosition = (maxRow?.maxPos || 0) + 1;

  // Handle single or bulk create
  const rowsToCreate = Array.isArray(body) ? body : [body];

  const createdRows = await db
    .insert(rows)
    .values(
      rowsToCreate.map((row) => ({
        tableId,
        data: row.data || {},
        position: nextPosition++,
        enrichmentStatus: {},
      }))
    )
    .returning();

  return c.json(Array.isArray(body) ? createdRows : createdRows[0], 201);
});

// POST /api/tables/:id/rows/bulk-delete - Bulk delete rows
rowsRoutes.post("/:tableId/rows/bulk-delete", async (c) => {
  const user = c.get("user");
  const tableId = c.req.param("tableId");
  const body = await c.req.json();

  const parsed = bulkDeleteRowsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", details: parsed.error.issues }, 400);
  }

  const { table, error } = await verifyTableOwnership(tableId, user.id);
  if (!table) {
    return c.json({ error }, 404);
  }

  for (const rowId of parsed.data.rowIds) {
    await db
      .delete(rows)
      .where(and(eq(rows.id, rowId), eq(rows.tableId, tableId)));
  }

  return c.json({ success: true, deleted: parsed.data.rowIds.length });
});

// PUT /api/rows/:id - Update row (partial update, merges data)
rowsRoutes.put("/:id", async (c) => {
  const user = c.get("user");
  const rowId = c.req.param("id");
  const body = await c.req.json();

  const parsed = updateRowSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", details: parsed.error.issues }, 400);
  }

  const [row] = await db.select().from(rows).where(eq(rows.id, rowId));

  if (!row) {
    return c.json({ error: "Row not found" }, 404);
  }

  const { table, error } = await verifyTableOwnership(row.tableId, user.id);
  if (!table) {
    return c.json({ error }, 404);
  }

  // Merge data
  const mergedData = { ...row.data, ...parsed.data.data };

  const [updated] = await db
    .update(rows)
    .set({
      data: mergedData,
      updatedAt: new Date(),
    })
    .where(eq(rows.id, rowId))
    .returning();

  return c.json(updated);
});

// DELETE /api/rows/:id - Delete single row
rowsRoutes.delete("/:id", async (c) => {
  const user = c.get("user");
  const rowId = c.req.param("id");

  const [row] = await db.select().from(rows).where(eq(rows.id, rowId));

  if (!row) {
    return c.json({ error: "Row not found" }, 404);
  }

  const { table, error } = await verifyTableOwnership(row.tableId, user.id);
  if (!table) {
    return c.json({ error }, 404);
  }

  await db.delete(rows).where(eq(rows.id, rowId));

  return c.json({ success: true });
});

export { rowsRoutes };
