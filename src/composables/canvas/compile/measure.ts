import {
  MeasuredNode,
  MeasuredRole,
  MeasuredStyles,
  MeasuredTree,
} from "./measured-tree";

// Measurement: the thin, browser-bound half of the compile pipeline. It reads the *real*
// rendered geometry of the Canvas (getBoundingClientRect) plus a curated set of computed
// styles, and hands the emitter a plain MeasuredTree. It deliberately holds no layout
// logic of its own — "what does this layout actually do" is answered by the browser, and
// the emitter only transcribes the answer (ADR-0004). Because jsdom has no layout engine,
// this module is exercised by the geometric golden-diff (Seam 2, later), not unit tests;
// the emitter is the unit-tested seam.

/** The DOM id of the container wrapping every rendered component on the Canvas. */
export const CANVAS_ROOT_ID = "canvas-workspace-items-container";

/**
 * Marks editor chrome: focus toolbars, component action bars, drop indicators/skeletons,
 * the trailing drop-target decoy. These live in the same DOM as the design (as siblings or
 * overlays of the components) but are never part of the email. Measurement skips any
 * element carrying this attribute, so the editor is excluded by construction — a new piece
 * of editor UI only has to carry the attribute to stay out of the compile. Without this, a
 * focused component's toolbar was measured as a sibling that overlapped it vertically,
 * bucketed into the same row, and emitted as extra columns that squeezed the component.
 */
export const CANVAS_CHROME_ATTR = "data-canvas-chrome";

const isVisible = (el: Element, style: CSSStyleDeclaration): boolean => {
  if (style.display === "none" || style.visibility === "hidden") return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
};

const readStyles = (style: CSSStyleDeclaration): MeasuredStyles => ({
  backgroundColor: normalizeColor(style.backgroundColor),
  color: style.color || undefined,
  fontFamily: style.fontFamily || undefined,
  fontSize: style.fontSize || undefined,
  fontWeight: style.fontWeight || undefined,
  lineHeight: style.lineHeight || undefined,
  // "normal" is the default; only a real value is worth baking (it moves line breaks).
  letterSpacing:
    style.letterSpacing && style.letterSpacing !== "normal"
      ? style.letterSpacing
      : undefined,
  textAlign: style.textAlign || undefined,
  textDecoration: style.textDecorationLine || undefined,
  borderRadius: normalizeZero(style.borderRadius),
  borderTop: readBorder(
    style.borderTopWidth,
    style.borderTopStyle,
    style.borderTopColor
  ),
  borderRight: readBorder(
    style.borderRightWidth,
    style.borderRightStyle,
    style.borderRightColor
  ),
  borderBottom: readBorder(
    style.borderBottomWidth,
    style.borderBottomStyle,
    style.borderBottomColor
  ),
  borderLeft: readBorder(
    style.borderLeftWidth,
    style.borderLeftStyle,
    style.borderLeftColor
  ),
  paddingTop: normalizeZero(style.paddingTop),
  paddingRight: normalizeZero(style.paddingRight),
  paddingBottom: normalizeZero(style.paddingBottom),
  paddingLeft: normalizeZero(style.paddingLeft),
  // A container's background image, with the properties that place it. Read only when an
  // image is actually set so the emitter never bakes "none".
  ...(style.backgroundImage && style.backgroundImage !== "none"
    ? {
        backgroundImage: style.backgroundImage,
        backgroundSize: style.backgroundSize || undefined,
        backgroundPosition: style.backgroundPosition || undefined,
        backgroundRepeat: style.backgroundRepeat || undefined,
      }
    : {}),
});

/** Drop fully-transparent backgrounds so the emitter doesn't bake a meaningless colour. */
const normalizeColor = (value: string): string | undefined => {
  if (!value || value === "transparent" || value === "rgba(0, 0, 0, 0)") {
    return undefined;
  }
  return value;
};

const normalizeZero = (value: string): string | undefined =>
  !value || value === "0px" ? undefined : value;

/** "1px solid rgb(…)" for a side with a visible border, else undefined. */
const readBorder = (
  width: string,
  borderStyle: string,
  color: string
): string | undefined =>
  width &&
  width !== "0px" &&
  borderStyle &&
  borderStyle !== "none" &&
  borderStyle !== "hidden"
    ? `${width} ${borderStyle} ${color}`
    : undefined;

