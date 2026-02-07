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
  categories: z.array(z.string()).min(1),
});

const anthropic = new Anthropic();

async function getColumnsForTable(tableId: string) {
  return db.select().from(columns).where(eq(columns.tableId, tableId));
}

export const claudeCategorizerProvider: EnrichmentProvider = {
  id: "claude_categorizer",
  name: "AI Categorize",
  description: "Classify/score rows into categories",
  configSchema,

  async execute(input: ProviderInput): Promise<ProviderResult> {
    try {
      const config = configSchema.parse(input.columnConfig);

      const tableId = (input.rowData as any).__tableId;
      const tableColumns = tableId ? await getColumnsForTable(tableId) : [];

      const prompt = substituteVariables(
        config.prompt,
        input.rowData,
        input.inputMapping,
        tableColumns.map((c) => ({ id: c.id, name: c.name }))
      );

      const categoriesList = config.categories.join(", ");

      const response = await anthropic.messages.create({
        model: "claude-sonnet-4-5-20250929",
        max_tokens: 1024,
        system: `You are a classification assistant. You must classify the given data into one of these categories: ${categoriesList}.

Respond with ONLY a JSON object in this exact format:
{"category": "chosen category", "confidence": 0.9, "reason": "brief explanation"}

The category MUST be one of the provided options exactly as written.`,
        messages: [{ role: "user", content: prompt }],
      });

      const textContent = response.content.find((c) => c.type === "text");
      const responseText = textContent?.text || "";

      try {
        const parsed = JSON.parse(responseText);
        return {
          success: true,
          value: parsed.category,
          rawResponse: parsed,
        };
      } catch {
        // If JSON parsing fails, try to extract the category
        const matchedCategory = config.categories.find((cat) =>
          responseText.toLowerCase().includes(cat.toLowerCase())
        );
        return {
          success: true,
          value: matchedCategory || config.categories[0],
          rawResponse: { raw: responseText },
        };
      }
    } catch (error) {
      return {
        success: false,
        value: null,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },
};

registerProvider(claudeCategorizerProvider);
