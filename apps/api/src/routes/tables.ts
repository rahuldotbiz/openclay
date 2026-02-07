import { Hono } from "hono";
import { eq, and, asc } from "drizzle-orm";
import { db } from "../lib/db.js";
import { tables, columns, rows, workspaces } from "@clayflow/db/schema";
import { authMiddleware, type AuthUser } from "../middleware/auth.js";
import {
  createTableSchema,
  updateTableSchema,
  createColumnSchema,
  updateColumnSchema,
  reorderColumnsSchema,
} from "@clayflow/shared";

const tablesRoutes = new Hono<{ Variables: { user: AuthUser } }>();

tablesRoutes.use("*", authMiddleware);

// GET /api/tables - List tables
tablesRoutes.get("/", async (c) => {
  const user = c.get("user");
  const workspaceId = c.req.query("workspaceId");

  // First, get user's workspaces
  const userWorkspaces = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.ownerId, user.id));

  const workspaceIds = userWorkspaces.map((w) => w.id);

  if (workspaceIds.length === 0) {
    return c.json([]);
  }

  // Filter by workspaceId if provided
  if (workspaceId && !workspaceIds.includes(workspaceId)) {
    return c.json({ error: "Workspace not found" }, 404);
  }

  const allTables = await db
    .select()
    .from(tables)
    .where(
      workspaceId
        ? eq(tables.workspaceId, workspaceId)
        : eq(tables.workspaceId, workspaceIds[0])
    );

  return c.json(allTables);
});

// POST /api/tables - Create table
tablesRoutes.post("/", async (c) => {
  const user = c.get("user");
  const body = await c.req.json();

  const parsed = createTableSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", details: parsed.error.issues }, 400);
  }

  // Verify workspace ownership
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(
      and(
        eq(workspaces.id, parsed.data.workspaceId),
        eq(workspaces.ownerId, user.id)
      )
    );

  if (!workspace) {
    return c.json({ error: "Workspace not found" }, 404);
  }

  const [table] = await db
    .insert(tables)
    .values({
      workspaceId: parsed.data.workspaceId,
      name: parsed.data.name,
      description: parsed.data.description || null,
      icon: "table",
      columnOrder: [],
    })
    .returning();

  return c.json(table, 201);
});

// GET /api/tables/:id - Get table with columns
tablesRoutes.get("/:id", async (c) => {
  const user = c.get("user");
  const tableId = c.req.param("id");

  const [table] = await db.select().from(tables).where(eq(tables.id, tableId));

  if (!table) {
    return c.json({ error: "Table not found" }, 404);
  }

  // Verify ownership
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(
      and(eq(workspaces.id, table.workspaceId), eq(workspaces.ownerId, user.id))
    );

  if (!workspace) {
    return c.json({ error: "Table not found" }, 404);
  }

  const tableColumns = await db
    .select()
    .from(columns)
    .where(eq(columns.tableId, tableId))
    .orderBy(asc(columns.position));

  return c.json({ ...table, columns: tableColumns });
});

// PUT /api/tables/:id - Update table
tablesRoutes.put("/:id", async (c) => {
  const user = c.get("user");
  const tableId = c.req.param("id");
  const body = await c.req.json();

  const parsed = updateTableSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", details: parsed.error.issues }, 400);
  }

  const [table] = await db.select().from(tables).where(eq(tables.id, tableId));

  if (!table) {
    return c.json({ error: "Table not found" }, 404);
  }

  // Verify ownership
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(
      and(eq(workspaces.id, table.workspaceId), eq(workspaces.ownerId, user.id))
    );

  if (!workspace) {
    return c.json({ error: "Table not found" }, 404);
  }

  const [updated] = await db
    .update(tables)
    .set({
      ...parsed.data,
      updatedAt: new Date(),
    })
    .where(eq(tables.id, tableId))
    .returning();

  return c.json(updated);
});

// DELETE /api/tables/:id - Delete table
tablesRoutes.delete("/:id", async (c) => {
  const user = c.get("user");
  const tableId = c.req.param("id");

  const [table] = await db.select().from(tables).where(eq(tables.id, tableId));

  if (!table) {
    return c.json({ error: "Table not found" }, 404);
  }

  // Verify ownership
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(
      and(eq(workspaces.id, table.workspaceId), eq(workspaces.ownerId, user.id))
    );

  if (!workspace) {
    return c.json({ error: "Table not found" }, 404);
  }

  await db.delete(tables).where(eq(tables.id, tableId));

  return c.json({ success: true });
});

// POST /api/tables/:id/columns - Create column
tablesRoutes.post("/:id/columns", async (c) => {
  const user = c.get("user");
  const tableId = c.req.param("id");
  const body = await c.req.json();

  const parsed = createColumnSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", details: parsed.error.issues }, 400);
  }

  const [table] = await db.select().from(tables).where(eq(tables.id, tableId));

  if (!table) {
    return c.json({ error: "Table not found" }, 404);
  }

  // Verify ownership
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(
      and(eq(workspaces.id, table.workspaceId), eq(workspaces.ownerId, user.id))
    );

  if (!workspace) {
    return c.json({ error: "Table not found" }, 404);
  }

  // Get max position
  const existingColumns = await db
    .select()
    .from(columns)
    .where(eq(columns.tableId, tableId));

  const maxPosition = existingColumns.reduce(
    (max, col) => Math.max(max, col.position),
    -1
  );

  const [column] = await db
    .insert(columns)
    .values({
      tableId,
      name: parsed.data.name,
      type: parsed.data.type,
      config: parsed.data.config || {},
      position: parsed.data.position ?? maxPosition + 1,
      width: 200,
      isVisible: true,
    })
    .returning();

  // Update column order
  const newColumnOrder = [...table.columnOrder, column.id];
  await db
    .update(tables)
    .set({ columnOrder: newColumnOrder, updatedAt: new Date() })
    .where(eq(tables.id, tableId));

  return c.json(column, 201);
});

// PUT /api/tables/:id/columns/reorder - Reorder columns
tablesRoutes.put("/:id/columns/reorder", async (c) => {
  const user = c.get("user");
  const tableId = c.req.param("id");
  const body = await c.req.json();

  const parsed = reorderColumnsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", details: parsed.error.issues }, 400);
  }

  const [table] = await db.select().from(tables).where(eq(tables.id, tableId));

  if (!table) {
    return c.json({ error: "Table not found" }, 404);
  }

  // Verify ownership
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(
      and(eq(workspaces.id, table.workspaceId), eq(workspaces.ownerId, user.id))
    );

  if (!workspace) {
    return c.json({ error: "Table not found" }, 404);
  }

  // Update column order and positions
  await db
    .update(tables)
    .set({ columnOrder: parsed.data.columnIds, updatedAt: new Date() })
    .where(eq(tables.id, tableId));

  // Update position for each column
  for (let i = 0; i < parsed.data.columnIds.length; i++) {
    await db
      .update(columns)
      .set({ position: i, updatedAt: new Date() })
      .where(eq(columns.id, parsed.data.columnIds[i]));
  }

  return c.json({ success: true });
});

export { tablesRoutes };
