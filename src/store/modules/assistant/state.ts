import { AssistantState } from "@/store/modules/assistant/types";

export const initialState = (): AssistantState => ({
  projectId: null,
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
});
