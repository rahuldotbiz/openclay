import { create } from "zustand";

interface SelectionStore {
  selectedRowIds: Set<string>;
  activeCell: { rowId: string; columnId: string } | null;
  editingCell: { rowId: string; columnId: string } | null;

  toggleRowSelection: (rowId: string) => void;
  selectRange: (fromIndex: number, toIndex: number, rowIds: string[]) => void;
  selectAll: (rowIds: string[]) => void;
  clearSelection: () => void;
  setActiveCell: (rowId: string, columnId: string) => void;
  clearActiveCell: () => void;
  startEditing: (rowId: string, columnId: string) => void;
  stopEditing: () => void;
  isRowSelected: (rowId: string) => boolean;
}

export const useSelectionStore = create<SelectionStore>((set, get) => ({
  selectedRowIds: new Set(),
  activeCell: null,
  editingCell: null,

  toggleRowSelection: (rowId: string) => {
    set((state) => {
      const newSet = new Set(state.selectedRowIds);
      if (newSet.has(rowId)) {
        newSet.delete(rowId);
      } else {
        newSet.add(rowId);
      }
      return { selectedRowIds: newSet };
    });
  },

  selectRange: (fromIndex: number, toIndex: number, rowIds: string[]) => {
    const start = Math.min(fromIndex, toIndex);
    const end = Math.max(fromIndex, toIndex);
    const newSet = new Set<string>();
    for (let i = start; i <= end; i++) {
      if (rowIds[i]) {
        newSet.add(rowIds[i]);
      }
    }
    set({ selectedRowIds: newSet });
  },

  selectAll: (rowIds: string[]) => {
    set({ selectedRowIds: new Set(rowIds) });
  },

  clearSelection: () => {
    set({ selectedRowIds: new Set() });
  },

  setActiveCell: (rowId: string, columnId: string) => {
    set({ activeCell: { rowId, columnId } });
  },

  clearActiveCell: () => {
    set({ activeCell: null });
  },

  startEditing: (rowId: string, columnId: string) => {
    set({ editingCell: { rowId, columnId }, activeCell: { rowId, columnId } });
  },

  stopEditing: () => {
    set({ editingCell: null });
  },

  isRowSelected: (rowId: string) => {
    return get().selectedRowIds.has(rowId);
  },
}));
