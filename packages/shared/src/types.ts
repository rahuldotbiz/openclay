import type { ColumnType, EnrichmentStatus } from "./constants.js";

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  plan: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Workspace {
  id: string;
  name: string;
  ownerId: string;
  settings: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface Table {
  id: string;
  workspaceId: string;
  name: string;
  icon: string;
  description: string | null;
  columnOrder: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Column {
  id: string;
  tableId: string;
  name: string;
  type: ColumnType;
  width: number;
  config: Record<string, unknown>;
  position: number;
  isVisible: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Row {
  id: string;
  tableId: string;
  data: Record<string, unknown>;
  position: number;
  enrichmentStatus: Record<string, EnrichmentStatus>;
  createdAt: Date;
  updatedAt: Date;
}

export interface EnrichmentConfig {
  id: string;
  tableId: string;
  columnId: string;
  provider: string;
  providerConfig: Record<string, unknown>;
  waterfallOrder: number;
  runCondition: Record<string, unknown> | null;
  inputMapping: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

export interface EnrichmentJob {
  id: string;
  tableId: string;
  rowId: string;
  columnId: string;
  status: "queued" | "running" | "done" | "failed";
  providerUsed: string;
  result: Record<string, unknown> | null;
  error: string | null;
  creditsConsumed: number;
  durationMs: number | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiKey {
  id: string;
  userId: string;
  provider: string;
  encryptedKey: string;
  label: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// API Response types
export interface TableWithColumns extends Table {
  columns: Column[];
}

export interface PaginatedRows {
  rows: Row[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}
