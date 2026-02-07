import { create } from "zustand";
import { api } from "@/lib/api";
import { useTableStore } from "./tableStore";

interface EnrichmentUpdate {
  tableId: string;
  rowId: string;
  columnId: string;
  status: "running" | "done" | "error";
  value?: unknown;
  error?: string;
}

interface EnrichmentStore {
  statuses: Record<string, string>;
  eventSource: EventSource | null;

  connectSSE: (tableId: string) => void;
  disconnectSSE: () => void;
  updateStatus: (
    rowId: string,
    columnId: string,
    status: string,
    value?: unknown
  ) => void;

  runEnrichment: (
    tableId: string,
    columnId: string,
    rowIds?: string[]
  ) => Promise<void>;

  configureEnrichment: (
    tableId: string,
    columnId: string,
    provider: string,
    providerConfig: Record<string, unknown>,
    inputMapping: Record<string, string>
  ) => Promise<void>;
}

export const useEnrichmentStore = create<EnrichmentStore>((set, get) => ({
  statuses: {},
  eventSource: null,

  connectSSE: (tableId: string) => {
    // Disconnect existing connection
    get().disconnectSSE();

    const eventSource = new EventSource(`/api/enrichment/status/${tableId}`, {
      withCredentials: true,
    });

    eventSource.addEventListener("update", (event) => {
      try {
        const update: EnrichmentUpdate = JSON.parse(event.data);
        const key = `${update.rowId}-${update.columnId}`;
        set((state) => ({
          statuses: { ...state.statuses, [key]: update.status },
        }));

        // Update the row in tableStore if value changed
        if (update.status === "done" && update.value !== undefined) {
          const tableStore = useTableStore.getState();
          const row = tableStore.rows.find((r) => r.id === update.rowId);
          if (row) {
            // Update optimistically - the row data
            useTableStore.setState((state) => ({
              rows: state.rows.map((r) =>
                r.id === update.rowId
                  ? {
                      ...r,
                      data: { ...r.data, [update.columnId]: update.value },
                      enrichmentStatus: {
                        ...r.enrichmentStatus,
                        [update.columnId]: "done",
                      },
                    }
                  : r
              ),
            }));
          }
        } else if (update.status === "running" || update.status === "error") {
          useTableStore.setState((state) => ({
            rows: state.rows.map((r) =>
              r.id === update.rowId
                ? {
                    ...r,
                    enrichmentStatus: {
                      ...r.enrichmentStatus,
                      [update.columnId]: update.status,
                    },
                  }
                : r
            ),
          }));
        }
      } catch (err) {
        console.error("Failed to parse SSE update:", err);
      }
    });

    eventSource.addEventListener("heartbeat", () => {
      // Keep-alive, no action needed
    });

    eventSource.onerror = () => {
      console.error("SSE connection error");
      // Reconnect after delay
      setTimeout(() => {
        if (get().eventSource === eventSource) {
          get().connectSSE(tableId);
        }
      }, 5000);
    };

    set({ eventSource });
  },

  disconnectSSE: () => {
    const { eventSource } = get();
    if (eventSource) {
      eventSource.close();
      set({ eventSource: null });
    }
  },

  updateStatus: (
    rowId: string,
    columnId: string,
    status: string,
    value?: unknown
  ) => {
    const key = `${rowId}-${columnId}`;
    set((state) => ({
      statuses: { ...state.statuses, [key]: status },
    }));
  },

  runEnrichment: async (
    tableId: string,
    columnId: string,
    rowIds?: string[]
  ) => {
    await api.post("enrichment/run", {
      json: { tableId, columnId, rowIds },
    });
  },

  configureEnrichment: async (
    tableId: string,
    columnId: string,
    provider: string,
    providerConfig: Record<string, unknown>,
    inputMapping: Record<string, string>
  ) => {
    await api.post("enrichment/configure", {
      json: { tableId, columnId, provider, providerConfig, inputMapping },
    });
  },
}));
