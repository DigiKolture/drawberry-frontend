import { AssistantState } from "@/store/modules/assistant/types";

export const initialState = (): AssistantState => ({
  projectId: null,
  loaded: false,
  model: "",
  turns: [],
  runningTurn: null,
  locked: false,
  progress: null,
  stopping: false,
  busyMessage: "",
  error: "",
  preview: null,
  reverting: false,
  undoableTurnId: null,
  gap: null,
  focusComposer: false,
});
