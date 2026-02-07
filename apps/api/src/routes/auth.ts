import { Hono } from "hono";
import { auth } from "../lib/auth.js";

const authRoutes = new Hono();

// Handle all better-auth routes
authRoutes.all("/*", async (c) => {
  return auth.handler(c.req.raw);
});

export { authRoutes };
