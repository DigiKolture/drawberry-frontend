// The Assistant's Conversation and Turns, as the backend sends them (see CONTEXT.md).

export type TurnStatus = "running" | "done" | "stopped" | "failed" | "reverted";

/** One entry of a Turn's "N changes" list. */
export interface TurnChange {
  kind: "text" | "style";
  sectionId: string;
  elementId: string;
  description: string;
}

export interface TurnSender {
  id: string;
  firstName: string;
  lastName: string;
}

export interface Turn {
  id: string;
  status: TurnStatus;
  message: string;
  reply: string;
  changes: TurnChange[];
  followUps: string[];
  error: string;
  usage: { inputTokens: number; outputTokens: number };
  sender: TurnSender | null;
  createdAt: string;
  endedAt: string | null;
}

export interface Conversation {
  id: string | null;
  turns: Turn[];
  hasMore: boolean;
  runningTurn: Turn | null;
}

/** Events a Turn streams: `turn` first, then text and changes, then one `end`. */
export type TurnEvent =
  | { event: "turn"; data: { turn: Turn } }
  | { event: "text"; data: { delta: string } }
  | { event: "change"; data: { change: TurnChange; element: any } }
  | { event: "end"; data: { turn: Turn } };

export interface AssistantState {
  projectId: string | null;
  /** Finished Turns, oldest first. */
  turns: Turn[];
  /** The Turn running now, mine or a teammate's, as far as it has got. */
  runningTurn: Turn | null;
  /** True while my own Turn runs. */
  locked: boolean;
  /** "Alice is using the Assistant…" while someone else's Turn runs. */
  busyMessage: string;
  error: string;
}