/** A line break inside text, not a child of its own. */
const isLineBreak = (el: Element): boolean => el.tagName.toLowerCase() === "br";
// Inline text formatting that survives the compile (backlog 26). A text element can hold
// line breaks (`<br>`) and inline phrasing (`<strong>`, `<em>`, `<a>`, …). Counting any child
// element as a reason to treat the text as a container made measurement recurse, measure
// nothing and drop the whole text. These helpers live here, not in their own module, because
// the golden-diff harness loads measure.ts without a bundler: it must have no runtime imports.

/** Inline phrasing tags a text element may contain and still be emitted as one text leaf. */
export const INLINE_TAGS = new Set([
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "a",
  "span",
  "sup",
  "sub",
]);

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

/**
 * True when the element has element children and every descendant element is an inline
 * phrasing tag: a text with line breaks or inline formatting, not a layout container.
 *
 * An inline child with its own id is an editable element in its own right (a link element
 * inside a paragraph). When it is all the paragraph holds, keep measuring it on its own as
 * before; only when the paragraph also has its own text (which the container path would
 * drop) is it folded into the text, keeping its id.
 */
export const isInlineFormattedText = (el: Element): boolean => {
  const descendants = Array.from(el.querySelectorAll("*"));
  if (descendants.length === 0) return false;
  if (
    !descendants.every((child) => INLINE_TAGS.has(child.tagName.toLowerCase()))
  )
    return false;
  if (!descendants.some((child) => child.id)) return true;
  return Array.from(el.childNodes).some(
    (child) => child.nodeType === TEXT_NODE && (child.textContent || "").trim()
  );
};

const escapeText = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const escapeAttr = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

/** Only real links survive; `javascript:` and other schemes are dropped. */
const safeHref = (href: string | null): string | undefined => {
  if (!href) return undefined;
  const trimmed = href.trim();
  return /^(https?:|mailto:|tel:|#|\/)/i.test(trimmed) ? trimmed : undefined;
};

/**
 * Serialise an element's content as sanitised inline HTML: text is escaped, allowed tags
 * are kept with no attributes but their id (links keep a safe `href`), anything else is unwrapped to its
 * text. `styleFor` may add an inline style to a kept tag (measurement uses it to bake a
 * link's measured colour, since email clients otherwise paint links blue and underlined).
 * Whitespace at the ends is trimmed to match the plain-text path.
 */
export const sanitizeInlineHtml = (
  el: Element,
  styleFor?: (child: Element) => string | undefined
): string => {
  const walk = (parent: Node): string =>
    Array.from(parent.childNodes)
      .map((child) => {
        if (child.nodeType === TEXT_NODE)
          return escapeText(child.textContent || "");
        if (child.nodeType !== ELEMENT_NODE) return "";
        const element = child as Element;
        const tag = element.tagName.toLowerCase();
        if (!INLINE_TAGS.has(tag)) return walk(element);
        if (tag === "br") return "<br />";
        const attrs: string[] = [];
        if (element.id) attrs.push(`id="${escapeAttr(element.id)}"`);
        if (tag === "a") {
          const href = safeHref(element.getAttribute("href"));
          if (href) attrs.push(`href="${escapeAttr(href)}"`);
        }
        const style = styleFor?.(element);
        if (style) attrs.push(`style="${escapeAttr(style)}"`);
        const open = attrs.length ? `<${tag} ${attrs.join(" ")}>` : `<${tag}>`;
        return `${open}${walk(element)}</${tag}>`;
      })
      .join("");
  return walk(el)
    .replace(/^(\s|<br \/>)+/, "")
    .replace(/(\s|<br \/>)+$/, "");
};

const hasElementChildren = (el: Element): boolean =>
  Array.from(el.children).some((child) => child.nodeType === 1);

/**
 * The words of a text leaf as they read: runs of whitespace collapsed (as the Canvas renders
 * them) and each <br> kept as a newline, so the emitter can put the break back.
 */
const leafText = (el: Element): string => {
  let text = "";
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3)
        text += (child.nodeValue || "").replace(/\s+/g, " ");
      else if (child.nodeType === 1 && isLineBreak(child as Element))
        text += "\n";
      else walk(child);
    }
  };
  walk(el);
  return text
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
};

