import { HistoryAction } from "@/store/modules/history/types";

/**
 * The undo history as the backend accepts it. Undo groups and the one-breakpoint `scoped`
 * flag only matter inside this editor session, and the backend's validator rejects unknown
 * keys — either would fail the whole save, design included.
 */
export const historiesForSave = (undoStack: HistoryAction[]): HistoryAction[] =>
  undoStack.map((action) => {
    if (!("group" in action) && !("scoped" in action)) return action;
    const saved: HistoryAction & { group?: string; scoped?: boolean } = {
      ...action,
    };
    delete saved.group;
    delete saved.scoped;
    return saved;
  });
