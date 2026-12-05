import { MutationTree } from "vuex";
import {
  AssistantState,
  Conversation,
  Turn,
  TurnChange,
  TurnProgress,
} from "@/store/modules/assistant/types";
import { initialState } from "@/store/modules/assistant/state";

export const mutations: MutationTree<AssistantState> = {
  RESET(state: AssistantState, projectId: string | null) {
    Object.assign(state, initialState(), { projectId });
  },
  SET_CONVERSATION(state: AssistantState, conversation: Conversation) {
    state.turns = conversation.turns;
    if (!state.locked) state.runningTurn = conversation.runningTurn;
    if (!conversation.runningTurn) state.busyMessage = "";
  },
  SET_RUNNING_TURN(state: AssistantState, turn: Turn | null) {
    state.runningTurn = turn;
  },
  APPEND_REPLY(state: AssistantState, delta: string) {
    if (state.runningTurn) state.runningTurn.reply += delta;
  },
  ADD_CHANGE(state: AssistantState, change: TurnChange) {
    if (state.runningTurn) state.runningTurn.changes.push(change);
  },
  /** The running Turn ended: it joins the Conversation. */
  FINISH_TURN(state: AssistantState, turn: Turn) {
    state.runningTurn = null;
    state.progress = null;
    state.turns = [...state.turns.filter((t) => t.id !== turn.id), turn];
  },
  SET_PROGRESS(state: AssistantState, progress: TurnProgress | null) {
    state.progress = progress;
  },
  SET_STOPPING(state: AssistantState, stopping: boolean) {
    state.stopping = stopping;
  },
  SET_LOCKED(state: AssistantState, locked: boolean) {
    state.locked = locked;
  },
  SET_BUSY_MESSAGE(state: AssistantState, message: string) {
    state.busyMessage = message;
  },
  SET_ERROR(state: AssistantState, error: string) {
    state.error = error;
  },
};
