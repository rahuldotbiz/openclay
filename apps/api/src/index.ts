import "dotenv/config";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { authRoutes } from "./routes/auth.js";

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

// Root route
app.get("/", (c) => {
  return c.json({ message: "ClayFlow API" });
});

const port = parseInt(process.env.API_PORT || "3001", 10);

console.log(`Starting ClayFlow API on port ${port}...`);

serve({
  fetch: app.fetch,
  port,
});

export default app;
