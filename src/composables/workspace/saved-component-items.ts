import { SavedComponentItem } from "@/store/modules/workspace/types";

// Saved component items (see CONTEXT.md) in the Add component drawer, where they sit in a
// "★ Saved" entry below the library Categories and insert like library Component items.

/** The drawer's id for the ★ Saved entry, in place of a library Category's id. */
export const SAVED_CATEGORY_ID = "saved";

interface Category {
  id: string;
  name: string;
  items?: { id: string }[];
}

/** A Saved component item shaped like a library Component item, ready to insert. */
export const toComponentItem = (saved: SavedComponentItem) => ({
  ...saved,
  _id: saved.id,
  component: saved.category,
  componentItemHistory: null,
  saved: true,
});

/** "Saved by you", "Saved by Mara Jensen", or "" when nobody is recorded. */
export const savedByLabel = (
  saved: Pick<SavedComponentItem, "savedBy">,
  currentUserId: string | null | undefined
): string => {
  const by = saved.savedBy;
  if (!by) return "";
  if (currentUserId && by.id === currentUserId) return "Saved by you";
  const name = `${by.firstName} ${by.lastName}`.trim();
  return name ? `Saved by ${name}` : "";
};

/**
 * The Category a Section is filed under: its library Component item's, or the one it was
 * saved under when it came from a Saved component item. Falls back to the first Category.
 */
export const sectionCategory = (
  componentItemId: string,
  categories: Category[],
  savedComponentItems: SavedComponentItem[]
): string => {
  const library = categories.find((category) =>
    (category.items || []).some((item) => item.id === componentItemId)
  );
  if (library) return library.id;
  const saved = savedComponentItems.find((item) => item.id === componentItemId);
  if (saved && categories.some((category) => category.id === saved.category))
    return saved.category;
  return categories[0]?.id ?? "";
};
