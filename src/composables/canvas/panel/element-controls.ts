/**
 * The element controls standard (backlog 22): which Spacing and Typography controls an
 * element gets, from what kind of element it is, never from what its component happens to
 * store. A field with nothing stored shows what the element looks like now, and the first
 * edit stores it (see displayed-style).
 *
 * Selecting an element selects its group: the lead (the element clicked into) and the
 * members tied to it (a button's label, an image's link). Each control goes to the one
 * element of the group it belongs on:
 *
 * - Spacing goes to the lead: inner and outer. A Section's first element gets inner only
 *   (the space between Sections belongs to the email body, backlog 17). An image's Spacing
 *   is the space around it: its wrapper's padding, all four sides, when it has one (a box
 *   around it first, else its link), the same padding Edge to edge sets to 0. An image
 *   without a wrapper gets the space above and below it (its margins).
 * - Typography (font, colour, size, weight, line height, letter spacing) goes to each
 *   element that holds text.
 * - Alignment goes to the block that lines the text up: a text block, or a button's label.
 *   Not a link in a row of links, which lines up with its row.
 *
 * Background, Borders, Width, Display, Link and Image have their own rules
 * (background-image, borders, child-sizing, layer-visibility; Link and Image follow the
 * href and src every link and image stores). Shadow stays where a component already has
 * one: Gmail and Outlook don't draw it.
 */

export interface Spacing {
  inner: boolean;
  outer: boolean;
}

export interface ElementControls {
  /** null: no Spacing control on this element. */
  spacing: Spacing | null;
  /** This element's Spacing is the space around the group's image. */
  aroundImage?: boolean;
  typography: boolean;
  align: boolean;
}

const NONE: ElementControls = {
  spacing: null,
  typography: false,
  align: false,
};

const tagOf = (element: any): string => element?.tag?.name ?? "";

const isText = (element: any): boolean =>
  (element?.types ?? []).includes("text");

/** Holds its own words, as opposed to a text block that only wraps a link. */
export const holdsText = (element: any): boolean =>
  element?.textContent !== null && element?.textContent !== undefined;

const INLINE_TAGS = new Set(["a", "span"]);

/** The element an image sits in, whose padding is the space around it: a box, else a link. */
const imageWrapper = (members: any[]): any =>
  members.find((m) => tagOf(m) === "div" && !isText(m)) ??
  members.find((m) => tagOf(m) === "a" && !isText(m));

/** The lead is a button: a shape (not text, not an image) around a text label. */
const isButton = (lead: any, members: any[]): boolean =>
  !!lead &&
  !isText(lead) &&
  tagOf(lead) !== "img" &&
  members.some((m) => isText(m) && holdsText(m));

/**
 * The controls for the lead and for each member, in the members' order.
 * `isSectionRoot`: the lead is its Section's first element.
 */
export const groupControls = (
  lead: any,
  members: any[] = [],
  isSectionRoot = false
): { lead: ElementControls; members: ElementControls[] } => {
  if (!lead) return { lead: NONE, members: members.map(() => NONE) };

  const image = tagOf(lead) === "img";
  const button = isButton(lead, members);
  const leadIsBlockText = isText(lead) && !INLINE_TAGS.has(tagOf(lead));
  const wrapper = image ? imageWrapper(members) : undefined;

  const leadControls: ElementControls = {
    spacing: wrapper
      ? null
      : image
      ? { inner: false, outer: true }
      : { inner: true, outer: !isSectionRoot },
    aroundImage: image && !wrapper,
    typography: isText(lead) && holdsText(lead),
    align: leadIsBlockText,
  };

  const memberControls = members.map((member) => {
    if (!member) return NONE;
    const words = isText(member) && holdsText(member);
    if (member === wrapper)
      return {
        spacing: { inner: true, outer: false },
        aroundImage: true,
        typography: false,
        align: false,
      };
    return {
      spacing: null,
      typography: words,
      // A button lines up its label; a text block lines up its own words.
      align: words && button,
    };
  });

  return { lead: leadControls, members: memberControls };
};
