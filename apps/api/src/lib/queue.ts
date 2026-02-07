import { Queue, Worker, Job } from "bullmq";
import { redis } from "./redis.js";

// Queue for enrichment jobs
export const enrichmentQueue = new Queue("enrichment", {
  connection: redis,
  defaultJobOptions: {
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 5000 },
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
  },
});

export interface EnrichmentJobData {
  tableId: string;
  rowId: string;
  columnId: string;
  provider: string;
  providerConfig: Record<string, unknown>;
  inputMapping: Record<string, string>;
  rowData: Record<string, unknown>;
}

export type EnrichmentJob = Job<EnrichmentJobData>;
