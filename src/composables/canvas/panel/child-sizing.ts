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
  /** The sizing styles as written, for a tooltip on the Custom note. */
  raw: string;
  /** For Custom, what the component's sizing does, in plain words. */
  note: string;
}

const PX = /^(\d+(?:\.\d+)?)px$/;
const NO_CAP = ["", "none", "100%"];

export const rawSizing = (inline: SizingInline) =>
  SIZING_STYLES.filter((k) => inline[k])
    .map((k) => `${k}: ${inline[k]}`)
    .join("; ");

const PERCENT = /^(\d+(?:\.\d+)?)%$/;

/** "half", "a third of"… for a share of the container, or "40% of". */
const shareOf = (percent: number): string => {
  const near = (n: number) => Math.abs(percent - n) < 0.5;
  if (near(50)) return "half";
  if (near(100 / 3)) return "a third of";
  if (near(200 / 3)) return "two thirds of";
  if (near(25)) return "a quarter of";
  if (near(75)) return "three quarters of";
  if (near(20)) return "a fifth of";
  return `${+percent.toFixed(1)}% of`;
};

/** A cap as words: "640 px" or "half its container". */
const capWords = (maxWidth: string): string | null => {
  const px = maxWidth.match(PX);
  if (px) return `${+parseFloat(px[1]).toFixed(1)} px`;
  const pc = maxWidth.match(PERCENT);
  if (pc) return `${shareOf(parseFloat(pc[1]))} the width`;
  return null;
};

/**
 * What a component's own sizing does, as one short sentence for the Custom case:
 * "Set by the component to a third of the width."
 */
export const customWidthNote = (inline: SizingInline): string => {
  const width = (inline.width || "").trim();
  const maxWidth = (inline["max-width"] || "").trim();
  const flexParts = (inline.flex || "").trim().split(/\s+/).filter(Boolean);
  const basis = flexParts.length === 3 ? flexParts[2] : "";
  const grows = parseFloat(flexParts[0] || "0") > 0;
  const cap = NO_CAP.includes(maxWidth) ? null : capWords(maxWidth);

  const share = basis.match(PERCENT) || width.match(PERCENT);
  if (share)
    return `Set by the component to ${shareOf(
      parseFloat(share[1])
    )} the width.`;

  const widthPx = width.match(PX);
  if (widthPx && cap)
    return `Set by the component to ${+parseFloat(widthPx[1]).toFixed(
      1
    )} px, at most ${cap}.`;

  if (cap)
    return grows
      ? `Grows with the space, up to ${cap}.`
      : `Set by the component to at most ${cap}.`;

  return "Set by the component.";
};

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
  const custom = {
    mode: "custom" as const,
    fixedPx: null,
    raw,
    note: customWidthNote(inline),
  };

  const widthPx = width.match(PX);
  if (widthPx)
    return NO_CAP.includes(maxWidth)
      ? { mode: "fixed", fixedPx: parseFloat(widthPx[1]), raw, note: "" }
      : custom;

  // flex: 0 0 240px is a set width along a row.
  const basis = flex.match(/^0 0 (\d+(?:\.\d+)?)px$/);
  if (basis && axis === "row")
    return { mode: "fixed", fixedPx: parseFloat(basis[1]), raw, note: "" };

  if (width === "100%" && NO_CAP.includes(maxWidth))
    return { mode: "fill", fixedPx: null, raw, note: "" };
  if (width.endsWith("%") || flex.includes("%") || !NO_CAP.includes(maxWidth))
    return custom;

  if (axis === "row")
    return {
      mode: rendered.flexGrow > 0 ? "fill" : "fit",
      fixedPx: null,
      raw,
      note: "",
    };

  const self = rendered.alignSelf;
  const stretched =
    self === "stretch" ||
    ((self === "auto" || self === "normal" || self === "") &&
      ["normal", "stretch", ""].includes(rendered.parentAlignItems));
  return { mode: stretched ? "fill" : "fit", fixedPx: null, raw, note: "" };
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
