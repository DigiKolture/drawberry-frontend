import { GetterTree } from "vuex";
import { RootState } from "@/store/types";
import {
  AssistantState,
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
  /**
   * A Turn is running, mine or a teammate's: the Canvas and style panels are locked
   * (and autosave paused) because the backend owns the design until it ends.
   */
  locked(state): boolean {
    return state.locked || !!state.busyMessage;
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
  canSend(state): boolean {
    return !state.locked && !state.busyMessage && !state.runningTurn;
  },
};
