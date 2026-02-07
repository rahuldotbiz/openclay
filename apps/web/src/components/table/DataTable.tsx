import { useRef, useCallback, useState, useMemo } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Plus, Check, Square, CheckSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { CellRenderer } from "./CellRenderer";
import { ColumnHeader } from "./ColumnHeader";
import { AddColumnDropdown } from "./AddColumnDropdown";
import { useTableStore } from "@/stores/tableStore";
import { useSelectionStore } from "@/stores/selectionStore";
import type { Column, Row } from "@clayflow/shared";
import { isEnrichmentColumn } from "@clayflow/shared";

const ROW_HEIGHT = 40;

interface DataTableProps {
  onOpenEnrichment?: (column: Column) => void;
}

export function DataTable({ onOpenEnrichment }: DataTableProps) {
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const [resizingColumnId, setResizingColumnId] = useState<string | null>(null);

  const {
    columns,
    rows,
    activeTableId,
    updateColumn,
    deleteColumn,
    updateCell,
    addRow,
    deleteRows,
  } = useTableStore();

  const {
    selectedRowIds,
    editingCell,
    toggleRowSelection,
    selectAll,
    clearSelection,
    startEditing,
    stopEditing,
  } = useSelectionStore();

  // Get column width
  const getColumnWidth = useCallback(
    (col: Column) => columnWidths[col.id] ?? col.width ?? 200,
    [columnWidths]
  );

  // Handle column resize
  const handleResizeStart = useCallback(
    (columnId: string) => (e: React.MouseEvent) => {
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = getColumnWidth(columns.find((c) => c.id === columnId)!);

      const handleMouseMove = (e: MouseEvent) => {
        const diff = e.clientX - startX;
        const newWidth = Math.max(100, Math.min(600, startWidth + diff));
        setColumnWidths((prev) => ({ ...prev, [columnId]: newWidth }));
      };

      const handleMouseUp = () => {
        setResizingColumnId(null);
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);

        const col = columns.find((c) => c.id === columnId);
        if (col) {
          updateColumn(columnId, { width: columnWidths[columnId] || col.width });
        }
      };

      setResizingColumnId(columnId);
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [columns, columnWidths, getColumnWidth, updateColumn]
  );

  // Build TanStack Table column definitions
  const columnDefs = useMemo<ColumnDef<Row>[]>(() => {
    const allSelected = rows.length > 0 && selectedRowIds.size === rows.length;
    const someSelected = selectedRowIds.size > 0 && selectedRowIds.size < rows.length;

    const defs: ColumnDef<Row>[] = [
      // Checkbox column
      {
        id: "select",
        size: 40,
        header: () => (
          <div
            className="flex items-center justify-center h-10 cursor-pointer"
            onClick={() => {
              if (allSelected) {
                clearSelection();
              } else {
                selectAll(rows.map((r) => r.id));
              }
            }}
          >
            {allSelected ? (
              <CheckSquare className="h-4 w-4 text-indigo-600" />
            ) : someSelected ? (
              <div className="w-4 h-4 border-2 border-indigo-600 rounded flex items-center justify-center">
                <div className="w-2 h-2 bg-indigo-600 rounded-sm" />
              </div>
            ) : (
              <Square className="h-4 w-4 text-gray-400" />
            )}
          </div>
        ),
        cell: ({ row }) => (
          <div
            className="flex items-center justify-center h-10 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              toggleRowSelection(row.original.id);
            }}
          >
            {selectedRowIds.has(row.original.id) ? (
              <CheckSquare className="h-4 w-4 text-indigo-600" />
            ) : (
              <Square className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            )}
          </div>
        ),
      },
      // Row number column
      {
        id: "rowNumber",
        size: 50,
        header: () => (
          <div className="h-10 flex items-center justify-center text-xs text-gray-400">
            #
          </div>
        ),
        cell: ({ row }) => (
          <div className="h-10 flex items-center justify-center text-xs text-gray-400">
            {row.index + 1}
          </div>
        ),
      },
    ];

    // Data columns
    columns.forEach((col) => {
      if (!col.isVisible) return;

      defs.push({
        id: col.id,
        accessorFn: (row) => row.data[col.id],
        size: getColumnWidth(col),
        header: () => (
          <ColumnHeader
            column={col}
            sortDirection={
              sorting.find((s) => s.id === col.id)?.desc === true
                ? "desc"
                : sorting.find((s) => s.id === col.id)?.desc === false
                ? "asc"
                : null
            }
            onSort={() => {
              setSorting((old) => {
                const existing = old.find((s) => s.id === col.id);
                if (!existing) return [{ id: col.id, desc: false }];
                if (!existing.desc) return [{ id: col.id, desc: true }];
                return [];
              });
            }}
            onRename={(name) => updateColumn(col.id, { name })}
            onDelete={() => deleteColumn(col.id)}
            onToggleVisibility={() =>
              updateColumn(col.id, { isVisible: !col.isVisible })
            }
            onResizeStart={handleResizeStart(col.id)}
            onOpenEnrichment={
              isEnrichmentColumn(col.type) && onOpenEnrichment
                ? () => onOpenEnrichment(col)
                : undefined
            }
          />
        ),
        cell: ({ row, getValue }) => {
          const isEditing =
            editingCell?.rowId === row.original.id &&
            editingCell?.columnId === col.id;

          return (
            <CellRenderer
              column={col}
              value={getValue()}
              row={row.original}
              isEditing={isEditing}
              onStartEdit={() => startEditing(row.original.id, col.id)}
              onSave={(value) => {
                updateCell(row.original.id, col.id, value);
                stopEditing();
              }}
              onCancel={stopEditing}
            />
          );
        },
      });
    });

    return defs;
  }, [
    columns,
    rows,
    selectedRowIds,
    sorting,
    editingCell,
    getColumnWidth,
    handleResizeStart,
    updateColumn,
    deleteColumn,
    toggleRowSelection,
    selectAll,
    clearSelection,
    startEditing,
    stopEditing,
    updateCell,
  ]);

  // TanStack Table instance
  const table = useReactTable({
    data: rows,
    columns: columnDefs,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // Virtual scrolling
  const { rows: tableRows } = table.getRowModel();
  const rowVirtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

  // Calculate total width for the table
  const totalWidth = columnDefs.reduce(
    (sum, col) => sum + (col.size || 200),
    0
  );

  // Handle add row
  const handleAddRow = async () => {
    if (!activeTableId) return;
    await addRow(activeTableId, {});
  };

  return (
    <div className="flex flex-col h-full">
      {/* Bulk actions bar */}
      {selectedRowIds.size > 0 && (
        <div className="flex items-center gap-4 px-4 py-2 bg-indigo-50 border-b border-indigo-100">
          <span className="text-sm text-indigo-700 font-medium">
            {selectedRowIds.size} row{selectedRowIds.size !== 1 ? "s" : ""} selected
          </span>
          <button
            className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded"
            onClick={() => {
              if (activeTableId) {
                deleteRows(activeTableId, Array.from(selectedRowIds));
                clearSelection();
              }
            }}
          >
            Delete
          </button>
          <button
            className="px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded"
            onClick={clearSelection}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Table container */}
      <div
        ref={tableContainerRef}
        className="flex-1 overflow-auto"
        style={{ contain: "strict" }}
      >
        <div
          style={{
            width: totalWidth + 100, // Extra space for add column button
            minWidth: "100%",
          }}
        >
          {/* Header */}
          <div
            className="sticky top-0 z-10 flex bg-gray-50 border-b border-gray-200"
            style={{ width: totalWidth + 100 }}
          >
            {table.getHeaderGroups().map((headerGroup) => (
              <div key={headerGroup.id} className="flex">
                {headerGroup.headers.map((header) => (
                  <div
                    key={header.id}
                    className="relative border-r border-gray-200 last:border-r-0"
                    style={{
                      width: header.getSize(),
                      minWidth: header.getSize(),
                    }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </div>
                ))}
              </div>
            ))}

            {/* Add column button */}
            <div className="w-10 h-10 flex items-center justify-center border-b border-gray-200 sticky right-0 bg-gray-50">
              <AddColumnDropdown
                onAddColumn={(type, name) => {
                  if (activeTableId) {
                    useTableStore.getState().addColumn(activeTableId, {
                      name,
                      type,
                    });
                  }
                }}
              />
            </div>
          </div>

          {/* Virtual rows */}
          <div
            style={{
              height: totalSize,
              position: "relative",
            }}
          >
            {virtualRows.map((virtualRow) => {
              const row = tableRows[virtualRow.index];
              const isSelected = selectedRowIds.has(row.original.id);

              return (
                <div
                  key={row.id}
                  className={cn(
                    "absolute flex border-b border-gray-100 hover:bg-gray-50",
                    isSelected && "bg-indigo-50 hover:bg-indigo-100"
                  )}
                  style={{
                    top: virtualRow.start,
                    height: ROW_HEIGHT,
                    width: totalWidth,
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <div
                      key={cell.id}
                      className="border-r border-gray-100 last:border-r-0"
                      style={{
                        width: cell.column.getSize(),
                        minWidth: cell.column.getSize(),
                        height: ROW_HEIGHT,
                      }}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          {/* Add row button */}
          <div
            className="flex items-center h-10 border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
            onClick={handleAddRow}
          >
            <div className="w-[90px] flex items-center justify-center">
              <Plus className="h-4 w-4 text-gray-400" />
            </div>
            <span className="text-sm text-gray-400">Add row</span>
          </div>
        </div>
      </div>
    </div>
  );
}
