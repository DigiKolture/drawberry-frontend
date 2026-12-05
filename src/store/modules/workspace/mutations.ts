import { MutationTree } from "vuex";
import { BrandKit, WorkspaceState } from "@/store/modules/workspace/types";

export const mutations: MutationTree<WorkspaceState> = {
  SET_BRAND_KIT(state: WorkspaceState, brandKit: BrandKit | null) {
    state.brandKit = brandKit;
  },
  SET_BRAND_KIT_PANEL_OPEN(state: WorkspaceState, open: boolean) {
    state.brandKitPanelOpen = open;
  },
};
