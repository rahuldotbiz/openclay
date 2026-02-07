import Anthropic from "@anthropic-ai/sdk";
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
  prompt: z.string().min(1),
});

const anthropic = new Anthropic();

async function getColumnsForTable(tableId: string) {
  return db.select().from(columns).where(eq(columns.tableId, tableId));
}

export const claudeResearchProvider: EnrichmentProvider = {
  id: "claude_research",
  name: "AI Research",
  description: "Research anything about a person/company using AI",
  configSchema,

  async execute(input: ProviderInput): Promise<ProviderResult> {
    try {
      const config = configSchema.parse(input.columnConfig);

      // Get column info for variable substitution
      const tableId = (input.rowData as any).__tableId;
      const tableColumns = tableId ? await getColumnsForTable(tableId) : [];

      const prompt = substituteVariables(
        config.prompt,
        input.rowData,
        input.inputMapping,
        tableColumns.map((c) => ({ id: c.id, name: c.name }))
      );

      const response = await anthropic.messages.create({
        model: "claude-sonnet-4-5-20250929",
        max_tokens: 1024,
        system:
          "You are a data research assistant. Answer concisely in 1-3 sentences. Return ONLY the answer, no preamble.",
        messages: [{ role: "user", content: prompt }],
      });

      const textContent = response.content.find((c) => c.type === "text");
      const value = textContent?.text || "";

      return {
        success: true,
        value,
        rawResponse: response,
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

registerProvider(claudeResearchProvider);
