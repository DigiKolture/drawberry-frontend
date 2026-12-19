import { HistoryActionTypes } from "@/store/modules/history/types";

export interface CurrentHoverElementType {
  id: string | null;
  componentIndex: number | null;
}

export interface ProjectStyle {
  layout: string;
  backgroundColor: string;
  fontFamily: string;
  buttonColor: string;
  backgroundImage: string;
  previewText: string;
}

export interface UpdatedComponent {
  projectComponentItemId: string;
  json: any[];
}

export interface CanvasState {
  navigatedFromPreview: boolean;
  llmPrompt: string;
  breakpoint: CanvasBreakpoints;
  focusedElement: object | null;
  focusedParentElement: object | null;
  focusedChildrenElements: any[];
  focusedIndex: number | null;
  currentHoverElement: CurrentHoverElementType;
  sidebarNavContent: string | null;
  sidebarDock: boolean;
  workspaceComponents: any[];
  hasWorkspaceComponent: boolean;
  saveStatus: CanvasSaveStatus;
  loadState: CanvasLoadingState;
  updatedComponents: UpdatedComponent[];
  scrollIntervalsIds: number[];
  googleFonts: any[];
  fontWeights: number[];
  generalStyle: ProjectStyle;
  style: ProjectStyle;
  dropLoading: boolean;
  savedColors: string[];
}

export enum CanvasEditableTypes {
  STYLE = "style",
  ATTRIBUTE = "attribute",
  CONTENT = "content",
}

export const ActionToEditableTypeMap = {
  [HistoryActionTypes.COMPONENT_STYLE]: CanvasEditableTypes.STYLE,
  [HistoryActionTypes.COMPONENT_ATTRIBUTE]: CanvasEditableTypes.ATTRIBUTE,
  [HistoryActionTypes.COMPONENT_CONTENT]: CanvasEditableTypes.CONTENT,
};

export enum CanvasSaveStatus {
  SAVED = "saved",
  UPDATED = "updated",
  OFFLINE = "offline",
  PAUSED = "paused",
}

export enum CanvasLoadingState {
  UNINITIALIZED = "uninitialized",
  IN_PROGRESS = "in_progress",
  SUCCESS = "success",
  FAILED = "failed",
}

export enum CanvasSaveStatusDescriptions {
  SAVED = "Changes saved",
  UPDATED = "Saving changes",
  OFFLINE = "offline",
  PAUSED = "Saving paused",
}

export enum CanvasBreakpoints {
  DESKTOP = "desktop",
  MOBILE = "mobile",
}

/**
 * Styles that can differ between breakpoints: editing one changes only the breakpoint being
 * edited. Every other style is kept the same on all breakpoints.
 */
export const BREAKPOINT_SCOPED_STYLES = new Set([
  "gap",
  "padding",
  "margin-bottom",
  "margin-top",
  "flex-direction",
  "flex-wrap",
  "justify-content",
  "align-items",
  // A Layout container child's width (Fill / Fit / Fixed).
  "flex",
  "width",
  "max-width",
  "min-width",
  "align-self",
  "font-size",
  "line-height",
  "letter-spacing",
  "font-weight",
]);
