// The Assistant's Conversation and Turns, as the backend sends them (see CONTEXT.md).

export type TurnStatus = "running" | "done" | "stopped" | "failed" | "reverted";

/** What a change did: to an element, a Section, or the email as a whole. */
export type TurnChangeKind =
  | "text"
  | "style"
  | "attribute"
  | "element-duplicate"
  | "element-move"
  | "element-visibility"
  | "section-insert"
  // Only in older Turns: the Assistant used to write Sections from scratch.
  | "section-write"
  | "section-remove"
  | "section-move"
  | "section-duplicate"
  | "project-style"
  | "subject-line"
  | "preview-text";

/** The credit a placed stock photo needs, as its provider requires. */
export interface StockAttribution {
  provider: string;
  photographer: string;
  photographerUrl: string;
  sourceUrl: string;
  /** "Photo by … on …". */
  text: string;
}

/** One entry of a Turn's "N changes" list. */
export interface TurnChange {
  kind: TurnChangeKind;
  /** The Section it changed ("" for a change to the email as a whole). */
  sectionId: string;
  /** The element it changed ("" for a Section- or project-level change). */
  elementId: string;
  description: string;
  /** The stock photos it placed: the credit each needs. */
  attributions?: StockAttribution[];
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

/**
 * What a Turn may change (CONTEXT.md: Scope): a Section, an element, or a gap between
 * Sections (insert there). Null means the whole design. `label` names it on the chip.
 */
export type Scope =
  | { type: "section"; sectionId: string; label: string }
  | { type: "element"; sectionId: string; elementId: string; label: string }
  | { type: "gap"; position: number; label: string };

export type QuickActionKind = "shorten" | "longer" | "tone" | "translate";

/** A preset Turn on one selected text (CONTEXT.md: Quick action). */
export interface QuickAction {
  kind: QuickActionKind;
  /** The tone ("playful"…) or language ("French"…); null for shorten and longer. */
  option: string | null;
}

/**
 * An image attached to a Turn (CONTEXT.md: Attachment): an Asset to place in the email
 * ("In email"), or a Reference to take inspiration from, never placed.
 */
export type AttachmentRole = "asset" | "reference";

export interface Attachment {
  url: string;
  role: AttachmentRole;
}

/**
 * A Brand kit change the Assistant proposed (CONTEXT.md: Brand kit). Nothing changes until
 * someone picks "Update Brand kit" (the kit, and this email where it used the old value)
 * or "Just this email" (this design only).
 */
export interface BrandKitProposal {
  id: string;
  part: "color" | "font" | "logo" | "tone";
  /** The kit colour it changes or adds (colour only). */
  name?: string;
  /** Which kit font (font only). */
  role?: "heading" | "body";
  /** The kit's value when proposed: "" (or []) when it had none. */
  before: string | string[];
  after: string | string[];
  /** "Just this email" can apply it. */
  thisEmail: boolean;
  status: "pending" | "brand-kit" | "this-email";
}

/** Where a confirmed proposal goes. */
export type ProposalTarget = "brand-kit" | "this-email";

/** What sending a message takes: the message (or a Quick action), a Scope and images. */
export interface SendRequest {
  message?: string;
  scope?: Scope | null;
  quickAction?: QuickAction;
  attachments?: Attachment[];
}

export interface Turn {
  id: string;
  status: TurnStatus;
  message: string;
  scope: Scope | null;
  quickAction: QuickAction | null;
  attachments: Attachment[];
  reply: string;
  changes: TurnChange[];
  followUps: string[];
  proposals: BrandKitProposal[];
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
  /** The AI model the Assistant runs on: "Sonnet 5.6". */
  model: string;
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
  | { event: "proposal"; data: { proposal: BrandKitProposal } }
  | { event: "end"; data: { turn: Turn } };

export interface AssistantState {
  projectId: string | null;
  /** The Conversation has been read since the project opened. */
  loaded: boolean;
  /** The AI model the Assistant runs on, once the Conversation has been read. */
  model: string;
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
  /**
   * The gap chosen with "✦ Insert here", by the Section above it (null: the top). A
   * selected Section or element is the canvas's own focus, so it isn't kept here.
   */
  gap: { after: string | null } | null;
  /** "Ask…" opened the drawer: its composer should take the focus. */
  focusComposer: boolean;
}