/**
 * The link that makes an element a button: the element itself when it is a link, or a
 * single wrapped link whose label is the wrapper's only content. In the catalog a button is
 * a `<div>` carrying the background/radius/padding around one `<a>` label (not an image),
 * so the coloured wrapper — not the transparent `<a>` — is what to detect.
 */
const buttonLink = (el: Element): Element | null => {
  if (el.tagName.toLowerCase() === "a") return el;
  const anchors = el.querySelectorAll("a");
  if (anchors.length !== 1) return null;
  const anchor = anchors[0];
  if (anchor.querySelector("img")) return null; // an image link, not a text button
  return (el.textContent || "").trim() === (anchor.textContent || "").trim()
    ? anchor
    : null;
};

/** Classify a rendered element for emission from its tag and measured styles. */
const roleOf = (el: Element, style: CSSStyleDeclaration): MeasuredRole => {
  const tag = el.tagName.toLowerCase();
  if (tag === "img") return "image";
  // A solid background wrapped around a single link is a button — its measured
  // dimensions/colour/radius drive the bulletproof VML button. A bare link stays text
  // (below) so it keeps its href.
  if (normalizeColor(style.backgroundColor) && buttonLink(el)) return "button";
  // Line breaks and inline phrasing (<br>, <strong>, <a>, …) inside a text keep it a text.
  // Recursing into them as a container measured nothing and dropped the whole text.
  if (hasElementChildren(el) && !isInlineFormattedText(el)) return "container";
  // A childless element with no text is a visual block (divider, colour bar, spacer): keep
  // its measured height + background rather than collapsing it to an empty text node.
  return (el.textContent || "").trim() === "" ? "box" : "text";
};

