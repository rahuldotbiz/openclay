export const COLUMN_TYPES = {
  // Data columns (user-inputted)
  TEXT: "text",
  NUMBER: "number",
  URL: "url",
  EMAIL: "email",
  PHONE: "phone",
  SELECT: "select",
  MULTI_SELECT: "multi_select",
  DATE: "date",
  BOOLEAN: "boolean",

  // Enrichment columns (auto-filled)
  AI_RESEARCH: "ai_research",
  AI_WRITE: "ai_write",
  AI_CATEGORIZE: "ai_categorize",
  WEB_SCRAPE: "web_scrape",
  API_ENRICHMENT: "api_enrichment",
} as const;

export type ColumnType = (typeof COLUMN_TYPES)[keyof typeof COLUMN_TYPES];

export const isEnrichmentColumn = (type: ColumnType): boolean => {
  return [
    "ai_research",
    "ai_write",
    "ai_categorize",
    "web_scrape",
    "api_enrichment",
  ].includes(type);
};

export const DATA_COLUMN_TYPES = [
  COLUMN_TYPES.TEXT,
  COLUMN_TYPES.NUMBER,
  COLUMN_TYPES.URL,
  COLUMN_TYPES.EMAIL,
  COLUMN_TYPES.PHONE,
  COLUMN_TYPES.SELECT,
  COLUMN_TYPES.MULTI_SELECT,
  COLUMN_TYPES.DATE,
  COLUMN_TYPES.BOOLEAN,
] as const;

export const ENRICHMENT_COLUMN_TYPES = [
  COLUMN_TYPES.AI_RESEARCH,
  COLUMN_TYPES.AI_WRITE,
  COLUMN_TYPES.AI_CATEGORIZE,
  COLUMN_TYPES.WEB_SCRAPE,
  COLUMN_TYPES.API_ENRICHMENT,
] as const;

export const ENRICHMENT_STATUS = {
  PENDING: "pending",
  QUEUED: "queued",
  RUNNING: "running",
  DONE: "done",
  ERROR: "error",
} as const;

export type EnrichmentStatus =
  (typeof ENRICHMENT_STATUS)[keyof typeof ENRICHMENT_STATUS];
