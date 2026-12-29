// Desktop and mobile values of a style (backlog 13).
//
// Mobile follows desktop until it's changed on mobile. A style is stored per view as
// `{ desktop, mobile }`; a missing mobile value means "the same as desktop", so a desktop
// edit reaches mobile too, unless mobile was given its own value.
//
// Only layout, spacing, sizes, text sizing and weight can differ on mobile. Everything else
// (colours, borders, corners, images and fonts) is one value for both views: it's stored on
// desktop only, and an edit made on mobile changes desktop too.
//
// No store, no DOM: used by the panel and every writer, by undo, and when a project loads.

import { CanvasBreakpoints } from "@/store/modules/canvas/types";

const { DESKTOP, MOBILE } = CanvasBreakpoints;

/** Styles that can have their own value on mobile. */
export const STYLES_THAT_CAN_DIFFER = new Set([
  // Layout
  "flex-direction",
  "flex-wrap",
  "justify-content",
  "align-items",
  "align-self",
  "gap",
  // Width and height (Fill / Fit / Fixed)
  "flex",
  "flex-grow",
  "flex-shrink",
  "flex-basis",
  "width",
  "max-width",
  "min-width",
  "height",
  "max-height",
  "min-height",
  // Spacing
  "padding",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  // Text sizing, weight and alignment
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "text-align",
]);

export const canDiffer = (style: string): boolean =>
  STYLES_THAT_CAN_DIFFER.has(style);

export type ViewStyle = Partial<Record<CanvasBreakpoints, any>>;

const isEntry = (stored: unknown): stored is ViewStyle =>
  stored !== null && typeof stored === "object";

/**
 * A stored style's value on a view. Mobile without its own value reads desktop's. Some
 * styles are stored as one plain value for every view (the corner radius and shadow card
 * layouts set). A style the element doesn't store reads as undefined.
 */
export const readViewStyle = (stored: unknown, view: string): any => {
  if (stored === null || stored === undefined) return undefined;
  if (!isEntry(stored)) return stored;
  if (view === MOBILE && stored[MOBILE] !== undefined) return stored[MOBILE];
  return stored[DESKTOP];
};

/** Whether mobile has its own value for this style. */
export const mobileHasOwn = (stored: unknown): boolean =>
  isEntry(stored) && stored[MOBILE] !== undefined;

/**
 * One stored value changing, for undo. `null` is "no value of its own" on mobile (it
 * follows desktop again).
 */
export interface ViewStyleChange {
  view: CanvasBreakpoints;
  previous: any;
  next: any;
}

const stored = (entry: ViewStyle, view: CanvasBreakpoints) =>
  entry[view] === undefined ? null : entry[view];

const put = (entry: ViewStyle, view: CanvasBreakpoints, value: any) => {
  if (view === MOBILE && (value === null || value === undefined))
    delete entry[MOBILE];
  else entry[view] = value;
};

/**
 * Writes a style edited on `view` into its stored `{ desktop, mobile }` and returns what
 * changed. On desktop it writes desktop; mobile follows unless it has its own value. On
 * mobile, a style that can differ gets its own mobile value (none, if it's desktop's
 * value); any other style is written to desktop, and a mobile value left from before is
 * dropped.
 */
export const writeViewStyle = (
  entry: ViewStyle,
  style: string,
  value: any,
  view: string
): ViewStyleChange[] => {
  const wanted: [CanvasBreakpoints, any][] = [];
  if (!canDiffer(style)) wanted.push([DESKTOP, value], [MOBILE, null]);
  else if (view === MOBILE)
    wanted.push([MOBILE, value === entry[DESKTOP] ? null : value]);
  else wanted.push([DESKTOP, value]);

  const changes: ViewStyleChange[] = [];
  for (const [v, next] of wanted) {
    const previous = stored(entry, v);
    if (previous === next) continue;
    put(entry, v, next);
    changes.push({ view: v, previous, next });
  }
  return changes;
};

/** Puts one view's stored value back (undo and redo): `null` on mobile follows desktop. */
export const putViewStyle = (
  entry: ViewStyle,
  view: CanvasBreakpoints,
  value: any
): void => put(entry, view, value);

/**
 * Applies one undo entry's value (undo or redo) to a stored style. An entry recorded on a
 * view puts that view's value back; null on mobile follows desktop again. An entry saved
 * before mobile followed desktop (no view, or a style that can't differ recorded on either
 * view) was written to both views: it becomes desktop's, which mobile follows.
 *
 * `scoped` is only known inside the session that recorded the entry (saves drop it).
 */
export const undoViewStyle = (
  entry: ViewStyle,
  style: string,
  action: { breakpoint?: string; scoped?: boolean },
  value: any
): void => {
  const bothViews =
    !action.breakpoint ||
    (!canDiffer(style) &&
      !action.scoped &&
      !(action.breakpoint === MOBILE && value === null));
  if (bothViews) {
    put(entry, DESKTOP, value);
    put(entry, MOBILE, null);
  } else put(entry, action.breakpoint as CanvasBreakpoints, value);
};

/**
 * Brings an element's stored styles to the model above, without changing how anything
 * looks: a mobile value equal to desktop's is dropped, so it follows desktop again, and a
 * style that can't differ keeps only its desktop value. Returns whether anything changed.
 *
 * A style that can't differ but is stored for mobile only (nothing on desktop) keeps it.
 */
export const tidyViewStyles = (element: any): boolean => {
  const styles = element?.attributes?.style?.value;
  if (!styles || typeof styles !== "object") return false;
  let changed = false;
  for (const [style, entry] of Object.entries(styles)) {
    if (!isEntry(entry) || entry[MOBILE] === undefined) continue;
    const desktop = entry[DESKTOP];
    const follows =
      entry[MOBILE] === desktop ||
      (!canDiffer(style) && desktop !== undefined && desktop !== null);
    if (!follows) continue;
    delete entry[MOBILE];
    changed = true;
  }
  return changed;
};

/** tidyViewStyles over a Section's elements, in place. Returns the same array. */
export const tidyJson = <T extends any[]>(json: T): T => {
  (json || []).forEach((element) => tidyViewStyles(element));
  return json;
};
