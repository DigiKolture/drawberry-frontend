// How a Layout container's Container settings map onto the alignment grid and the
// Packed / Space between toggle.
//
// The grid is visual: a square is a (row, column) position on the Canvas. In a side-by-side
// container the columns run along the main axis (justify-content) and the rows across it
// (align-items); in a stacked container it's the other way round.

export type FlexDirection = "row" | "column";
export type AxisPosition = "start" | "center" | "end";
export type GridRow = "top" | "middle" | "bottom";
export type GridColumn = "left" | "center" | "right";

export const GRID_ROWS: GridRow[] = ["top", "middle", "bottom"];
export const GRID_COLUMNS: GridColumn[] = ["left", "center", "right"];

export const SPACE_BETWEEN = "space-between";

const POSITION_VALUES: Record<AxisPosition, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
};

const toPosition = (value: string): AxisPosition | null => {
  if (["flex-start", "start", "left", "top", "normal"].includes(value))
    return "start";
  if (value === "center") return "center";
  if (["flex-end", "end", "right", "bottom"].includes(value)) return "end";
  return null;
};

const rowPosition = (row: GridRow): AxisPosition =>
  row === "top" ? "start" : row === "middle" ? "center" : "end";

const columnPosition = (column: GridColumn): AxisPosition =>
  column === "left" ? "start" : column === "center" ? "center" : "end";

const squareAxes = (
  direction: FlexDirection,
  row: GridRow,
  column: GridColumn
) =>
  direction === "column"
    ? { main: rowPosition(row), cross: columnPosition(column) }
    : { main: columnPosition(column), cross: rowPosition(row) };

export interface Alignment {
  justifyContent: string;
  alignItems: string;
}

export const directionOf = (flexDirection: string): FlexDirection =>
  flexDirection?.startsWith("column") ? "column" : "row";

/** The flex-direction for a picked direction, keeping a stored reverse (eCommerce 4 puts
 *  its image on the right with `row-reverse`), so flipping and flipping back changes nothing. */
export const withDirection = (stored: string, picked: FlexDirection) =>
  stored?.endsWith("-reverse") ? `${picked}-reverse` : picked;

/** True when a flex-wrap value lets items flow onto more lines. */
export const isWrapping = (flexWrap: string | null | undefined) =>
  !!flexWrap && flexWrap.startsWith("wrap");

/** How a flex container aligns items when it doesn't say: CSS's "normal" stretches them. */
export const alignItemsOf = (stored: string) =>
  !stored || stored === "normal" ? "stretch" : stored;

export const isSpread = (alignment: Alignment) =>
  alignment.justifyContent === SPACE_BETWEEN;

/** True when the container's items sit in this square (a whole line when spread). */
export const isSquareLit = (
  direction: FlexDirection,
  alignment: Alignment,
  row: GridRow,
  column: GridColumn
) => {
  const { main, cross } = squareAxes(direction, row, column);
  if (toPosition(alignment.alignItems) !== cross) return false;
  if (isSpread(alignment)) return true;
  return toPosition(alignment.justifyContent) === main;
};

/** The alignment after clicking a square. Spread items stay spread. */
export const alignToSquare = (
  direction: FlexDirection,
  alignment: Alignment,
  row: GridRow,
  column: GridColumn
): Alignment => {
  const { main, cross } = squareAxes(direction, row, column);
  return {
    justifyContent: isSpread(alignment) ? SPACE_BETWEEN : POSITION_VALUES[main],
    alignItems: POSITION_VALUES[cross],
  };
};

/** Packed: the items sit together at a grid position (not spread, not a custom value). */
export const isPacked = (alignment: Alignment) =>
  toPosition(alignment.justifyContent) !== null;

/** True when the element arranges its children as a Layout container on this breakpoint.
 *  An inline-flex element (a button, a logo link) counts when it holds two or more parts,
 *  such as a "See more" label and its arrow; one label alone has nothing to arrange. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const isLayoutContainer = (element: any, breakpoint: string) => {
  const display = element?.attributes?.style?.value?.display?.[breakpoint];
  if (display === "flex") return true;
  return (
    display === "inline-flex" &&
    Object.keys(element?.children ?? {}).length >= 2
  );
};

/**
 * What the alignment grid can't show, as one short sentence; null when the grid shows it.
 * Spread (space-between) and the nine squares are shown by the grid itself.
 */
export const alignmentNote = (
  alignment: Alignment,
  direction: FlexDirection
): string | null => {
  const justify = alignment.justifyContent;
  const align = alignment.alignItems;
  const odd = !isSpread(alignment) && !toPosition(justify);
  const oddAlign = !toPosition(align);
  if (odd && oddAlign)
    return "Spaced and aligned in a way the grid can't show.";
  if (odd) {
    if (justify === "space-around") return "Equal space around each item.";
    if (justify === "space-evenly")
      return "Equal space between and around items.";
    return "Spaced in a way the grid can't show.";
  }
  if (oddAlign) {
    if (align === "stretch")
      return direction === "column"
        ? "Items stretch across the full width."
        : "Items stretch to the same height.";
    if (align === "baseline") return "Items line up along their text.";
    return "Aligned in a way the grid can't show.";
  }
  return null;
};
