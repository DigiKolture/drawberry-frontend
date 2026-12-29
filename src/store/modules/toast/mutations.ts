import { MutationTree } from "vuex";
import { ToastState } from "@/store/modules/toast/types";

export const mutations: MutationTree<ToastState> = {
  SHOW_TOAST(state, { message, type, data, persistent = false }) {
    state.message = message;
    state.type = type;
    state.data = data;
    state.persistent = persistent;
    state.visible = true;
  },
  HIDE_TOAST(state) {
    state.visible = false;
  },
};
