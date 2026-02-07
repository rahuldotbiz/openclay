import { z } from "zod";
import {
  type EnrichmentProvider,
  type ProviderInput,
  type ProviderResult,
  substituteVariables,
  registerProvider,
} from "./base.js";
import { db } from "../lib/db.js";
import { columns } from "@clayflow/db/schema";
import { eq } from "drizzle-orm";

const configSchema = z.object({
  url: z.string().url(),
  method: z.enum(["GET", "POST"]),
  headers: z.record(z.string()).optional(),
  bodyTemplate: z.string().optional(),
  resultPath: z.string(), // dot notation path like "data.results[0].email"
});

async function getColumnsForTable(tableId: string) {
  return db.select().from(columns).where(eq(columns.tableId, tableId));
}

// Get value from object using dot notation path
function getValueByPath(obj: any, path: string): unknown {
  const parts = path.replace(/\[(\d+)\]/g, ".$1").split(".");
  let current = obj;

  for (const part of parts) {
    if (current === null || current === undefined) {
      return undefined;
    }
    current = current[part];
  }

  return current;
}

export const customHttpProvider: EnrichmentProvider = {
  id: "custom_http",
  name: "Custom API",
  description: "Call any external API",
  configSchema,

  async execute(input: ProviderInput): Promise<ProviderResult> {
    try {
      const config = configSchema.parse(input.columnConfig);

      const tableId = (input.rowData as any).__tableId;
      const tableColumns = tableId ? await getColumnsForTable(tableId) : [];
      const colInfo = tableColumns.map((c) => ({ id: c.id, name: c.name }));

      // Substitute variables in URL
      const url = substituteVariables(
        config.url,
        input.rowData,
        input.inputMapping,
        colInfo
      );

      // Substitute variables in headers
      const headers: Record<string, string> = {};
      if (config.headers) {
        Object.entries(config.headers).forEach(([key, value]) => {
          headers[key] = substituteVariables(
            value,
            input.rowData,
            input.inputMapping,
            colInfo
          );
        });
      }

      // Substitute variables in body
      let body: string | undefined;
      if (config.bodyTemplate && config.method === "POST") {
        body = substituteVariables(
          config.bodyTemplate,
          input.rowData,
          input.inputMapping,
          colInfo
        );
      }

      // Make request
      const response = await fetch(url, {
        method: config.method,
        headers: {
          "Content-Type": "application/json",
          ...headers,
        },
        body,
      });

      if (!response.ok) {
        return {
          success: false,
          value: null,
          error: `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      const data = await response.json();
      const value = getValueByPath(data, config.resultPath);

      return {
        success: true,
        value,
        rawResponse: data,
      };
    } catch (error) {
      return {
        success: false,
        value: null,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },
};

registerProvider(customHttpProvider);
