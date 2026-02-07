import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Table2, Upload, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/table/DataTable";
import { CSVImport } from "@/components/import/CSVImport";
import { useTableStore } from "@/stores/tableStore";

export function TablePage() {
  const { tableId } = useParams<{ tableId: string }>();
  const { activeTable, loading, setActiveTable, fetchRows } = useTableStore();
  const [showImport, setShowImport] = useState(false);

  useEffect(() => {
    if (tableId) {
      setActiveTable(tableId);
    }
  }, [tableId, setActiveTable]);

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

  return (
    <div className="h-full flex flex-col">
      {/* Table header */}
      <div className="px-4 py-3 border-b border-gray-200 bg-white flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{activeTable.name}</h2>
          {activeTable.description && (
            <p className="text-sm text-gray-500 mt-0.5">{activeTable.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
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
        <DataTable />
      </div>

      {/* Import modal */}
      {showImport && tableId && (
        <CSVImport
          tableId={tableId}
          onClose={() => setShowImport(false)}
          onSuccess={() => {
            if (tableId) {
              fetchRows(tableId);
            }
          }}
        />
      )}
    </div>
  );
}
