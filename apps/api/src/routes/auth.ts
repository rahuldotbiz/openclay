import { Hono } from "hono";
import { auth } from "../lib/auth.js";

const authRoutes = new Hono();

// Handle all better-auth routes
authRoutes.all("/*", async (c) => {
  try {
    return await auth.handler(c.req.raw);
  } catch (error) {
    console.error("Auth error:", error);
    throw error;
  }
});

export { authRoutes };
