import { create } from "zustand";
import { api } from "@/lib/api";
import type { Workspace } from "@clayflow/shared";

interface WorkspaceStore {
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  loading: boolean;

  fetchWorkspaces: () => Promise<void>;
  setActiveWorkspace: (workspaceId: string) => void;
  createWorkspace: (name: string) => Promise<Workspace>;
}

export const useWorkspaceStore = create<WorkspaceStore>((set) => ({
  workspaces: [],
  activeWorkspaceId: null,
  loading: false,

  fetchWorkspaces: async () => {
    set({ loading: true });
    try {
      const workspaces = await api.get("workspaces").json<Workspace[]>();
      set({
        workspaces,
        activeWorkspaceId: workspaces[0]?.id || null,
        loading: false,
      });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  setActiveWorkspace: (workspaceId: string) => {
    set({ activeWorkspaceId: workspaceId });
  },

  createWorkspace: async (name: string) => {
    const workspace = await api
      .post("workspaces", { json: { name } })
      .json<Workspace>();
    set((state) => ({
      workspaces: [...state.workspaces, workspace],
    }));
    return workspace;
  },
}));