const measureElement = (
  el: Element,
  rootLeft: number,
  rootTop: number
): MeasuredNode | null => {
  // Editor chrome is never part of the design (see CANVAS_CHROME_ATTR).
  if (el.hasAttribute(CANVAS_CHROME_ATTR)) return null;
  const style = window.getComputedStyle(el);
  // "Keeps its space": invisible, but still holding its room on the Canvas. It becomes an
  // empty, transparent block of that size, so everything around it stays put in the email.
  if (style.display !== "none" && style.visibility === "hidden") {
    const box = el.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return null;
    return {
      id: el.id || "",
      role: "box",
      rect: {
        x: box.left - rootLeft,
        y: box.top - rootTop,
        width: box.width,
        height: box.height,
      },
      styles: {},
      children: [],
    };
  }
  if (!isVisible(el, style)) return null;

  const rect = el.getBoundingClientRect();
  const role = roleOf(el, style);
  const node: MeasuredNode = {
    id: el.id || "",
    role,
    rect: {
      x: rect.left - rootLeft,
      y: rect.top - rootTop,
      width: rect.width,
      height: rect.height,
    },
    styles: readStyles(style),
    children: [],
  };

  if (role === "image") {
    node.src = el.getAttribute("src") || "";
    node.alt = el.getAttribute("alt") || "";
    // The file's own ratio, so the emitter can tell a proportionally-sized image (safe to
    // scale with height:auto on a narrow phone) from one the design stretches on purpose.
    const img = el as HTMLImageElement;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      node.naturalRatio = img.naturalHeight / img.naturalWidth;
    }
  } else if (role === "button") {
    const link = buttonLink(el) as Element;
    node.href = link.getAttribute("href") || "";
    node.text = leafText(el);
    // The wrapper carries the button's box + background/radius/padding (already read into
    // node.styles); the inner link carries the label's colour/font. Pull those from the
    // link so the button text renders as designed.
    // Stretched: wider than the label plus the button's own padding and border.
    const range = document.createRange();
    range.selectNodeContents(link);
    const label = range.getBoundingClientRect().width;
    const px = (v: string) => parseFloat(v) || 0;
    const outer = (s: CSSStyleDeclaration) =>
      px(s.paddingLeft) +
      px(s.paddingRight) +
      px(s.borderLeftWidth) +
      px(s.borderRightWidth);
    const linkOuter = link !== el ? outer(window.getComputedStyle(link)) : 0;
    if (label > 0 && rect.width > label + outer(style) + linkOuter + 2) {
      node.stretched = true;
      // Where the label's words sit inside the button: hugging a side, or in the middle.
      const words = range.getBoundingClientRect();
      const before = words.left - rect.left;
      const after = rect.right - words.right;
      if (Math.abs(before - after) > 4)
        node.labelAlign = before < after ? "left" : "right";
    }
    if (link !== el) {
      const linkStyle = window.getComputedStyle(link);
      node.styles.color = linkStyle.color || node.styles.color;
      node.styles.fontFamily = linkStyle.fontFamily || node.styles.fontFamily;
      node.styles.fontSize = linkStyle.fontSize || node.styles.fontSize;
      node.styles.fontWeight = linkStyle.fontWeight || node.styles.fontWeight;
      // The label's line-height sets the button's height (padding + line box); the wrapper's
      // own is "normal", which came out 3px short.
      node.styles.lineHeight = linkStyle.lineHeight || node.styles.lineHeight;
      node.styles.letterSpacing =
        linkStyle.letterSpacing && linkStyle.letterSpacing !== "normal"
          ? linkStyle.letterSpacing
          : node.styles.letterSpacing;
    }
  } else if (role === "text") {
    node.text = leafText(el);
    if (hasElementChildren(el)) {
      node.html = sanitizeInlineHtml(el, (child) => {
        // Email clients paint links blue and underlined: bake the Canvas's own look.
        if (child.tagName.toLowerCase() !== "a") return undefined;
        const linkStyle = window.getComputedStyle(child);
        return [
          linkStyle.color ? `color: ${linkStyle.color};` : "",
          `text-decoration: ${linkStyle.textDecorationLine || "none"};`,
        ]
          .filter(Boolean)
          .join(" ");
      });
    }
    // A bare link leaf keeps its href so the emitter renders it as an anchor.
    if (el.tagName.toLowerCase() === "a") {
      node.href = el.getAttribute("href") || "";
    }
  } else if (role === "box") {
    // Nothing to read beyond the rect + background already captured — it's a bare block.
  } else {
    for (const child of Array.from(el.children)) {
      const measured = measureElement(child, rootLeft, rootTop);
      if (measured) node.children.push(measured);
    }
    // A container whose children are all hidden still takes its room on the Canvas: a
    // Section's background and padding around a hidden logo, a wrapper holding a hidden
    // item's place. It becomes a bare block of that size and look; dropping it lost the
    // whole Section from the email.
    if (node.children.length === 0) {
      node.role = "box";
      return node;
    }
    // A LINKED wrapper (an <a> around a label + icon, e.g. an outlined "See more" pill) keeps
    // its href so the emitter can wrap its table in the link; it was silently unclickable.
    if (el.tagName.toLowerCase() === "a") {
      node.href = el.getAttribute("href") || "";
    }
  }

  return node;
};

/** Measure a root element (its id'd descendants) into a MeasuredTree. */
const measureRoot = (rootEl: HTMLElement): MeasuredTree | null => {
  const rootRect = rootEl.getBoundingClientRect();
  const children: MeasuredNode[] = [];
  for (const child of Array.from(rootEl.children)) {
    const measured = measureElement(child, rootRect.left, rootRect.top);
    if (measured) children.push(measured);
  }
  if (children.length === 0) return null;

  const root: MeasuredNode = {
    id: CANVAS_ROOT_ID,
    role: "root",
    rect: { x: 0, y: 0, width: rootRect.width, height: rootRect.height },
    styles: {},
    children,
  };
  return { contentWidth: Math.round(rootRect.width), root };
};

/**
 * Measure the rendered Canvas into a MeasuredTree (desktop / content width). Returns null
 * when the Canvas isn't mounted (e.g. compile requested off-Canvas) — callers treat that as
 * "can't compile now" and skip uploading, which the backend reads as "needs recompile".
 */
export const measureCanvas = (
  doc: Document = document
): MeasuredTree | null => {
  const rootEl = doc.getElementById(CANVAS_ROOT_ID);
  return rootEl ? measureRoot(rootEl) : null;
};
