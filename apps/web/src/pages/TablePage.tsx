import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Table2, Upload, Download, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/table/DataTable";
import { FileImport } from "@/components/import/FileImport";
import { EnrichmentSidebar } from "@/components/enrichment/EnrichmentSidebar";
import { useTableStore } from "@/stores/tableStore";
import { useEnrichmentStore } from "@/stores/enrichmentStore";
import { useSelectionStore } from "@/stores/selectionStore";
import { isEnrichmentColumn } from "@clayflow/shared";
import type { Column } from "@clayflow/shared";

export function TablePage() {
  const { tableId } = useParams<{ tableId: string }>();
  const { activeTable, columns, loading, setActiveTable, fetchRows } = useTableStore();
  const { connectSSE, disconnectSSE, runEnrichment } = useEnrichmentStore();
  const { selectedRowIds } = useSelectionStore();
  const [showImport, setShowImport] = useState(false);
  const [enrichmentColumn, setEnrichmentColumn] = useState<Column | null>(null);

  useEffect(() => {
    if (tableId) {
      setActiveTable(tableId);
      // Connect to SSE for real-time enrichment updates
      connectSSE(tableId);
    }

    return () => {
      disconnectSSE();
    };
  }, [tableId, setActiveTable, connectSSE, disconnectSSE]);

  const handleExport = async () => {
    if (!tableId) return;

    try {
      const response = await fetch(`/api/tables/${tableId}/export?format=csv`, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Export failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${activeTable?.name || "export"}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Export failed:", error);
    }
  };

  const handleEnrichAll = async () => {
    if (!tableId) return;

    // Find first enrichment column
    const enrichCol = columns.find((c) => isEnrichmentColumn(c.type));
    if (enrichCol) {
      setEnrichmentColumn(enrichCol);
    }
  };

  const handleEnrichSelected = async () => {
    if (!tableId || selectedRowIds.size === 0) return;

    // Find first enrichment column
    const enrichCol = columns.find((c) => isEnrichmentColumn(c.type));
    if (enrichCol) {
      await runEnrichment(tableId, enrichCol.id, Array.from(selectedRowIds));
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!activeTable) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center text-gray-500">
          <Table2 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>Table not found</p>
        </div>
      </div>
    );
  }

  const hasEnrichmentColumns = columns.some((c) => isEnrichmentColumn(c.type));

  return (
    <div className="h-full flex flex-col">
      {/* Table header */}
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{activeTable.name}</h2>
          {activeTable.description && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{activeTable.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasEnrichmentColumns && (
            <Button
              variant="default"
              size="sm"
              onClick={handleEnrichAll}
            >
              <Sparkles className="h-4 w-4 mr-1.5" />
              Enrich
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowImport(true)}
          >
            <Upload className="h-4 w-4 mr-1.5" />
            Import
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-1.5" />
            Export
          </Button>
        </div>
      </div>

      {/* Data table */}
      <div className="flex-1 overflow-hidden">
        <DataTable onOpenEnrichment={setEnrichmentColumn} />
      </div>

      {/* Import modal */}
      {showImport && tableId && (
        <FileImport
          tableId={tableId}
          onClose={() => setShowImport(false)}
          onSuccess={() => {
            if (tableId) {
              fetchRows(tableId);
            }
          }}
        />
      )}

      {/* Enrichment sidebar */}
      {enrichmentColumn && (
        <EnrichmentSidebar
          column={enrichmentColumn}
          onClose={() => setEnrichmentColumn(null)}
        />
      )}
    </div>
  );
}
