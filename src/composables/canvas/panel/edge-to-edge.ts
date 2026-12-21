/**
 * Edge to edge: an image fills its Section's width by dropping the padding of the wrapper
 * around it.
 *
 * Only images the Component library marks with the `edge-to-edge` class get the switch. The
 * wrapper is the image's linked child (`parent=` in the library markup).
 *
 * On: the wrapper's padding is 0 on desktop and mobile, the image's corners are square, and an
 * image narrower than its wrapper (75%, 50%) is 100% wide.
 * Off: each of those goes back to the Section's default (the library version it was made from).
 */
import { styleValueAt } from "@/composables/canvas/modifiers/style-value";
import { CanvasBreakpoints } from "@/store/modules/canvas/types";

export const EDGE_TO_EDGE = "edge-to-edge";

const BREAKPOINTS = Object.values(CanvasBreakpoints) as string[];
const WIDTH_STYLES = ["width", "max-width"];

type Element = {
  id: string;
  tag?: { name?: string };
  types?: string[];
  children?: string[];
  attributes?: { style?: { value?: Record<string, unknown> } };
};

/** One style to write. A breakpoint means that breakpoint only; none means every one. */
export interface EdgeWrite {
  target: "image" | "wrapper";
  style: string;
  value: string;
  breakpoint?: string;
}

const at = (element: Element | undefined, style: string, bp: string) =>
  styleValueAt(element?.attributes?.style?.value?.[style], bp);

export const canGoEdgeToEdge = (element: Element | null | undefined) =>
  element?.tag?.name === "img" &&
  (element.types ?? []).includes(EDGE_TO_EDGE) &&
  (element.children ?? []).length > 0;

/** "0", "0px 0 0px" → true. Anything with a side above 0 → false. */
export const isZeroPadding = (value: string | undefined) => {
  const sides = (value ?? "").trim().split(/\s+/).filter(Boolean);
  return sides.length > 0 && sides.every((side) => parseFloat(side) === 0);
};

/** The switch is on when the wrapper has no padding on any breakpoint. */
export const isEdgeToEdge = (wrapper: Element | undefined) =>
  !!wrapper &&
  BREAKPOINTS.every((bp) => isZeroPadding(at(wrapper, "padding", bp)));

/** "75%", "50%": a width set in percent, below 100%. */
const isNarrowPercent = (value: string | undefined) =>
  /^\s*[\d.]+%\s*$/.test(value ?? "") && parseFloat(value as string) < 100;

/** What to write to turn the switch on. Values already right are left out. */
export const switchOnWrites = (image: Element, wrapper: Element) => {
  const writes: EdgeWrite[] = [];
  for (const bp of BREAKPOINTS) {
    if (!isZeroPadding(at(wrapper, "padding", bp)))
      writes.push({
        target: "wrapper",
        style: "padding",
        value: "0",
        breakpoint: bp,
      });
  }
  if (parseFloat(at(image, "border-radius", BREAKPOINTS[0]) ?? "0") !== 0)
    writes.push({ target: "image", style: "border-radius", value: "0px" });
  for (const style of WIDTH_STYLES) {
    for (const bp of BREAKPOINTS) {
      if (isNarrowPercent(at(image, style, bp)))
        writes.push({ target: "image", style, value: "100%", breakpoint: bp });
    }
  }
  return writes;
};

/**
 * What to write to turn the switch off: the defaults' padding, corners and narrow widths.
 * Values already right are left out.
 */
export const switchOffWrites = (
  image: Element,
  wrapper: Element,
  defaults: { image?: Element; wrapper?: Element }
) => {
  const writes: EdgeWrite[] = [];
  for (const bp of BREAKPOINTS) {
    const padding = at(defaults.wrapper, "padding", bp);
    if (padding !== undefined && padding !== at(wrapper, "padding", bp))
      writes.push({
        target: "wrapper",
        style: "padding",
        value: padding,
        breakpoint: bp,
      });
  }
  if (defaults.image) {
    // No default radius means the component has square corners: "" removes the style.
    const radius = at(defaults.image, "border-radius", BREAKPOINTS[0]) ?? "";
    if (radius !== (at(image, "border-radius", BREAKPOINTS[0]) ?? ""))
      writes.push({ target: "image", style: "border-radius", value: radius });
  }
  for (const style of WIDTH_STYLES) {
    for (const bp of BREAKPOINTS) {
      const width = at(defaults.image, style, bp);
      if (isNarrowPercent(width) && width !== at(image, style, bp))
        writes.push({
          target: "image",
          style,
          value: width as string,
          breakpoint: bp,
        });
    }
  }
  return writes;
};

/** A duplicated element's library id: "x_image_dup_9awf" → "x_image". */
export const libraryId = (id: string) => id.split("_dup_")[0];

/** The element in the Section's default (the library version it was made from). */
export const defaultElement = (
  section: { defaultJson?: Element[] } | undefined,
  id: string | undefined
) =>
  id === undefined
    ? undefined
    : section?.defaultJson?.find((element) => element.id === libraryId(id));
