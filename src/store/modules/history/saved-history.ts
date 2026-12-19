import { HistoryAction } from "@/store/modules/history/types";

/**
 * The undo history as the backend accepts it. Undo groups only matter inside this editor
 * session, and the backend's validator rejects unknown keys — a `group` would fail the whole
 * save, design included.
 */
export const historiesForSave = (undoStack: HistoryAction[]): HistoryAction[] =>
  undoStack.map((action) => {
    if (!("group" in action)) return action;
    const saved = { ...action };
    delete saved.group;
    return saved;
  });
