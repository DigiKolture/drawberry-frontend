import { Module } from "vuex";
import { RootState } from "@/store/types";
import { getters } from "@/store/modules/workspace/getters";
import { mutations } from "@/store/modules/workspace/mutations";
import { actions } from "@/store/modules/workspace/actions";
import { WorkspaceState } from "@/store/modules/workspace/types";

const state: WorkspaceState = {
  brandKit: null,
  brandKitPanelOpen: false,
};

// Not persisted: the Brand kit is always read fresh from the Workspace.
export const workspace: Module<WorkspaceState, RootState> = {
  namespaced: true,
  state,
  getters,
  actions,
  mutations,
};

export default workspace;
