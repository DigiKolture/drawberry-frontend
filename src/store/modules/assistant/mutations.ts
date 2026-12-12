import { MutationTree } from "vuex";
import {
  AssistantState,
  Conversation,
  RevertPreview,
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
    state.loaded = true;
    state.turns = conversation.turns;
    if (!state.locked) state.runningTurn = conversation.runningTurn;
    if (!conversation.runningTurn) state.busyMessage = "";
    const latest = conversation.turns[conversation.turns.length - 1];
    if (latest?.id !== state.undoableTurnId) state.undoableTurnId = null;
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
  SET_PREVIEW(state: AssistantState, preview: RevertPreview | null) {
    state.preview = preview;
  },
  SET_REVERTING(state: AssistantState, reverting: boolean) {
    state.reverting = reverting;
  },
  SET_UNDOABLE_TURN(state: AssistantState, turnId: string | null) {
    state.undoableTurnId = turnId;
  },
  /** The gap chosen with "✦ Insert here", by the Section above it; null clears it. */
  SET_GAP(state: AssistantState, gap: { after: string | null } | null) {
    state.gap = gap;
  },
  SET_FOCUS_COMPOSER(state: AssistantState, focus: boolean) {
    state.focusComposer = focus;
  },
};
