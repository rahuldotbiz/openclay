import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import {
  type EnrichmentProvider,
  type ProviderInput,
  type ProviderResult,
  registerProvider,
} from "./base.js";

const configSchema = z.object({
  prompt: z.string().min(1),
  sourceColumnId: z.string().min(1),
});

const anthropic = new Anthropic();

// Simple HTML to text converter
function htmlToText(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const webScraperProvider: EnrichmentProvider = {
  id: "web_scraper",
  name: "Web Scraper",
  description: "Fetch a URL and extract info using AI",
  configSchema,

  async execute(input: ProviderInput): Promise<ProviderResult> {
    try {
      const config = configSchema.parse(input.columnConfig);

      // Get URL from source column
      const url = input.rowData[config.sourceColumnId] as string;

      if (!url) {
        return {
          success: false,
          value: null,
          error: "No URL found in source column",
        };
      }

      // Validate URL
      let validUrl: URL;
      try {
        validUrl = new URL(url);
      } catch {
        return {
          success: false,
          value: null,
          error: "Invalid URL",
        };
      }

      // Fetch the page
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      try {
        const response = await fetch(validUrl.toString(), {
          signal: controller.signal,
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; ClayFlow/1.0)",
          },
        });

        clearTimeout(timeout);

        if (!response.ok) {
          return {
            success: false,
            value: null,
            error: `Failed to fetch URL: ${response.status}`,
          };
        }

        const html = await response.text();
        const text = htmlToText(html);

        // Truncate to 4000 chars
        const truncatedText = text.slice(0, 4000);

        // Use Claude to extract info
        const aiResponse = await anthropic.messages.create({
          model: "claude-sonnet-4-5-20250929",
          max_tokens: 1024,
          system:
            "You are a data extraction assistant. Extract the requested information from the webpage content. Be concise. Return ONLY the extracted information, no preamble.",
          messages: [
            {
              role: "user",
              content: `Extract from this webpage: ${config.prompt}\n\nWebpage content:\n${truncatedText}`,
            },
          ],
        });

        const textContent = aiResponse.content.find((c) => c.type === "text");
        const value = textContent?.text || "";

        return {
          success: true,
          value,
          rawResponse: aiResponse,
        };
      } catch (fetchError) {
        clearTimeout(timeout);
        if ((fetchError as Error).name === "AbortError") {
          return {
            success: false,
            value: null,
            error: "Request timed out",
          };
        }
        throw fetchError;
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

registerProvider(webScraperProvider);
