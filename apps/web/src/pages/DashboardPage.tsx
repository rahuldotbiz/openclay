import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Table2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTableStore } from "@/stores/tableStore";
import { useWorkspaceStore } from "@/stores/workspaceStore";

export function DashboardPage() {
  const navigate = useNavigate();
  const { workspaces, activeWorkspaceId, fetchWorkspaces } = useWorkspaceStore();
  const { tables, fetchTables, createTable } = useTableStore();

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  useEffect(() => {
    if (activeWorkspaceId) {
      fetchTables(activeWorkspaceId);
    }
  }, [activeWorkspaceId, fetchTables]);

  const handleCreateTable = async () => {
    if (!activeWorkspaceId) return;
    const table = await createTable(activeWorkspaceId, "New Table");
    navigate(`/app/tables/${table.id}`);
  };

  // If there are tables, redirect to the first one
  useEffect(() => {
    if (tables.length > 0) {
      navigate(`/app/tables/${tables[0].id}`);
    }
  }, [tables, navigate]);

  return (
    <div className="flex-1 flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <Table2 className="h-16 w-16 mx-auto mb-6 text-gray-300" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          No tables yet
        </h2>
        <p className="text-gray-500 mb-6 max-w-sm">
          Create your first table to start organizing and enriching your data.
        </p>
        <Button onClick={handleCreateTable}>
          <Plus className="h-4 w-4 mr-2" />
          Create Table
        </Button>
      </div>
    </div>
  );
}
