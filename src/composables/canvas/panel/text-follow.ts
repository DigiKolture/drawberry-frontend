// Text lines follow their column's alignment (backlog 09).
//
// The alignment grid moves a column's items; a full-width paragraph has nowhere to move,
// so centring its column changed nothing on the Canvas. Now a text in the column takes the
// matching text alignment when the column's alignment changes, as long as it was following
// the column before: left in a left column, centred in a centred one. Going back to left
// puts it back. A text the user aligned differently (right in a left column) keeps its own.
//
// Only a vertical column's items, one level deep: a group inside the column has its own
// grid. Per breakpoint, like the grid itself.
//
// No store, no DOM: the panel reads the alignments and writes the changes.

import * as cheerio from "cheerio";

export type TextAlign = "left" | "center" | "right" | "justify";

/** The text alignment that matches a column's align-items. */
export const textAlignFor = (alignItems: string): TextAlign => {
  if (alignItems === "center") return "center";
  if (["flex-end", "end", "right"].includes(alignItems)) return "right";
  return "left";
};

/** A text-align value as one of the four the panel shows ("start" reads as left). */
export const normalTextAlign = (value: string): TextAlign => {
  const v = (value || "").trim();
  if (v === "center") return "center";
  if (v === "right" || v === "end") return "right";
  if (v === "justify") return "justify";
  return "left";
};

/** True when a text with this alignment follows a column aligned this way. */
export const followsColumn = (textAlign: string, alignItems: string) =>
  normalTextAlign(textAlign) === textAlignFor(alignItems);

const isButton = (id: string | undefined) => /button/i.test(id || "");

/**
 * The texts that are a column's items: a text child, or the one text inside a link or
 * wrapper child. Groups, buttons and images are left alone.
 */
export const columnTexts = (html: string, columnId: string): string[] => {
  if (!html) return [];
  const $ = cheerio.load(html);
  const column = $(`[id="${columnId}"]`).first();
  const ids: string[] = [];
  column.children().each((_, node) => {
    const child = $(node);
    const id = child.attr("id");
    if (isButton(id)) return;
    if (child.hasClass("text")) {
      if (id) ids.push(id);
      return;
    }
    const texts = child.find(".text");
    const editables = child.find(".editable");
    // A link around one text: the text is the only editable inside it.
    if (texts.length === 1 && editables.length === 1) {
      const textId = texts.first().attr("id");
      if (textId && !isButton(textId)) ids.push(textId);
    }
  });
  return ids;
};
