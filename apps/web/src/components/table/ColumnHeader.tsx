import { useState, useRef, useEffect } from "react";
import {
  Type,
  Hash,
  Link,
  Mail,
  Phone,
  Calendar,
  CheckSquare,
  List,
  Brain,
  PenTool,
  Tags,
  Globe,
  Plug,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Trash2,
  GripVertical,
  Sparkles,
} from "lucide-react";
import { isEnrichmentColumn } from "@clayflow/shared";
import { cn } from "@/lib/utils";
import type { Column } from "@clayflow/shared";

const COLUMN_TYPE_ICONS: Record<string, React.ReactNode> = {
  text: <Type className="h-4 w-4" />,
  number: <Hash className="h-4 w-4" />,
  url: <Link className="h-4 w-4" />,
  email: <Mail className="h-4 w-4" />,
  phone: <Phone className="h-4 w-4" />,
  date: <Calendar className="h-4 w-4" />,
  boolean: <CheckSquare className="h-4 w-4" />,
  select: <List className="h-4 w-4" />,
  multi_select: <Tags className="h-4 w-4" />,
  ai_research: <Brain className="h-4 w-4 text-indigo-500" />,
  ai_write: <PenTool className="h-4 w-4 text-indigo-500" />,
  ai_categorize: <Tags className="h-4 w-4 text-indigo-500" />,
  web_scrape: <Globe className="h-4 w-4 text-emerald-500" />,
  api_enrichment: <Plug className="h-4 w-4 text-amber-500" />,
};

interface ColumnHeaderProps {
  column: Column;
  sortDirection?: "asc" | "desc" | null;
  onSort: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
  onToggleVisibility: () => void;
  onResizeStart: (e: React.MouseEvent) => void;
  onOpenEnrichment?: () => void;
  isDragging?: boolean;
}

export function ColumnHeader({
  column,
  sortDirection,
  onSort,
  onRename,
  onDelete,
  onToggleVisibility,
  onResizeStart,
  onOpenEnrichment,
  isDragging,
}: ColumnHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(column.name);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isRenaming && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isRenaming]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMenuOpen]);

  const handleRenameSubmit = () => {
    if (newName.trim() && newName !== column.name) {
      onRename(newName.trim());
    }
    setIsRenaming(false);
  };

  const icon = COLUMN_TYPE_ICONS[column.type] || <Type className="h-4 w-4" />;

  return (
    <div
      className={cn(
        "group flex items-center justify-between h-10 px-2 bg-gray-50 border-b border-r border-gray-200 select-none",
        isDragging && "opacity-50"
      )}
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        <GripVertical className="h-4 w-4 text-gray-300 cursor-grab opacity-0 group-hover:opacity-100" />
        <span className="text-gray-400">{icon}</span>
        {isRenaming ? (
          <input
            ref={inputRef}
            type="text"
            className="flex-1 min-w-0 px-1 py-0.5 text-xs font-medium text-gray-700 border border-indigo-500 rounded outline-none"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onBlur={handleRenameSubmit}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleRenameSubmit();
              if (e.key === "Escape") {
                setNewName(column.name);
                setIsRenaming(false);
              }
            }}
          />
        ) : (
          <span
            className="text-xs font-medium text-gray-600 uppercase tracking-wider truncate cursor-pointer"
            onDoubleClick={() => setIsRenaming(true)}
          >
            {column.name}
          </span>
        )}
        {sortDirection && (
          <span className="text-gray-400">
            {sortDirection === "asc" ? (
              <ArrowUp className="h-3 w-3" />
            ) : (
              <ArrowDown className="h-3 w-3" />
            )}
          </span>
        )}
      </div>

      {/* Dropdown button */}
      <div className="relative" ref={menuRef}>
        <button
          className="p-1 rounded hover:bg-gray-200 opacity-0 group-hover:opacity-100"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          <ChevronDown className="h-3 w-3 text-gray-500" />
        </button>

        {/* Dropdown menu */}
        {isMenuOpen && (
          <div className="absolute right-0 top-full mt-1 w-40 bg-white border border-gray-200 rounded-md shadow-lg z-50">
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              onClick={() => {
                onSort();
                setIsMenuOpen(false);
              }}
            >
              <ArrowUp className="h-4 w-4" />
              Sort Asc
            </button>
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              onClick={() => {
                onSort();
                setIsMenuOpen(false);
              }}
            >
              <ArrowDown className="h-4 w-4" />
              Sort Desc
            </button>
            <hr className="my-1 border-gray-200" />
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              onClick={() => {
                setIsRenaming(true);
                setIsMenuOpen(false);
              }}
            >
              <Type className="h-4 w-4" />
              Rename
            </button>
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              onClick={() => {
                onToggleVisibility();
                setIsMenuOpen(false);
              }}
            >
              {column.isVisible ? (
                <>
                  <EyeOff className="h-4 w-4" />
                  Hide
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" />
                  Show
                </>
              )}
            </button>
            {isEnrichmentColumn(column.type) && onOpenEnrichment && (
              <>
                <hr className="my-1 border-gray-200" />
                <button
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-indigo-600 hover:bg-indigo-50"
                  onClick={() => {
                    onOpenEnrichment();
                    setIsMenuOpen(false);
                  }}
                >
                  <Sparkles className="h-4 w-4" />
                  Configure Enrichment
                </button>
              </>
            )}
            <hr className="my-1 border-gray-200" />
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
              onClick={() => {
                onDelete();
                setIsMenuOpen(false);
              }}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
        )}
      </div>

      {/* Resize handle */}
      <div
        className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-indigo-500 group-hover:bg-gray-300"
        onMouseDown={onResizeStart}
      />
    </div>
  );
}
