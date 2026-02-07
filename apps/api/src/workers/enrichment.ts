import { Worker } from "bullmq";
import { bullmqRedis } from "../lib/redis.js";
import { type EnrichmentJobData } from "../lib/queue.js";
import { processEnrichmentJob } from "../engine/enrichment.js";

// Import providers to register them
import "../providers/index.js";

export function startEnrichmentWorker() {
  const worker = new Worker<EnrichmentJobData>(
    "enrichment",
    async (job) => {
      console.log(`Processing enrichment job: ${job.id}`);
      const result = await processEnrichmentJob(job.data);
      if (!result.success) {
        throw new Error(result.error || "Enrichment failed");
      }
      return result;
    },
    {
      connection: bullmqRedis,
      concurrency: 5,
      limiter: {
        max: 10,
        duration: 1000,
      },
    }
  );

  worker.on("completed", (job) => {
    console.log(`Job ${job.id} completed`);
  });

  worker.on("failed", (job, err) => {
    console.error(`Job ${job?.id} failed:`, err.message);
  });

  console.log("Enrichment worker started");
  return worker;
}
