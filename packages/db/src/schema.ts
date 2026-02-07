import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  integer,
  real,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// Common columns helper
const timestamps = {
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
};

// Users table (better-auth expects text id)
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  plan: text("plan").default("free").notNull(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  ...timestamps,
});

// Workspaces table
export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  settings: jsonb("settings").default({}).notNull(),
  ...timestamps,
});

// Tables (the Clay "tables" - each is a spreadsheet)
export const tables = pgTable("tables", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  icon: text("icon").default("table").notNull(),
  description: text("description"),
  columnOrder: jsonb("column_order").$type<string[]>().default([]).notNull(),
  ...timestamps,
});

// Columns (column definitions)
export const columns = pgTable(
  "columns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tableId: uuid("table_id")
      .notNull()
      .references(() => tables.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: text("type").notNull(),
    width: integer("width").default(200).notNull(),
    config: jsonb("config").default({}).notNull(),
    position: integer("position").notNull(),
    isVisible: boolean("is_visible").default(true).notNull(),
    ...timestamps,
  },
  (table) => [index("columns_table_position_idx").on(table.tableId, table.position)]
);

// Rows
export const rows = pgTable(
  "rows",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tableId: uuid("table_id")
      .notNull()
      .references(() => tables.id, { onDelete: "cascade" }),
    data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
    position: real("position").notNull(),
    enrichmentStatus: jsonb("enrichment_status")
      .$type<Record<string, string>>()
      .default({})
      .notNull(),
    ...timestamps,
  },
  (table) => [index("rows_table_position_idx").on(table.tableId, table.position)]
);

// Enrichment configs
export const enrichmentConfigs = pgTable("enrichment_configs", {
  id: uuid("id").primaryKey().defaultRandom(),
  tableId: uuid("table_id")
    .notNull()
    .references(() => tables.id, { onDelete: "cascade" }),
  columnId: uuid("column_id")
    .notNull()
    .references(() => columns.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  providerConfig: jsonb("provider_config").default({}).notNull(),
  waterfallOrder: integer("waterfall_order").default(0).notNull(),
  runCondition: jsonb("run_condition"),
  inputMapping: jsonb("input_mapping")
    .$type<Record<string, string>>()
    .default({})
    .notNull(),
  ...timestamps,
});

// Enrichment jobs
export const enrichmentJobs = pgTable(
  "enrichment_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tableId: uuid("table_id")
      .notNull()
      .references(() => tables.id, { onDelete: "cascade" }),
    rowId: uuid("row_id")
      .notNull()
      .references(() => rows.id, { onDelete: "cascade" }),
    columnId: uuid("column_id")
      .notNull()
      .references(() => columns.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("queued"),
    providerUsed: text("provider_used").notNull(),
    result: jsonb("result"),
    error: text("error"),
    creditsConsumed: integer("credits_consumed").default(0).notNull(),
    durationMs: integer("duration_ms"),
    completedAt: timestamp("completed_at"),
    ...timestamps,
  },
  (table) => [
    index("enrichment_jobs_table_status_idx").on(table.tableId, table.status),
    index("enrichment_jobs_row_column_idx").on(table.rowId, table.columnId),
  ]
);

// API Keys
export const apiKeys = pgTable(
  "api_keys",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    encryptedKey: text("encrypted_key").notNull(),
    label: text("label"),
    ...timestamps,
  },
  (table) => [index("api_keys_user_provider_idx").on(table.userId, table.provider)]
);

// Better-auth session table
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  ...timestamps,
});

// Better-auth accounts table (for OAuth, not used in this MVP but required by better-auth)
export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("accounts_provider_account_idx").on(
      table.providerId,
      table.accountId
    ),
  ]
);

// Better-auth verification tokens
export const verifications = pgTable("verifications", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  ...timestamps,
});

// Type exports
export type UserInsert = typeof users.$inferInsert;
export type UserSelect = typeof users.$inferSelect;
export type WorkspaceInsert = typeof workspaces.$inferInsert;
export type WorkspaceSelect = typeof workspaces.$inferSelect;
export type TableInsert = typeof tables.$inferInsert;
export type TableSelect = typeof tables.$inferSelect;
export type ColumnInsert = typeof columns.$inferInsert;
export type ColumnSelect = typeof columns.$inferSelect;
export type RowInsert = typeof rows.$inferInsert;
export type RowSelect = typeof rows.$inferSelect;
export type EnrichmentConfigInsert = typeof enrichmentConfigs.$inferInsert;
export type EnrichmentConfigSelect = typeof enrichmentConfigs.$inferSelect;
export type EnrichmentJobInsert = typeof enrichmentJobs.$inferInsert;
export type EnrichmentJobSelect = typeof enrichmentJobs.$inferSelect;
export type ApiKeyInsert = typeof apiKeys.$inferInsert;
export type ApiKeySelect = typeof apiKeys.$inferSelect;
