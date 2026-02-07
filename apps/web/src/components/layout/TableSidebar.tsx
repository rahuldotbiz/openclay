import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Table2,
  Plus,
  ChevronDown,
  MoreHorizontal,
  Trash2,
  Edit,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useTableStore } from "@/stores/tableStore";
import { useWorkspaceStore } from "@/stores/workspaceStore";

export function TableSidebar() {
  const navigate = useNavigate();
  const { tableId } = useParams();
  const { workspaces, activeWorkspaceId, fetchWorkspaces } = useWorkspaceStore();
  const { tables, fetchTables, createTable, deleteTable } = useTableStore();
  const [showMenu, setShowMenu] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newTableName, setNewTableName] = useState("");

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  useEffect(() => {
    if (activeWorkspaceId) {
      fetchTables(activeWorkspaceId);
    }
  }, [activeWorkspaceId, fetchTables]);

  const handleCreateTable = async () => {
    if (!activeWorkspaceId || !newTableName.trim()) return;

    try {
      const table = await createTable(activeWorkspaceId, newTableName.trim());
      setNewTableName("");
      setIsCreating(false);
      toast.success("Table created");
      navigate(`/app/tables/${table.id}`);
    } catch (error) {
      toast.error("Failed to create table");
    }
  };

  const handleDeleteTable = async (id: string, name: string) => {
    try {
      await deleteTable(id);
      setShowMenu(null);
      toast.success(`Deleted "${name}"`);
      if (tableId === id) {
        navigate("/app");
      }
    } catch (error) {
      toast.error("Failed to delete table");
    }
  };

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);

  return (
    <div className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-full">
      {/* Workspace selector */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <button className="w-full flex items-center justify-between px-3 py-2 text-sm font-medium text-gray-900 dark:text-white rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">
          <span className="truncate">{activeWorkspace?.name || "Workspace"}</span>
          <ChevronDown className="h-4 w-4 text-gray-400" />
        </button>
      </div>

      {/* Tables list */}
      <div className="flex-1 overflow-y-auto p-2">
        <div className="space-y-1">
          {tables.length === 0 && !isCreating && (
            <div className="px-3 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
              <Table2 className="h-8 w-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
              <p>No tables yet</p>
            </div>
          )}

          {tables.map((table) => (
            <div
              key={table.id}
              className={cn(
                "group relative flex items-center justify-between px-3 py-2 text-sm rounded-md cursor-pointer",
                tableId === table.id
                  ? "bg-indigo-50 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-medium"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
              )}
              onClick={() => navigate(`/app/tables/${table.id}`)}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Table2 className="h-4 w-4 flex-shrink-0" />
                <span className="truncate">{table.name}</span>
              </div>
              <button
                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(showMenu === table.id ? null : table.id);
                }}
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>

              {/* Context menu */}
              {showMenu === table.id && (
                <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-50">
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                    onClick={(e) => {
                      e.stopPropagation();
                      // TODO: Implement rename
                      setShowMenu(null);
                    }}
                  >
                    <Edit className="h-4 w-4" />
                    Rename
                  </button>
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteTable(table.id, table.name);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Create table input */}
        {isCreating && (
          <div className="mt-2 p-2">
            <input
              type="text"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Table name"
              value={newTableName}
              onChange={(e) => setNewTableName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreateTable();
                if (e.key === "Escape") {
                  setIsCreating(false);
                  setNewTableName("");
                }
              }}
              autoFocus
            />
          </div>
        )}
      </div>

      {/* New table button */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <Button
          variant="outline"
          className="w-full justify-start gap-2"
          onClick={() => setIsCreating(true)}
        >
          <Plus className="h-4 w-4" />
          New Table
        </Button>
      </div>
    </div>
  );
}
