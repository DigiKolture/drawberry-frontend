import { GetterTree } from "vuex";
import {
  BrandKit,
  SavedComponentItem,
  WorkspaceState,
} from "@/store/modules/workspace/types";
import { RootState } from "@/store/types";

export const getters: GetterTree<WorkspaceState, RootState> = {
  // Until Workspaces land, a user's Workspace is their Company.
  workspaceId(_state, _getters, _rootState, rootGetters): string | null {
    const company = rootGetters["auth/authUser"]?.company;
    return (company?._id ?? company?.id ?? company) || null;
  },
  workspaceName(state: WorkspaceState): string {
    return state.workspaceName;
  },
  brandKit(state: WorkspaceState): BrandKit | null {
    return state.brandKit;
  },
  brandKitPanelOpen(state: WorkspaceState): boolean {
    return state.brandKitPanelOpen;
  },
  savedComponentItems(state: WorkspaceState): SavedComponentItem[] {
    return state.savedComponentItems;
  },
};
