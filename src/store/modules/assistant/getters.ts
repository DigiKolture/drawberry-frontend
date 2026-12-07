import { GetterTree } from "vuex";
import { RootState } from "@/store/types";
import {
  AssistantState,
  RevertPreview,
  Turn,
  TurnProgress,
} from "@/store/modules/assistant/types";

export const getters: GetterTree<AssistantState, RootState> = {
  turns(state): Turn[] {
    return state.turns;
  },
  runningTurn(state): Turn | null {
    return state.runningTurn;
  },
  /** The Conversation has been read since the project opened. */
  loaded(state): boolean {
    return state.loaded;
  },
  /** The Conversation has begun: a Turn has run, or is running. */
  started(state): boolean {
    return state.turns.length > 0 || !!state.runningTurn;
  },
  /**
   * A Turn is running, mine or a teammate's: the Canvas and style panels are locked
   * (and autosave paused) because the backend owns the design until it ends.
   */
  locked(state): boolean {
    return (
      state.locked || !!state.busyMessage || !!state.preview || state.reverting
    );
  },
  /** The Revert being previewed: the Canvas shows the design before that Turn. */
  preview(state): RevertPreview | null {
    return state.preview;
  },
  reverting(state): boolean {
    return state.reverting;
  },
  /** Nothing is running, previewed or reverting: a message or a Revert can start. */
  idle(state): boolean {
    return (
      !state.locked &&
      !state.busyMessage &&
      !state.runningTurn &&
      !state.preview &&
      !state.reverting
    );
  },
  canRevert(_state, getters): boolean {
    return getters.idle;
  },
  undoableTurnId(state): string | null {
    return state.undoableTurnId;
  },
  /** My running Turn, which I can Stop (not a teammate's). */
  myRunningTurn(state): Turn | null {
    return state.locked ? state.runningTurn : null;
  },
  progress(state): TurnProgress | null {
    return state.locked ? state.progress : null;
  },
  /** The Section my running Turn is writing: it glows on the Canvas. */
  writingSectionId(state): string | null {
    return (state.locked && state.progress?.sectionId) || null;
  },
  stopping(state): boolean {
    return state.stopping;
  },
  busyMessage(state): string {
    return state.busyMessage;
  },
  error(state): string {
    return state.error;
  },
  /** Whether a new message can be sent right now. */
  canSend(_state, getters): boolean {
    return getters.idle;
  },
};
