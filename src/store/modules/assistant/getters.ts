import { GetterTree } from "vuex";
import { RootState } from "@/store/types";
import { AssistantState, Turn } from "@/store/modules/assistant/types";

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
  /** My own Turn is running. */
  working(state): boolean {
    return state.locked;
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
