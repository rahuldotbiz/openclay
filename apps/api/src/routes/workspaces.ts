import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { db } from "../lib/db.js";
import { workspaces } from "@clayflow/db/schema";
import { authMiddleware, type AuthUser } from "../middleware/auth.js";
import { createWorkspaceSchema } from "@clayflow/shared";

const workspacesRoutes = new Hono<{ Variables: { user: AuthUser } }>();

workspacesRoutes.use("*", authMiddleware);

// GET /api/workspaces - List user's workspaces
workspacesRoutes.get("/", async (c) => {
  const user = c.get("user");

  const userWorkspaces = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.ownerId, user.id));

  return c.json(userWorkspaces);
});

// POST /api/workspaces - Create workspace
workspacesRoutes.post("/", async (c) => {
  const user = c.get("user");
  const body = await c.req.json();

  const parsed = createWorkspaceSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", details: parsed.error.issues }, 400);
  }

  const [workspace] = await db
    .insert(workspaces)
    .values({
      name: parsed.data.name,
      ownerId: user.id,
      settings: {},
    })
    .returning();

  return c.json(workspace, 201);
});

export { workspacesRoutes };
