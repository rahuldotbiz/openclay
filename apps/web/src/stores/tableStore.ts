import { create } from "zustand";
import { api } from "@/lib/api";
import type {
  Table,
  Column,
  Row,
  TableWithColumns,
  PaginatedRows,
} from "@clayflow/shared";

interface TableStore {
  tables: Table[];
  activeTableId: string | null;
  activeTable: TableWithColumns | null;
  columns: Column[];
  rows: Row[];
  loading: boolean;
  rowsLoading: boolean;
  totalRows: number;

  // Actions
  fetchTables: (workspaceId: string) => Promise<void>;
  setActiveTable: (tableId: string) => Promise<void>;
  createTable: (workspaceId: string, name: string, description?: string) => Promise<Table>;
  updateTable: (
    tableId: string,
    updates: Partial<Table>
  ) => Promise<void>;
  deleteTable: (tableId: string) => Promise<void>;

  addColumn: (
    tableId: string,
    column: { name: string; type: string; config?: Record<string, unknown> }
  ) => Promise<Column>;
  updateColumn: (
    columnId: string,
    updates: Partial<Column>
  ) => Promise<void>;
  deleteColumn: (columnId: string) => Promise<void>;
  reorderColumns: (tableId: string, columnIds: string[]) => Promise<void>;

  addRow: (tableId: string, data?: Record<string, unknown>) => Promise<Row>;
  updateCell: (
    rowId: string,
    columnId: string,
    value: unknown
  ) => Promise<void>;
  deleteRows: (tableId: string, rowIds: string[]) => Promise<void>;

  fetchRows: (tableId: string, page?: number, limit?: number) => Promise<void>;
}

export const useTableStore = create<TableStore>((set, get) => ({
  tables: [],
  activeTableId: null,
  activeTable: null,
  columns: [],
  rows: [],
  loading: false,
  rowsLoading: false,
  totalRows: 0,

  fetchTables: async (workspaceId: string) => {
    set({ loading: true });
    try {
      const tables = await api
        .get(`tables?workspaceId=${workspaceId}`)
        .json<Table[]>();
      set({ tables, loading: false });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  setActiveTable: async (tableId: string) => {
    set({ loading: true, activeTableId: tableId });
    try {
      const table = await api.get(`tables/${tableId}`).json<TableWithColumns>();
      set({
        activeTable: table,
        columns: table.columns,
        loading: false,
      });
      // Fetch rows
      await get().fetchRows(tableId);
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  fetchRows: async (tableId: string, page = 1, limit = 100) => {
    set({ rowsLoading: true });
    try {
      const result = await api
        .get(`tables/${tableId}/rows?page=${page}&limit=${limit}`)
        .json<PaginatedRows>();
      set({
        rows: result.rows,
        totalRows: result.total,
        rowsLoading: false,
      });
    } catch (error) {
      set({ rowsLoading: false });
      throw error;
    }
  },

  createTable: async (workspaceId: string, name: string, description?: string) => {
    const table = await api
      .post("tables", { json: { workspaceId, name, description } })
      .json<Table>();
    set((state) => ({ tables: [...state.tables, table] }));
    return table;
  },

  updateTable: async (tableId: string, updates: Partial<Table>) => {
    await api.put(`tables/${tableId}`, { json: updates });
    set((state) => ({
      tables: state.tables.map((t) =>
        t.id === tableId ? { ...t, ...updates } : t
      ),
      activeTable: state.activeTable?.id === tableId
        ? { ...state.activeTable, ...updates }
        : state.activeTable,
    }));
  },

  deleteTable: async (tableId: string) => {
    await api.delete(`tables/${tableId}`);
    set((state) => ({
      tables: state.tables.filter((t) => t.id !== tableId),
      activeTableId:
        state.activeTableId === tableId ? null : state.activeTableId,
      activeTable:
        state.activeTable?.id === tableId ? null : state.activeTable,
    }));
  },

  addColumn: async (tableId, column) => {
    const newColumn = await api
      .post(`tables/${tableId}/columns`, { json: column })
      .json<Column>();
    set((state) => ({
      columns: [...state.columns, newColumn],
    }));
    return newColumn;
  },

  updateColumn: async (columnId: string, updates: Partial<Column>) => {
    await api.put(`columns/${columnId}`, { json: updates });
    set((state) => ({
      columns: state.columns.map((c) =>
        c.id === columnId ? { ...c, ...updates } : c
      ),
    }));
  },

  deleteColumn: async (columnId: string) => {
    await api.delete(`columns/${columnId}`);
    set((state) => ({
      columns: state.columns.filter((c) => c.id !== columnId),
    }));
  },

  reorderColumns: async (tableId: string, columnIds: string[]) => {
    await api.put(`tables/${tableId}/columns/reorder`, {
      json: { columnIds },
    });
    set((state) => {
      const columnMap = new Map(state.columns.map((c) => [c.id, c]));
      const reordered = columnIds
        .map((id) => columnMap.get(id))
        .filter((c): c is Column => c !== undefined);
      return { columns: reordered };
    });
  },

  addRow: async (tableId: string, data = {}) => {
    const row = await api
      .post(`tables/${tableId}/rows`, { json: { data } })
      .json<Row>();
    set((state) => ({
      rows: [...state.rows, row],
      totalRows: state.totalRows + 1,
    }));
    return row;
  },

  updateCell: async (rowId: string, columnId: string, value: unknown) => {
    // Optimistic update
    set((state) => ({
      rows: state.rows.map((r) =>
        r.id === rowId
          ? { ...r, data: { ...r.data, [columnId]: value } }
          : r
      ),
    }));

    try {
      await api.put(`rows/${rowId}`, {
        json: { data: { [columnId]: value } },
      });
    } catch (error) {
      // Revert on error - would need to store previous state
      throw error;
    }
  },

  deleteRows: async (tableId: string, rowIds: string[]) => {
    await api.post(`tables/${tableId}/rows/bulk-delete`, {
      json: { rowIds },
    });
    set((state) => ({
      rows: state.rows.filter((r) => !rowIds.includes(r.id)),
      totalRows: state.totalRows - rowIds.length,
    }));
  },
}));
