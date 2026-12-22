// A text group fills its column when one of its children is hidden (backlog 09).
//
// A group of texts in a column that doesn't stretch its children, or in a row without
// growing, is only as wide as its longest text, unless it says how wide it is. That's
// fine while the long text shows; hide
// it and the group shrinks to what's left, so its alignment has no room to move anything.
// Hiding a child of such a group makes it Fill on each breakpoint where it hugs by
// accident. A group the user made Fit or Fixed, or that the component sized itself, keeps
// its width, and so do button groups and icon rows, which size to their content on purpose.
//
// No store, no DOM: reads the Section's json (and its markup for what the json doesn't store).

import * as cheerio from "cheerio";

type Json = any[];

const isButton = (id: string | undefined) => /button/i.test(id || "");

/** A style as an element draws it on a breakpoint: stored value first, then its markup. */
export const styleAt = (
  json: Json,
  $: cheerio.CheerioAPI,
  id: string,
  key: string,
  breakpoint: string
): string => {
  const element = json.find((el) => el.id === id);
  const stored = element?.attributes?.style?.value?.[key];
  if (stored !== null && typeof stored === "object") {
    const value = stored[breakpoint] ?? stored.desktop;
    if (value !== undefined && value !== null) return String(value).trim();
  } else if (typeof stored === "string") return stored.trim();
  return ($(`[id="${id}"]`).css(key) || "").trim();
};

const STRETCHES = ["", "normal", "stretch"];
const AUTO = ["", "auto", "normal"];
/** A flex value that neither grows nor sets a basis: CSS's own default, so not a choice. */
const UNSET_FLEX = ["", "initial", "0 1 auto"];

const PACKED_START = ["", "normal", "flex-start", "start", "left"];

export type Axis = "row" | "column";

/**
 * The text group a hidden layer sits in, and the breakpoints on which it hugs by accident,
 * each with the direction of the layout it sits in (Fill is written differently in a row).
 * `layerIds` are the elements the layer is drawn with (see layerElementIds).
 */
export const textGroupToFill = (
  html: string,
  json: Json,
  layerIds: string[],
  breakpoints: string[]
): {
  groupId: string;
  breakpoints: { breakpoint: string; axis: Axis }[];
} | null => {
  if (!html || layerIds.length === 0) return null;
  const $ = cheerio.load(html);
  const inLayer = new Set(layerIds);
  // The layer's outermost element: the one whose parent isn't part of the layer.
  const outer = layerIds
    .map((id) => $(`[id="${id}"]`).first())
    .find((n) => n.length > 0 && !inLayer.has(n.parent().attr("id") || ""));
  if (!outer) return null;

  const group = outer.parent();
  const groupId = group.attr("id");
  if (!groupId || isButton(groupId) || !json.some((el) => el.id === groupId))
    return null;
  const holdsText = group
    .find(".text")
    .toArray()
    .some(
      (t) =>
        !isButton($(t).attr("id")) &&
        !$(t)
          .parentsUntil(group)
          .toArray()
          .some((a) => isButton($(a).attr("id")))
    );
  if (!holdsText) return null;

  const parentId = group.parent().attr("id");
  if (!parentId) return null;

  const hugging: { breakpoint: string; axis: Axis }[] = [];
  for (const bp of breakpoints) {
    const parent = (key: string) => styleAt(json, $, parentId, key, bp);
    const own = (key: string) => styleAt(json, $, groupId, key, bp);
    if (!/flex/.test(parent("display")) || !AUTO.includes(own("width")))
      continue;
    if (parent("flex-direction").startsWith("column")) {
      if (
        !STRETCHES.includes(parent("align-items")) &&
        AUTO.includes(own("align-self"))
      )
        hugging.push({ breakpoint: bp, axis: "column" });
    } else if (
      // Growing only changes nothing in sight when the row packs from its start: in a
      // spread row (logo left, links right) Fill would pull the links over to the logo.
      PACKED_START.includes(parent("justify-content")) &&
      UNSET_FLEX.includes(own("flex")) &&
      ["", "0"].includes(own("flex-grow"))
    )
      hugging.push({ breakpoint: bp, axis: "row" });
  }
  return hugging.length > 0 ? { groupId, breakpoints: hugging } : null;
};
