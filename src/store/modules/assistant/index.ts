import { Module } from "vuex";
import { RootState } from "@/store/types";
import { getters } from "@/store/modules/assistant/getters";
import { mutations } from "@/store/modules/assistant/mutations";
import { actions } from "@/store/modules/assistant/actions";
import { AssistantState } from "@/store/modules/assistant/types";
import { initialState } from "@/store/modules/assistant/state";

// Not persisted: the Conversation is always read fresh from the backend.
export const assistant: Module<AssistantState, RootState> = {
  namespaced: true,
  state: initialState(),
  getters,
  actions,
  mutations,
};

export default assistant;
