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
  Check,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useTableStore } from "@/stores/tableStore";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { CreateTableDialog } from "@/components/dialogs/CreateTableDialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export function TableSidebar() {
  const navigate = useNavigate();
  const { tableId } = useParams();
  const { workspaces, activeWorkspaceId, fetchWorkspaces } = useWorkspaceStore();
  const { tables, fetchTables, updateTable, deleteTable } = useTableStore();
  const [showMenu, setShowMenu] = useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  useEffect(() => {
    if (activeWorkspaceId) {
      fetchTables(activeWorkspaceId);
    }
  }, [activeWorkspaceId, fetchTables]);

  const handleRename = async (id: string) => {
    if (!renameValue.trim()) {
      setRenamingId(null);
      return;
    }

    try {
      await updateTable(id, { name: renameValue.trim() });
      toast.success("Table renamed");
      setRenamingId(null);
      setRenameValue("");
    } catch (error) {
      toast.error("Failed to rename table");
    }
  };

  const handleDeleteTable = async () => {
    if (!deleteConfirm) return;

    try {
      await deleteTable(deleteConfirm.id);
      toast.success(`Deleted "${deleteConfirm.name}"`);
      setDeleteConfirm(null);
      if (tableId === deleteConfirm.id) {
        navigate("/app");
      }
    } catch (error) {
      toast.error("Failed to delete table");
    }
  };

  const startRename = (table: { id: string; name: string }) => {
    setRenamingId(table.id);
    setRenameValue(table.name);
    setShowMenu(null);
  };

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);

  return (
    <>
      <div className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-full">
        {/* Workspace header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-900 dark:text-white">
            <span className="truncate">{activeWorkspace?.name || "Workspace"}</span>
          </div>
        </div>

        {/* Tables list */}
        <div className="flex-1 overflow-y-auto p-2">
          <div className="space-y-1">
            {tables.length === 0 && (
              <div className="px-3 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                <Table2 className="h-8 w-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                <p>No tables yet</p>
                <p className="text-xs mt-1">Create your first table to get started</p>
              </div>
            )}

            {tables.map((table) => (
              <div
                key={table.id}
                className={cn(
                  "group relative flex items-center justify-between px-3 py-2 text-sm rounded-md",
                  renamingId === table.id
                    ? "bg-gray-50 dark:bg-gray-700"
                    : tableId === table.id
                    ? "bg-indigo-50 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-medium cursor-pointer"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                )}
                onClick={() => {
                  if (renamingId !== table.id) {
                    navigate(`/app/tables/${table.id}`);
                  }
                }}
              >
                {renamingId === table.id ? (
                  <div className="flex items-center gap-2 flex-1" onClick={(e) => e.stopPropagation()}>
                    <Table2 className="h-4 w-4 flex-shrink-0" />
                    <input
                      type="text"
                      className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleRename(table.id);
                        if (e.key === "Escape") {
                          setRenamingId(null);
                          setRenameValue("");
                        }
                      }}
                      autoFocus
                    />
                    <button
                      className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded text-green-600 dark:text-green-400"
                      onClick={() => handleRename(table.id)}
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded text-gray-500"
                      onClick={() => {
                        setRenamingId(null);
                        setRenameValue("");
                      }}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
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
                      <div
                        className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-50"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                          onClick={() => startRename(table)}
                        >
                          <Edit className="h-4 w-4" />
                          Rename
                        </button>
                        <button
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                          onClick={() => {
                            setDeleteConfirm({ id: table.id, name: table.name });
                            setShowMenu(null);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* New table button */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={() => setShowCreateDialog(true)}
          >
            <Plus className="h-4 w-4" />
            New Table
          </Button>
        </div>
      </div>

      {/* Create table dialog */}
      <CreateTableDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
      />

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Table</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{deleteConfirm?.name}"? This action cannot be undone and all data will be lost.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteTable}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
