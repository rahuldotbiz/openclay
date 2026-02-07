import { config } from "dotenv";
import { resolve } from "path";

// Load .env from monorepo root
config({ path: resolve(process.cwd(), "../../.env") });

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as crypto from "crypto";
import {
  users,
  workspaces,
  tables,
  columns,
  rows,
} from "./schema.js";

// Simple password hashing (in production, use bcrypt or argon2)
function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is required");
  }

  const client = postgres(connectionString);
  const db = drizzle(client);

  console.log("Seeding database...");

  // Create demo user
  const [user] = await db
    .insert(users)
    .values({
      email: "demo@clayflow.com",
      name: "Demo User",
      passwordHash: hashPassword("password123"),
      plan: "free",
    })
    .returning();

  console.log("Created user:", user.email);

  // Create workspace
  const [workspace] = await db
    .insert(workspaces)
    .values({
      name: "My Workspace",
      ownerId: user.id,
      settings: {},
    })
    .returning();

  console.log("Created workspace:", workspace.name);

  // Create table
  const [table] = await db
    .insert(tables)
    .values({
      workspaceId: workspace.id,
      name: "Prospect List",
      description: "My first prospect list",
      icon: "table",
      columnOrder: [],
    })
    .returning();

  console.log("Created table:", table.name);

  // Create columns
  const columnData = [
    { name: "Full Name", type: "text", position: 0 },
    { name: "Company", type: "text", position: 1 },
    { name: "Job Title", type: "text", position: 2 },
    { name: "Email", type: "email", position: 3 },
    { name: "Website", type: "url", position: 4 },
    {
      name: "Company Size",
      type: "select",
      position: 5,
      config: { options: ["1-10", "11-50", "51-200", "201-1000", "1000+"] },
    },
    { name: "Notes", type: "text", position: 6 },
  ];

  const createdColumns = await db
    .insert(columns)
    .values(
      columnData.map((col) => ({
        tableId: table.id,
        name: col.name,
        type: col.type,
        position: col.position,
        width: 200,
        config: col.config || {},
        isVisible: true,
      }))
    )
    .returning();

  console.log("Created", createdColumns.length, "columns");

  // Update table with column order
  await db
    .update(tables)
    .set({ columnOrder: createdColumns.map((c) => c.id) })
    .where(
      // Using SQL template for the where clause
      (await import("drizzle-orm")).eq(tables.id, table.id)
    );

  // Create a map of column names to IDs
  const columnMap: Record<string, string> = {};
  createdColumns.forEach((col) => {
    columnMap[col.name] = col.id;
  });

  // Create rows with demo data
  const rowData = [
    {
      "Full Name": "Sarah Chen",
      Company: "Acme Corp",
      "Job Title": "VP Marketing",
      Email: "sarah@acme.com",
      Website: "https://acme.com",
      "Company Size": "201-1000",
      Notes: "Met at SaaStr",
    },
    {
      "Full Name": "James Wilson",
      Company: "TechStart Inc",
      "Job Title": "CTO",
      Email: "james@techstart.io",
      Website: "https://techstart.io",
      "Company Size": "11-50",
      Notes: "Series A funded",
    },
    {
      "Full Name": "Priya Patel",
      Company: "DataFlow",
      "Job Title": "Head of Growth",
      Email: "priya@dataflow.com",
      Website: "https://dataflow.com",
      "Company Size": "51-200",
      Notes: "Uses HubSpot",
    },
    {
      "Full Name": "Marcus Johnson",
      Company: "CloudScale",
      "Job Title": "CEO",
      Email: "marcus@cloudscale.ai",
      Website: "https://cloudscale.ai",
      "Company Size": "11-50",
      Notes: "AI infrastructure",
    },
    {
      "Full Name": "Lisa Thompson",
      Company: "BrightEdge",
      "Job Title": "Dir. of Sales",
      Email: "lisa@brightedge.co",
      Website: "https://brightedge.co",
      "Company Size": "201-1000",
      Notes: "Enterprise focus",
    },
    {
      "Full Name": "Alex Rivera",
      Company: "Nimbus Labs",
      "Job Title": "Product Lead",
      Email: "alex@nimbuslabs.dev",
      Website: "https://nimbuslabs.dev",
      "Company Size": "1-10",
      Notes: "Pre-seed",
    },
    {
      "Full Name": "Emma Davis",
      Company: "GrowthOS",
      "Job Title": "CMO",
      Email: "emma@growthos.com",
      Website: "https://growthos.com",
      "Company Size": "51-200",
      Notes: "PLG motion",
    },
    {
      "Full Name": "Ryan Kim",
      Company: "Vertex AI",
      "Job Title": "Eng Manager",
      Email: "ryan@vertex-ai.com",
      Website: "https://vertex-ai.com",
      "Company Size": "201-1000",
      Notes: "ML/AI focus",
    },
    {
      "Full Name": "Nina Sharma",
      Company: "SalesForge",
      "Job Title": "VP Revenue",
      Email: "nina@salesforge.io",
      Website: "https://salesforge.io",
      "Company Size": "51-200",
      Notes: "Outbound heavy",
    },
    {
      "Full Name": "Tom Anderson",
      Company: "LaunchPad",
      "Job Title": "Founder",
      Email: "tom@launchpad.vc",
      Website: "https://launchpad.vc",
      "Company Size": "1-10",
      Notes: "Investor",
    },
  ];

  // Convert row data to use column IDs
  const rowsToInsert = rowData.map((row, index) => {
    const data: Record<string, unknown> = {};
    Object.entries(row).forEach(([colName, value]) => {
      const colId = columnMap[colName];
      if (colId) {
        data[colId] = value;
      }
    });
    return {
      tableId: table.id,
      data,
      position: index + 1,
      enrichmentStatus: {},
    };
  });

  await db.insert(rows).values(rowsToInsert);

  console.log("Created", rowData.length, "rows");
  console.log("Seed completed!");

  await client.end();
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
