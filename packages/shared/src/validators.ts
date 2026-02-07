import { z } from "zod";
import { COLUMN_TYPES } from "./constants.js";

const columnTypeValues = Object.values(COLUMN_TYPES) as [string, ...string[]];

export const createTableSchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
});

export const updateTableSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).nullable().optional(),
  icon: z.string().max(50).optional(),
});

export const createColumnSchema = z.object({
  name: z.string().min(1).max(255),
  type: z.enum(columnTypeValues),
  config: z.record(z.unknown()).optional(),
  position: z.number().int().optional(),
});

export const updateColumnSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  type: z.enum(columnTypeValues).optional(),
  width: z.number().int().min(50).max(1000).optional(),
  config: z.record(z.unknown()).optional(),
  isVisible: z.boolean().optional(),
});

export const reorderColumnsSchema = z.object({
  columnIds: z.array(z.string().uuid()),
});

export const createRowSchema = z.union([
  z.object({
    data: z.record(z.unknown()),
  }),
  z.array(
    z.object({
      data: z.record(z.unknown()),
    })
  ),
]);

export const updateRowSchema = z.object({
  data: z.record(z.unknown()),
});

export const bulkDeleteRowsSchema = z.object({
  rowIds: z.array(z.string().uuid()),
});

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).max(255),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(255),
});

export const configureEnrichmentSchema = z.object({
  tableId: z.string().uuid(),
  columnId: z.string().uuid(),
  provider: z.string().min(1),
  providerConfig: z.record(z.unknown()),
  inputMapping: z.record(z.string()),
});

export const runEnrichmentSchema = z.object({
  tableId: z.string().uuid(),
  columnId: z.string().uuid(),
  rowIds: z.array(z.string().uuid()).optional(),
});

export const createApiKeySchema = z.object({
  provider: z.string().min(1),
  key: z.string().min(1),
  label: z.string().max(255).optional(),
});

export type CreateTableInput = z.infer<typeof createTableSchema>;
export type UpdateTableInput = z.infer<typeof updateTableSchema>;
export type CreateColumnInput = z.infer<typeof createColumnSchema>;
export type UpdateColumnInput = z.infer<typeof updateColumnSchema>;
export type ReorderColumnsInput = z.infer<typeof reorderColumnsSchema>;
export type CreateRowInput = z.infer<typeof createRowSchema>;
export type UpdateRowInput = z.infer<typeof updateRowSchema>;
export type BulkDeleteRowsInput = z.infer<typeof bulkDeleteRowsSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type ConfigureEnrichmentInput = z.infer<typeof configureEnrichmentSchema>;
export type RunEnrichmentInput = z.infer<typeof runEnrichmentSchema>;
export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
