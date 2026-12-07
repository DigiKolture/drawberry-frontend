// The Assistant's Conversation and Turns, as the backend sends them (see CONTEXT.md).

export type TurnStatus = "running" | "done" | "stopped" | "failed" | "reverted";

/** What a change did: to an element, a Section, or the email as a whole. */
export type TurnChangeKind =
  | "text"
  | "style"
  | "attribute"
  | "element-duplicate"
  | "element-move"
  | "section-insert"
  | "section-write"
  | "section-remove"
  | "section-move"
  | "section-duplicate"
  | "project-style"
  | "subject-line"
  | "preview-text";

/** One entry of a Turn's "N changes" list. */
export interface TurnChange {
  kind: TurnChangeKind;
  /** The Section it changed ("" for a change to the email as a whole). */
  sectionId: string;
  /** The element it changed ("" for a Section- or project-level change). */
  elementId: string;
  description: string;
}

/** What one applied change streams: the change, and what the Canvas needs to show it. */
export interface TurnChangeData {
  change: TurnChange;
  /** An element-level change: the element as it now is. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  element?: any;
  /** Sections added or changed, as the project reads back. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sections?: any[];
  /** The Sections' ids in order, when that changed (a removed one is left out). */
  order?: string[];
  /** The project style, when it changed. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  style?: any;
  subjectLine?: string;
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

/** Where a running Turn is: "Adding the CTA · 3 of 5", and the Section it's writing. */
export interface TurnProgress {
  label: string;
  step: number | null;
  steps: number | null;
  sectionId: string | null;
}

export interface Conversation {
  id: string | null;
  turns: Turn[];
  hasMore: boolean;
  runningTurn: Turn | null;
}

/** What reverting a Turn would put back and drop (ADR-0007). */
export interface RevertPreview {
  turnId: string;
  /** The design as it was before the Turn, shaped like the project reads back. */
  design: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    components: any[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    style: any;
    subjectLine: string;
  };
  drops: {
    laterTurns: number;
    laterTurnIds: string[];
    /** Someone edited the design by hand since the Turn started. */
    manualEdits: boolean;
  };
}

/** Events a Turn streams: `turn` first, then text, progress and changes, then one `end`. */
export type TurnEvent =
  | { event: "turn"; data: { turn: Turn } }
  | { event: "text"; data: { delta: string } }
  | { event: "progress"; data: { progress: TurnProgress } }
  | { event: "change"; data: TurnChangeData }
  | { event: "end"; data: { turn: Turn } };

export interface AssistantState {
  projectId: string | null;
  /** The Conversation has been read since the project opened. */
  loaded: boolean;
  /** Finished Turns, oldest first. */
  turns: Turn[];
  /** The Turn running now, mine or a teammate's, as far as it has got. */
  runningTurn: Turn | null;
  /** True while my own Turn runs. */
  locked: boolean;
  /** How far along my running Turn is, once it has said. */
  progress: TurnProgress | null;
  /** Stop was pressed and hasn't been answered yet. */
  stopping: boolean;
  /** "Alice is using the Assistant…" while someone else's Turn runs. */
  busyMessage: string;
  error: string;
  /** Previewing the design before a Turn: the Canvas shows it, read-only. */
  preview: RevertPreview | null;
  /** The previewed Revert was confirmed and hasn't finished yet. */
  reverting: boolean;
  /** My Turn that just ended, with nothing edited since: Cmd+Z reverts it. */
  undoableTurnId: string | null;
}
