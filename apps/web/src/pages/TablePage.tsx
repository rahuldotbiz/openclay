import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { Table2 } from "lucide-react";
import { DataTable } from "@/components/table/DataTable";
import { useTableStore } from "@/stores/tableStore";

export function TablePage() {
  const { tableId } = useParams<{ tableId: string }>();
  const { activeTable, loading, setActiveTable } = useTableStore();

  useEffect(() => {
    if (tableId) {
      setActiveTable(tableId);
    }
  }, [tableId, setActiveTable]);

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
      <div className="px-4 py-3 border-b border-gray-200 bg-white">
        <h2 className="text-lg font-semibold text-gray-900">{activeTable.name}</h2>
        {activeTable.description && (
          <p className="text-sm text-gray-500 mt-0.5">{activeTable.description}</p>
        )}
      </div>

      {/* Data table */}
      <div className="flex-1 overflow-hidden">
        <DataTable />
      </div>
    </div>
  );
}
