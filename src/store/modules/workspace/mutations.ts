import { MutationTree } from "vuex";
import {
  BrandKit,
  SavedComponentItem,
  WorkspaceState,
} from "@/store/modules/workspace/types";

export const mutations: MutationTree<WorkspaceState> = {
  SET_WORKSPACE_NAME(state: WorkspaceState, name: string) {
    state.workspaceName = name;
  },
  SET_BRAND_KIT(state: WorkspaceState, brandKit: BrandKit | null) {
    state.brandKit = brandKit;
  },
  SET_BRAND_KIT_PANEL_OPEN(state: WorkspaceState, open: boolean) {
    state.brandKitPanelOpen = open;
  },
  SET_SAVED_COMPONENT_ITEMS(
    state: WorkspaceState,
    items: SavedComponentItem[]
  ) {
    state.savedComponentItems = items;
  },
  ADD_SAVED_COMPONENT_ITEM(state: WorkspaceState, item: SavedComponentItem) {
    state.savedComponentItems = [item, ...state.savedComponentItems];
  },
};
