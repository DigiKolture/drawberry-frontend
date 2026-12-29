/**
 * Reading and writing a container's Background image (backlog 21).
 *
 * A component can carry its background image in two places:
 * - the CSS style `background-image: url(…)` (every library component does this), or
 * - the old table-cell attribute `background="…"` (older or imported `td` components).
 *
 * The panel reads one URL from either, and always writes the CSS style. A cell that also
 * has the attribute gets the same URL there (or "" when the image is removed or turned
 * off), because the Canvas draws the attribute over the style.
 *
 * Turning the image off keeps its URL in a CSS custom property, so it can be turned back
 * on. Custom properties draw nothing and email clients ignore them.
 */

type Styles = Record<string, string | null | undefined>;

/** Where a turned-off image's URL is kept. */
export const HIDDEN_IMAGE_STYLE = "--background-image-off";

/** The placement a new image starts with, unless the element already sets its own. */
export const DEFAULT_PLACEMENT: Styles = {
  "background-size": "cover",
  "background-position": "center",
  "background-repeat": "no-repeat",
};

/**
 * Whether an element can take a Background: a container or a table cell. Text, links and
 * images can't.
 */
export const canHaveBackground = (element: any): boolean => {
  const tag = element?.tag?.name;
  if (tag === "td") return true;
  return tag === "div" && !(element?.types ?? []).includes("text");
};

/** `url("a.png")` / `url('a.png')` / `url(a.png)` → `a.png`; anything else → "". */
export const urlFromCss = (value: string | null | undefined): string => {
  if (!value) return "";
  const match = value.match(/url\(\s*(['"]?)(.*?)\1\s*\)/i);
  return match ? match[2].trim() : "";
};

/** A URL as a CSS `background-image` value. */
export const cssUrl = (url: string): string =>
  url ? `url('${url.replace(/'/g, "%27")}')` : "";

export interface BackgroundImage {
  /** The image's URL, "" when there is none. */
  url: string;
  /** False when the image is turned off (its URL kept for later). */
  visible: boolean;
}

/**
 * The element's background image: its `background` attribute first (the Canvas draws the
 * attribute over the style when a cell has both), then its style, then a turned-off image's
 * kept URL.
 */
export const readBackgroundImage = (
  styles: Styles,
  attribute?: string | null
): BackgroundImage => {
  if (attribute) return { url: attribute, visible: true };
  const fromStyle = urlFromCss(styles["background-image"]);
  if (fromStyle) return { url: fromStyle, visible: true };
  const hidden = urlFromCss(styles[HIDDEN_IMAGE_STYLE]);
  if (hidden) return { url: hidden, visible: false };
  return { url: "", visible: true };
};

/**
 * The style writes that give the element `image` ("" removes a style). A new image starts
 * with the default placement where the element sets none.
 */
export const writeBackgroundImage = (
  image: BackgroundImage,
  styles: Styles
): Styles => {
  if (!image.url) {
    return {
      "background-image": "",
      ...(styles[HIDDEN_IMAGE_STYLE] ? { [HIDDEN_IMAGE_STYLE]: "" } : {}),
    };
  }
  if (!image.visible) {
    return {
      "background-image": "",
      [HIDDEN_IMAGE_STYLE]: cssUrl(image.url),
    };
  }
  const writes: Styles = { "background-image": cssUrl(image.url) };
  if (styles[HIDDEN_IMAGE_STYLE]) writes[HIDDEN_IMAGE_STYLE] = "";
  for (const [key, value] of Object.entries(DEFAULT_PLACEMENT)) {
    if (!styles[key]) writes[key] = value;
  }
  return writes;
};
