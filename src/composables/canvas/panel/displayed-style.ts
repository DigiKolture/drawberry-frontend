/**
 * What a field shows when the element stores nothing for it (backlog 22, decision 5): the
 * value the element is drawn with on the Canvas, in the same form the field stores. Reading
 * it never stores anything; the first edit does.
 */

/** The parts of a computed style this needs. */
export type DrawnStyle = Pick<CSSStyleDeclaration, "getPropertyValue">;

const hex2 = (n: number) =>
  Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();

/** `rgb(29, 30, 32)` / `rgba(0, 0, 0, 0.5)` → `#1D1E20FF` / `#00000080`. */
export const rgbToHex8 = (value: string): string | undefined => {
  const m = value.match(/rgba?\(([^)]+)\)/i);
  if (!m) return undefined;
  const parts = m[1]
    .split(/[\s,/]+/)
    .filter(Boolean)
    .map(parseFloat);
  if (parts.length < 3 || parts.some((p) => Number.isNaN(p))) return undefined;
  const [r, g, b, a = 1] = parts;
  return `#${hex2(r)}${hex2(g)}${hex2(b)}${hex2(a * 255)}`;
};

const ALIGN: Record<string, string> = {
  start: "left",
  left: "left",
  "-webkit-left": "left",
  center: "center",
  "-webkit-center": "center",
  end: "right",
  right: "right",
  "-webkit-right": "right",
  justify: "left",
};

const sides = (style: DrawnStyle, property: string) =>
  ["top", "right", "bottom", "left"]
    .map((side) => style.getPropertyValue(`${property}-${side}`) || "0px")
    .join(" ");

/** The drawn value of `property`, as the field would store it; undefined if unknown. */
export const displayedStyle = (
  style: DrawnStyle | null | undefined,
  property: string
): string | undefined => {
  if (!style) return undefined;
  switch (property) {
    case "color":
    case "background-color":
      return rgbToHex8(style.getPropertyValue(property));
    case "text-align":
      return ALIGN[style.getPropertyValue("text-align")] ?? "left";
    case "letter-spacing": {
      const v = style.getPropertyValue("letter-spacing");
      return !v || v === "normal" ? "0px" : v;
    }
    case "line-height": {
      const v = style.getPropertyValue("line-height");
      if (v && v !== "normal") return v;
      // Browsers draw "normal" at about 1.2 times the font size.
      const size = parseFloat(style.getPropertyValue("font-size"));
      return Number.isFinite(size) ? `${Math.round(size * 1.2)}px` : undefined;
    }
    case "padding":
      return sides(style, "padding");
    default: {
      const v = style.getPropertyValue(property);
      return v === "" ? undefined : v;
    }
  }
};
