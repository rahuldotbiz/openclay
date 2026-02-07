import { z } from "zod";

export interface ProviderInput {
  rowData: Record<string, unknown>;
  columnConfig: Record<string, unknown>;
  inputMapping: Record<string, string>;
}

export interface ProviderResult {
  success: boolean;
  value: unknown;
  rawResponse?: unknown;
  error?: string;
}

export interface EnrichmentProvider {
  id: string;
  name: string;
  description: string;
  configSchema: z.ZodSchema;
  execute(input: ProviderInput): Promise<ProviderResult>;
}

// Provider registry
const providers = new Map<string, EnrichmentProvider>();

export function registerProvider(provider: EnrichmentProvider) {
  providers.set(provider.id, provider);
}

export function getProvider(id: string): EnrichmentProvider | undefined {
  return providers.get(id);
}

export function getAllProviders(): EnrichmentProvider[] {
  return Array.from(providers.values());
}

// Helper to substitute {{variables}} in a template
export function substituteVariables(
  template: string,
  rowData: Record<string, unknown>,
  inputMapping: Record<string, string>,
  columns: { id: string; name: string }[]
): string {
  let result = template;

  // Build a map from column name to value
  const valueByName: Record<string, unknown> = {};
  columns.forEach((col) => {
    valueByName[col.name] = rowData[col.id];
  });

  // Also allow direct column ID access
  const valueById: Record<string, unknown> = { ...rowData };

  // Replace {{columnName}} patterns
  result = result.replace(/\{\{([^}]+)\}\}/g, (match, varName) => {
    const trimmedName = varName.trim();

    // Check by name first
    if (valueByName[trimmedName] !== undefined) {
      return String(valueByName[trimmedName] ?? "");
    }

    // Check by ID
    if (valueById[trimmedName] !== undefined) {
      return String(valueById[trimmedName] ?? "");
    }

    // Check input mapping
    if (inputMapping[trimmedName]) {
      const mappedId = inputMapping[trimmedName];
      if (rowData[mappedId] !== undefined) {
        return String(rowData[mappedId] ?? "");
      }
    }

    return "";
  });

  return result;
}
