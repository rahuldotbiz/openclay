import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Table2, FileSpreadsheet, Users, BarChart3 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTableStore } from "@/stores/tableStore";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { cn } from "@/lib/utils";

interface CreateTableDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const icons = [
  { id: "table", icon: Table2, label: "Table" },
  { id: "spreadsheet", icon: FileSpreadsheet, label: "Spreadsheet" },
  { id: "users", icon: Users, label: "Contacts" },
  { id: "chart", icon: BarChart3, label: "Analytics" },
];

export function CreateTableDialog({ open, onOpenChange }: CreateTableDialogProps) {
  const navigate = useNavigate();
  const { createTable } = useTableStore();
  const { activeWorkspaceId } = useWorkspaceStore();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("table");
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!activeWorkspaceId || !name.trim()) return;

    setIsCreating(true);
    try {
      const table = await createTable(activeWorkspaceId, name.trim(), description.trim() || undefined);
      toast.success(`Created "${name}"`);
      onOpenChange(false);
      setName("");
      setDescription("");
      setSelectedIcon("table");
      navigate(`/app/tables/${table.id}`);
    } catch (error) {
      toast.error("Failed to create table");
    } finally {
      setIsCreating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && name.trim()) {
      e.preventDefault();
      handleCreate();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Table</DialogTitle>
          <DialogDescription>
            Add a new table to organize and enrich your data.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Table Name</Label>
            <Input
              id="name"
              placeholder="e.g., Prospect List, Lead Database"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Input
              id="description"
              placeholder="What is this table for?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>

          <div className="space-y-2">
            <Label>Icon</Label>
            <div className="flex gap-2">
              {icons.map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  className={cn(
                    "flex flex-col items-center gap-1 p-3 rounded-lg border transition-colors",
                    selectedIcon === id
                      ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400"
                      : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 text-gray-600 dark:text-gray-400"
                  )}
                  onClick={() => setSelectedIcon(id)}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-xs">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={!name.trim() || isCreating}>
            {isCreating ? "Creating..." : "Create Table"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
