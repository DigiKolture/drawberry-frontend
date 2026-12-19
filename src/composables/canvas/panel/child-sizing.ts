/**
 * Width of a child of a Layout container: Fill, Fit or Fixed (Figma's Fill / Hug / Fixed).
 *
 * Each choice writes one fixed set of styles, so the panel can read it back. Component items
 * size their children in many other ways (`flex: 1 1 280px`, `width: 33%`…); those are read by
 * what they do where possible, and otherwise shown as Custom until the user picks a width.
 */

export type WidthMode = "fill" | "fit" | "fixed";
export type Axis = "row" | "column";

/** Every style a width choice writes. */
export const SIZING_STYLES = [
  "flex",
  "width",
  "max-width",
  "min-width",
  "align-self",
] as const;
export type SizingStyle = (typeof SIZING_STYLES)[number];

export const WIDTH_MODES: WidthMode[] = ["fill", "fit", "fixed"];

/** The styles for a width choice, in a row or a column. */
export const widthStyles = (
  mode: WidthMode,
  axis: Axis,
  px = 0
): Record<SizingStyle, string> => {
  if (mode === "fixed")
    return {
      flex: "0 0 auto",
      width: `${Math.max(1, Math.round(px))}px`,
      // Gives way on a screen too narrow for it rather than overflowing.
      "max-width": "100%",
      "min-width": "0",
      "align-self": "auto",
    };
  if (mode === "fill")
    return axis === "row"
      ? {
          // Grows into the space left in the row; Fill siblings share it equally.
          flex: "1 1 0px",
          width: "auto",
          "max-width": "none",
          "min-width": "0",
          "align-self": "auto",
        }
      : {
          flex: "0 0 auto",
          width: "auto",
          "max-width": "none",
          "min-width": "0",
          "align-self": "stretch",
        };
  return {
    flex: "0 0 auto",
    width: "auto",
    "max-width": "100%",
    "min-width": "0",
    // In a column the parent may stretch its children; Fit opts out.
    "align-self": axis === "column" ? "flex-start" : "auto",
  };
};

/** A child's inline sizing styles, as the Canvas draws them. */
export type SizingInline = Partial<Record<SizingStyle, string>>;

/** What the browser resolved, for values that depend on the parent. */
export interface SizingRendered {
  flexGrow: number;
  alignSelf: string;
  parentAlignItems: string;
}

export interface WidthReading {
  mode: WidthMode | "custom";
  /** For Fixed, the set width; otherwise none. */
  fixedPx: number | null;
  /** The sizing styles as written, for the Custom note. */
  raw: string;
}

const PX = /^(\d+(?:\.\d+)?)px$/;
const NO_CAP = ["", "none", "100%"];

export const rawSizing = (inline: SizingInline) =>
  SIZING_STYLES.filter((k) => inline[k])
    .map((k) => `${k}: ${inline[k]}`)
    .join("; ");

/** Reads a child's width as Fill, Fit, Fixed or Custom. */
export const readWidth = (
  inline: SizingInline,
  rendered: SizingRendered,
  axis: Axis
): WidthReading => {
  const width = (inline.width || "").trim();
  const flex = (inline.flex || "").trim();
  const maxWidth = (inline["max-width"] || "").trim();
  const raw = rawSizing(inline);
  const custom = { mode: "custom" as const, fixedPx: null, raw };

  const widthPx = width.match(PX);
  if (widthPx)
    return NO_CAP.includes(maxWidth)
      ? { mode: "fixed", fixedPx: parseFloat(widthPx[1]), raw }
      : custom;

  // flex: 0 0 240px is a set width along a row.
  const basis = flex.match(/^0 0 (\d+(?:\.\d+)?)px$/);
  if (basis && axis === "row")
    return { mode: "fixed", fixedPx: parseFloat(basis[1]), raw };

  if (width === "100%" && NO_CAP.includes(maxWidth))
    return { mode: "fill", fixedPx: null, raw };
  if (width.endsWith("%") || flex.includes("%") || !NO_CAP.includes(maxWidth))
    return custom;

  if (axis === "row")
    return {
      mode: rendered.flexGrow > 0 ? "fill" : "fit",
      fixedPx: null,
      raw,
    };

  const self = rendered.alignSelf;
  const stretched =
    self === "stretch" ||
    ((self === "auto" || self === "normal" || self === "") &&
      ["normal", "stretch", ""].includes(rendered.parentAlignItems));
  return { mode: stretched ? "fill" : "fit", fixedPx: null, raw };
};

/** The flex parent a child sits in on the Canvas, if any. Its parent can be a non-editable wrapper. */
export const layoutParentOf = (el: HTMLElement | null): HTMLElement | null => {
  const parent = el?.parentElement;
  if (!parent) return null;
  return /flex/.test(getComputedStyle(parent).display) ? parent : null;
};

export const axisOf = (parent: HTMLElement): Axis =>
  getComputedStyle(parent).flexDirection.startsWith("column")
    ? "column"
    : "row";
