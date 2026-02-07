import { eq } from "drizzle-orm";
import { db } from "../lib/db.js";
import { rows, enrichmentJobs, enrichmentConfigs } from "@clayflow/db/schema";
import { enrichmentQueue, type EnrichmentJobData } from "../lib/queue.js";
import { getProvider, type ProviderResult } from "../providers/index.js";
import { pubsub } from "../lib/redis.js";

export interface EnrichmentUpdate {
  tableId: string;
  rowId: string;
  columnId: string;
  status: "running" | "done" | "error";
  value?: unknown;
  error?: string;
}

// Publish enrichment update to Redis for SSE
export async function publishEnrichmentUpdate(update: EnrichmentUpdate) {
  await pubsub.publisher.publish(
    `enrichment:${update.tableId}`,
    JSON.stringify(update)
  );
}

// Queue enrichment jobs for a column
export async function queueEnrichmentJobs(
  tableId: string,
  columnId: string,
  rowIds?: string[]
) {
  // Get enrichment config for this column
  const [config] = await db
    .select()
    .from(enrichmentConfigs)
    .where(eq(enrichmentConfigs.columnId, columnId));

  if (!config) {
    throw new Error("No enrichment config found for this column");
  }

  // Get rows to process
  let rowsToProcess;
  if (rowIds && rowIds.length > 0) {
    rowsToProcess = await db
      .select()
      .from(rows)
      .where(eq(rows.tableId, tableId));
    rowsToProcess = rowsToProcess.filter((r) => rowIds.includes(r.id));
  } else {
    rowsToProcess = await db
      .select()
      .from(rows)
      .where(eq(rows.tableId, tableId));
  }

  // Create jobs
  const jobs: EnrichmentJobData[] = rowsToProcess.map((row) => ({
    tableId,
    rowId: row.id,
    columnId,
    provider: config.provider,
    providerConfig: config.providerConfig as Record<string, unknown>,
    inputMapping: config.inputMapping,
    rowData: { ...row.data, __tableId: tableId },
  }));

  // Add jobs to queue
  for (const jobData of jobs) {
    // Create job record
    await db.insert(enrichmentJobs).values({
      tableId: jobData.tableId,
      rowId: jobData.rowId,
      columnId: jobData.columnId,
      status: "queued",
      providerUsed: jobData.provider,
    });

    // Update row enrichment status
    const [row] = await db
      .select()
      .from(rows)
      .where(eq(rows.id, jobData.rowId));

    if (row) {
      await db
        .update(rows)
        .set({
          enrichmentStatus: {
            ...row.enrichmentStatus,
            [columnId]: "queued",
          },
          updatedAt: new Date(),
        })
        .where(eq(rows.id, jobData.rowId));
    }

    // Add to queue
    await enrichmentQueue.add("enrich", jobData, {
      jobId: `${jobData.rowId}-${jobData.columnId}`,
    });
  }

  return { queued: jobs.length };
}

// Process a single enrichment job
export async function processEnrichmentJob(
  jobData: EnrichmentJobData
): Promise<ProviderResult> {
  const { tableId, rowId, columnId, provider, providerConfig, inputMapping, rowData } =
    jobData;

  // Update status to running
  await db
    .update(enrichmentJobs)
    .set({ status: "running", updatedAt: new Date() })
    .where(eq(enrichmentJobs.rowId, rowId));

  const [row] = await db.select().from(rows).where(eq(rows.id, rowId));
  if (row) {
    await db
      .update(rows)
      .set({
        enrichmentStatus: { ...row.enrichmentStatus, [columnId]: "running" },
        updatedAt: new Date(),
      })
      .where(eq(rows.id, rowId));
  }

  // Publish running status
  await publishEnrichmentUpdate({
    tableId,
    rowId,
    columnId,
    status: "running",
  });

  // Get and execute provider
  const providerInstance = getProvider(provider);
  if (!providerInstance) {
    const result: ProviderResult = {
      success: false,
      value: null,
      error: `Provider not found: ${provider}`,
    };
    await handleEnrichmentResult(jobData, result);
    return result;
  }

  const startTime = Date.now();
  const result = await providerInstance.execute({
    rowData,
    columnConfig: providerConfig,
    inputMapping,
  });
  const durationMs = Date.now() - startTime;

  // Handle result
  await handleEnrichmentResult(jobData, result, durationMs);
  return result;
}

async function handleEnrichmentResult(
  jobData: EnrichmentJobData,
  result: ProviderResult,
  durationMs?: number
) {
  const { tableId, rowId, columnId } = jobData;

  if (result.success) {
    // Update row data with result
    const [row] = await db.select().from(rows).where(eq(rows.id, rowId));
    if (row) {
      await db
        .update(rows)
        .set({
          data: { ...row.data, [columnId]: result.value },
          enrichmentStatus: { ...row.enrichmentStatus, [columnId]: "done" },
          updatedAt: new Date(),
        })
        .where(eq(rows.id, rowId));
    }

    // Update job record
    await db
      .update(enrichmentJobs)
      .set({
        status: "done",
        result: result.rawResponse as Record<string, unknown>,
        durationMs,
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(enrichmentJobs.rowId, rowId));

    // Publish success
    await publishEnrichmentUpdate({
      tableId,
      rowId,
      columnId,
      status: "done",
      value: result.value,
    });
  } else {
    // Update row status to error
    const [row] = await db.select().from(rows).where(eq(rows.id, rowId));
    if (row) {
      await db
        .update(rows)
        .set({
          enrichmentStatus: { ...row.enrichmentStatus, [columnId]: "error" },
          updatedAt: new Date(),
        })
        .where(eq(rows.id, rowId));
    }

    // Update job record
    await db
      .update(enrichmentJobs)
      .set({
        status: "failed",
        error: result.error,
        durationMs,
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(enrichmentJobs.rowId, rowId));

    // Publish error
    await publishEnrichmentUpdate({
      tableId,
      rowId,
      columnId,
      status: "error",
      error: result.error,
    });
  }
}
