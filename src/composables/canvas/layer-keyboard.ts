// Keyboard for the Layers tree (WAI-ARIA tree pattern), worked out from the
// rendered rows so it follows whatever is open:
//   ↑ / ↓        previous / next row
//   → / ←        open / close, or go to the first child / the parent
//   Enter, Space select the row
//   Escape       select the parent
// Returns true when the key was handled.

const rowsIn = (tree: HTMLElement) =>
  Array.from(tree.querySelectorAll<HTMLElement>('[role="treeitem"]'));

const levelOf = (row: HTMLElement) => Number(row.getAttribute("aria-level"));

const parentOf = (rows: HTMLElement[], i: number) => {
  const level = levelOf(rows[i]);
  for (let j = i - 1; j >= 0; j--) {
    if (levelOf(rows[j]) < level) return rows[j];
  }
  return null;
};

const moveTo = (row: HTMLElement | null | undefined) => {
  if (!row) return;
  row.focus();
  row.scrollIntoView({ block: "nearest" });
};

export const layerTreeKey = (e: KeyboardEvent, tree: HTMLElement): boolean => {
  const current = (e.target as HTMLElement).closest<HTMLElement>(
    '[role="treeitem"]'
  );
  if (!current) return false;
  const rows = rowsIn(tree);
  const i = rows.indexOf(current);
  const expanded = current.getAttribute("aria-expanded");
  const caret = current.querySelector<HTMLElement>(".layer__row__caret");

  switch (e.key) {
    case "ArrowDown":
      moveTo(rows[i + 1]);
      return true;
    case "ArrowUp":
      moveTo(rows[i - 1]);
      return true;
    case "ArrowRight":
      if (expanded === "false") caret?.click();
      else if (expanded === "true") moveTo(rows[i + 1]);
      return true;
    case "ArrowLeft":
      if (expanded === "true") caret?.click();
      else moveTo(parentOf(rows, i));
      return true;
    case "Enter":
    case " ":
      current.click();
      return true;
    case "Escape": {
      const parent = parentOf(rows, i);
      if (!parent) return false;
      parent.click();
      moveTo(parent);
      return true;
    }
    default:
      return false;
  }
};
