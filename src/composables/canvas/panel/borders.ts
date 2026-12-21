/**
 * Reading and writing an element's Borders: its corner Radius and its Outline.
 *
 * Radius is one `border-radius` value: one length for every corner, or four
 * (top-left, top-right, bottom-right, bottom-left: CSS's order, not the panel's grid).
 *
 * Outline is `border` when every side is the same, or `border-top/right/bottom/left` when
 * the sides differ. Each is "<width>px <style> <colour>".
 */

export type Side = "top" | "right" | "bottom" | "left";
export const SIDES: Side[] = ["top", "right", "bottom", "left"];

export type LineStyle = "solid" | "dashed" | "dotted";
export const LINE_STYLES: LineStyle[] = ["solid", "dashed", "dotted"];

export interface Line {
  width: number;
  style: LineStyle;
  color: string;
}

/** The colour a new outline starts with. */
export const DEFAULT_LINE_COLOR = "#1E1F26FF";

const NO_LINE: Line = { width: 0, style: "solid", color: DEFAULT_LINE_COLOR };

/** Corners in CSS order: top-left, top-right, bottom-right, bottom-left. */
export type Corners = [number, number, number, number];

type Styles = Record<string, string | null | undefined>;

const KEYWORD_WIDTHS: Record<string, number> = { thin: 1, medium: 3, thick: 5 };

/** Splits on spaces, keeping `rgb(1, 2, 3)` in one piece. */
const tokens = (value: string): string[] =>
  value.match(/[^\s(]+(\([^)]*\))?/g) ?? [];

const toHex8 = (color: string): string => {
  const rgb = color.match(
    /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i
  );
  if (rgb) {
    const hex = (n: number) => n.toString(16).padStart(2, "0").toUpperCase();
    const alpha = Math.round((rgb[4] === undefined ? 1 : +rgb[4]) * 255);
    return `#${hex(+rgb[1])}${hex(+rgb[2])}${hex(+rgb[3])}${hex(alpha)}`;
  }
  const short = color.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
  if (short)
    return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}FF`.toUpperCase();
  if (/^#[0-9a-f]{6}$/i.test(color)) return `${color}FF`.toUpperCase();
  return color.toUpperCase();
};

/** "1px solid #E9E9E9" → a Line. `null` when there's no value at all. */
export const parseLine = (value: string | null | undefined): Line | null => {
  if (value === null || value === undefined || value.trim() === "") return null;
  const line: Line = { ...NO_LINE };
  for (const token of tokens(value.trim())) {
    const lower = token.toLowerCase();
    if (lower === "none" || lower === "hidden") line.width = 0;
    else if (lower in KEYWORD_WIDTHS) line.width = KEYWORD_WIDTHS[lower];
    else if (/^-?[\d.]+(px)?$/.test(lower)) line.width = parseFloat(lower);
    else if ((LINE_STYLES as string[]).includes(lower))
      line.style = lower as LineStyle;
    else if (/^(double|groove|ridge|inset|outset)$/.test(lower))
      line.style = "solid";
    else line.color = toHex8(token);
  }
  return line;
};

export const formatLine = (line: Line): string =>
  `${line.width}px ${line.style} ${line.color}`;

const sameLine = (a: Line, b: Line) =>
  a.width === b.width && a.style === b.style && a.color === b.color;

export interface Outline {
  /** True when the sides are set one by one (`border-top` and so on). */
  perSide: boolean;
  sides: Record<Side, Line>;
}

/** What an element's outline is, from its stored styles. */
export const readOutline = (styles: Styles): Outline => {
  const all = parseLine(styles.border) ?? NO_LINE;
  let perSide = false;
  const sides = {} as Record<Side, Line>;
  for (const side of SIDES) {
    const own = parseLine(styles[`border-${side}`]);
    if (own) perSide = true;
    sides[side] = own ?? all;
  }
  return { perSide, sides };
};

/** The one line every side shares, or `null` when they differ. */
export const sharedLine = (outline: Outline): Line | null => {
  const first = outline.sides.top;
  return SIDES.every((side) => sameLine(outline.sides[side], first))
    ? first
    : null;
};

/**
 * The styles to write to give every side `line`: `border`, with any side value removed
 * (an empty value removes a style).
 */
export const writeOutline = (line: Line, styles: Styles): Styles => {
  const writes: Styles = { border: formatLine(line) };
  for (const side of SIDES) {
    if (styles[`border-${side}`]) writes[`border-${side}`] = "";
  }
  return writes;
};

/**
 * The styles to write to give each side its own line. `border` is set to 0 when it draws a
 * line, so it can't show under the sides; a `border:0` reset (images keep one) stays.
 */
export const writeSides = (
  sides: Record<Side, Line>,
  styles: Styles
): Styles => {
  const writes: Styles = {};
  const all = parseLine(styles.border);
  if (all && all.width !== 0) writes.border = "0";
  for (const side of SIDES) writes[`border-${side}`] = formatLine(sides[side]);
  return writes;
};

/** A value in px, or NaN for anything else (%, em), which the panel shows as "–". */
const px = (value: string): number =>
  /^-?[\d.]+(px)?$/i.test(value) ? parseFloat(value) : NaN;

/** "8px" or "12px 8px 8px 8px" → the four corners. */
export const readRadius = (value: string | null | undefined): Corners => {
  // Only the horizontal radii (before a "/") are edited.
  const parts = tokens((value ?? "").split("/")[0].trim()).map(px);
  const a: number = parts[0] ?? 0;
  const b: number = parts[1] ?? a;
  const c: number = parts[2] ?? a;
  const d: number = parts[3] ?? b;
  return [a, b, c, d];
};

export const sameCorners = (corners: Corners): boolean =>
  corners.every((corner) => Object.is(corner, corners[0]));

export const formatRadius = (corners: Corners): string =>
  sameCorners(corners)
    ? `${corners[0]}px`
    : corners.map((corner) => `${corner}px`).join(" ");

/**
 * Whether an element can take Borders: a container (which includes a button's shape) or an
 * image. Text and links can't.
 */
export const canHaveBorders = (element: any): boolean => {
  const tag = element?.tag?.name;
  if (tag === "img") return true;
  return tag === "div" && !(element?.types ?? []).includes("text");
};
