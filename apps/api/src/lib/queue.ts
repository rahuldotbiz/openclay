import { Queue, Job } from "bullmq";
import { bullmqRedis } from "./redis.js";

// Queue for enrichment jobs
export const enrichmentQueue = new Queue("enrichment", {
  connection: bullmqRedis,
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
