import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Table2, Plus, MoreHorizontal, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTableStore } from "@/stores/tableStore";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { CreateTableDialog } from "@/components/dialogs/CreateTableDialog";
import { cn } from "@/lib/utils";

export function DashboardPage() {
  const navigate = useNavigate();
  const { activeWorkspaceId, fetchWorkspaces } = useWorkspaceStore();
  const { tables, fetchTables, loading } = useTableStore();
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  useEffect(() => {
    if (activeWorkspaceId) {
      fetchTables(activeWorkspaceId);
    }
  }, [activeWorkspaceId, fetchTables]);

  const formatDate = (date: string | Date) => {
    const d = typeof date === "string" ? new Date(date) : date;
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString();
  };

  // Empty state
  if (!loading && tables.length === 0) {
    return (
      <>
        <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-6 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center">
              <Table2 className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Create your first table
            </h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-sm">
              Tables help you organize data and enrich it with AI. Import a CSV or start from scratch.
            </p>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              New Table
            </Button>
          </div>
        </div>
        <CreateTableDialog open={showCreateDialog} onOpenChange={setShowCreateDialog} />
      </>
    );
  }

  // Tables grid
  return (
    <>
      <div className="flex-1 bg-gray-50 dark:bg-gray-900 overflow-auto">
        <div className="max-w-6xl mx-auto p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Tables</h1>
              <p className="text-gray-500 dark:text-gray-400 mt-1">
                {tables.length} {tables.length === 1 ? "table" : "tables"} in this workspace
              </p>
            </div>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              New Table
            </Button>
          </div>

          {/* Loading state */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5 animate-pulse"
                >
                  <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-3" />
                  <div className="h-4 bg-gray-100 dark:bg-gray-700 rounded w-1/2" />
                </div>
              ))}
            </div>
          )}

          {/* Tables grid */}
          {!loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tables.map((table) => (
                <div
                  key={table.id}
                  onClick={() => navigate(`/app/tables/${table.id}`)}
                  className={cn(
                    "bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5",
                    "hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md",
                    "cursor-pointer transition-all group"
                  )}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-900/50 rounded-lg flex items-center justify-center">
                        <Table2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {table.name}
                        </h3>
                        {table.description && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-1">
                            {table.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>Updated {formatDate(table.updatedAt)}</span>
                    </div>
                  </div>
                </div>
              ))}

              {/* New table card */}
              <div
                onClick={() => setShowCreateDialog(true)}
                className={cn(
                  "bg-gray-50 dark:bg-gray-800/50 rounded-lg border-2 border-dashed border-gray-200 dark:border-gray-700 p-5",
                  "hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-gray-100 dark:hover:bg-gray-800",
                  "cursor-pointer transition-all flex items-center justify-center min-h-[120px]"
                )}
              >
                <div className="text-center">
                  <Plus className="h-6 w-6 mx-auto mb-2 text-gray-400 dark:text-gray-500" />
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">New Table</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <CreateTableDialog open={showCreateDialog} onOpenChange={setShowCreateDialog} />
    </>
  );
}
