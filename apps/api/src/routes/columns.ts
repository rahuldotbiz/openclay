import { Hono } from "hono";
import { eq, and } from "drizzle-orm";
import { db } from "../lib/db.js";
import { tables, columns, workspaces } from "@clayflow/db/schema";
import { authMiddleware, type AuthUser } from "../middleware/auth.js";
import { updateColumnSchema } from "@clayflow/shared";

const columnsRoutes = new Hono<{ Variables: { user: AuthUser } }>();

columnsRoutes.use("*", authMiddleware);

// PUT /api/columns/:id - Update column
columnsRoutes.put("/:id", async (c) => {
  const user = c.get("user");
  const columnId = c.req.param("id");
  const body = await c.req.json();

  const parsed = updateColumnSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", details: parsed.error.issues }, 400);
  }

  const [column] = await db
    .select()
    .from(columns)
    .where(eq(columns.id, columnId));

  if (!column) {
    return c.json({ error: "Column not found" }, 404);
  }

  // Verify ownership through table -> workspace
  const [table] = await db
    .select()
    .from(tables)
    .where(eq(tables.id, column.tableId));

  if (!table) {
    return c.json({ error: "Column not found" }, 404);
  }

  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(
      and(eq(workspaces.id, table.workspaceId), eq(workspaces.ownerId, user.id))
    );

  if (!workspace) {
    return c.json({ error: "Column not found" }, 404);
  }

  const [updated] = await db
    .update(columns)
    .set({
      ...parsed.data,
      updatedAt: new Date(),
    })
    .where(eq(columns.id, columnId))
    .returning();

  return c.json(updated);
});

// DELETE /api/columns/:id - Delete column
columnsRoutes.delete("/:id", async (c) => {
  const user = c.get("user");
  const columnId = c.req.param("id");

  const [column] = await db
    .select()
    .from(columns)
    .where(eq(columns.id, columnId));

  if (!column) {
    return c.json({ error: "Column not found" }, 404);
  }

  // Verify ownership
  const [table] = await db
    .select()
    .from(tables)
    .where(eq(tables.id, column.tableId));

  if (!table) {
    return c.json({ error: "Column not found" }, 404);
  }

  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(
      and(eq(workspaces.id, table.workspaceId), eq(workspaces.ownerId, user.id))
    );

  if (!workspace) {
    return c.json({ error: "Column not found" }, 404);
  }

  // Remove from column order
  const newColumnOrder = table.columnOrder.filter((id) => id !== columnId);
  await db
    .update(tables)
    .set({ columnOrder: newColumnOrder, updatedAt: new Date() })
    .where(eq(tables.id, table.id));

  await db.delete(columns).where(eq(columns.id, columnId));

  return c.json({ success: true });
});

export { columnsRoutes };
