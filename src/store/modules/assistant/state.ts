import { AssistantState } from "@/store/modules/assistant/types";

export const initialState = (): AssistantState => ({
  projectId: null,
  turns: [],
  runningTurn: null,
  locked: false,
  busyMessage: "",
  error: "",
});
