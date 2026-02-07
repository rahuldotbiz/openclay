import { Hono } from "hono";
import { eq, and, sql } from "drizzle-orm";
import Papa from "papaparse";
import { db } from "../lib/db.js";
import { tables, columns, rows, workspaces } from "@clayflow/db/schema";
import { authMiddleware, type AuthUser } from "../middleware/auth.js";

const importExportRoutes = new Hono<{ Variables: { user: AuthUser } }>();

importExportRoutes.use("*", authMiddleware);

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

// POST /api/tables/:id/import - Import CSV
importExportRoutes.post("/:id/import", async (c) => {
  const user = c.get("user");
  const tableId = c.req.param("id");

  const { table, error } = await verifyTableOwnership(tableId, user.id);
  if (!table) {
    return c.json({ error }, 404);
  }

  try {
    const formData = await c.req.formData();
    const file = formData.get("file") as File | null;
    const mappingStr = formData.get("mapping") as string | null;

    if (!file) {
      return c.json({ error: "No file provided" }, 400);
    }

    if (!mappingStr) {
      return c.json({ error: "No column mapping provided" }, 400);
    }

    const mapping: Record<string, string> = JSON.parse(mappingStr);
    const csvText = await file.text();

    // Parse CSV
    const parseResult = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
    });

    if (parseResult.errors.length > 0) {
      return c.json(
        { error: "CSV parse error", details: parseResult.errors },
        400
      );
    }

    const csvData = parseResult.data as Record<string, string>[];

    // Get existing columns
    const existingColumns = await db
      .select()
      .from(columns)
      .where(eq(columns.tableId, tableId));

    const columnMap = new Map(existingColumns.map((c) => [c.name, c.id]));

    // Get max position
    const [maxRow] = await db
      .select({ maxPos: sql<number>`coalesce(max(position), 0)` })
      .from(rows)
      .where(eq(rows.tableId, tableId));

    let nextPosition = (maxRow?.maxPos || 0) + 1;

    // Create rows
    const rowsToInsert = csvData.map((row) => {
      const data: Record<string, unknown> = {};

      Object.entries(mapping).forEach(([csvColumn, tableColumnName]) => {
        if (tableColumnName && row[csvColumn] !== undefined) {
          const columnId = columnMap.get(tableColumnName);
          if (columnId) {
            data[columnId] = row[csvColumn];
          }
        }
      });

      return {
        tableId,
        data,
        position: nextPosition++,
        enrichmentStatus: {},
      };
    });

    if (rowsToInsert.length > 0) {
      await db.insert(rows).values(rowsToInsert);
    }

    return c.json({
      success: true,
      imported: rowsToInsert.length,
    });
  } catch (err) {
    console.error("Import error:", err);
    return c.json({ error: "Import failed" }, 500);
  }
});

// POST /api/tables/:id/import/preview - Preview CSV without importing
importExportRoutes.post("/:id/import/preview", async (c) => {
  const user = c.get("user");
  const tableId = c.req.param("id");

  const { table, error } = await verifyTableOwnership(tableId, user.id);
  if (!table) {
    return c.json({ error }, 404);
  }

  try {
    const formData = await c.req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return c.json({ error: "No file provided" }, 400);
    }

    const csvText = await file.text();

    // Parse CSV
    const parseResult = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
      preview: 5, // Only parse first 5 rows for preview
    });

    if (parseResult.errors.length > 0) {
      return c.json(
        { error: "CSV parse error", details: parseResult.errors },
        400
      );
    }

    const headers = parseResult.meta.fields || [];
    const preview = parseResult.data as Record<string, string>[];

    // Get existing columns
    const existingColumns = await db
      .select()
      .from(columns)
      .where(eq(columns.tableId, tableId));

    return c.json({
      headers,
      preview,
      existingColumns: existingColumns.map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type,
      })),
      totalRows: csvText.split("\n").length - 1, // Approximate
    });
  } catch (err) {
    console.error("Preview error:", err);
    return c.json({ error: "Preview failed" }, 500);
  }
});

// GET /api/tables/:id/export - Export as CSV
importExportRoutes.get("/:id/export", async (c) => {
  const user = c.get("user");
  const tableId = c.req.param("id");
  const format = c.req.query("format") || "csv";

  const { table, error } = await verifyTableOwnership(tableId, user.id);
  if (!table) {
    return c.json({ error }, 404);
  }

  try {
    // Get columns
    const tableColumns = await db
      .select()
      .from(columns)
      .where(eq(columns.tableId, tableId))
      .orderBy(columns.position);

    // Get all rows
    const tableRows = await db
      .select()
      .from(rows)
      .where(eq(rows.tableId, tableId))
      .orderBy(rows.position);

    if (format === "json") {
      // JSON export
      const data = tableRows.map((row) => {
        const rowData: Record<string, unknown> = {};
        tableColumns.forEach((col) => {
          rowData[col.name] = row.data[col.id];
        });
        return rowData;
      });

      return c.json(data);
    }

    // CSV export
    const headers = tableColumns.map((c) => c.name);
    const csvRows = tableRows.map((row) => {
      return tableColumns.map((col) => {
        const value = row.data[col.id];
        if (value === null || value === undefined) return "";
        return String(value);
      });
    });

    const csv = Papa.unparse({
      fields: headers,
      data: csvRows,
    });

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${table.name}.csv"`,
      },
    });
  } catch (err) {
    console.error("Export error:", err);
    return c.json({ error: "Export failed" }, 500);
  }
});

export { importExportRoutes };
