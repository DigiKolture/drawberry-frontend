// A text group fills its column when one of its children is hidden (backlog 09).
//
// A group of texts in a column that doesn't stretch its children is only as wide as its
// longest text, unless it says how wide it is. That's fine while the long text shows; hide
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

/**
 * The text group a hidden layer sits in, and the breakpoints on which it hugs by accident.
 * `layerIds` are the elements the layer is drawn with (see layerElementIds).
 */
export const textGroupToFill = (
  html: string,
  json: Json,
  layerIds: string[],
  breakpoints: string[]
): { groupId: string; breakpoints: string[] } | null => {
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

  const hugging = breakpoints.filter((bp) => {
    const parent = (key: string) => styleAt(json, $, parentId, key, bp);
    const own = (key: string) => styleAt(json, $, groupId, key, bp);
    return (
      /flex/.test(parent("display")) &&
      parent("flex-direction").startsWith("column") &&
      !STRETCHES.includes(parent("align-items")) &&
      AUTO.includes(own("align-self")) &&
      AUTO.includes(own("width"))
    );
  });
  return hugging.length > 0 ? { groupId, breakpoints: hugging } : null;
};
