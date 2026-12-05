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

/** True when the element arranges its children as a Layout container on this breakpoint. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const isLayoutContainer = (element: any, breakpoint: string) =>
  element?.attributes?.style?.value?.display?.[breakpoint] === "flex";

/** "property: value" for each stored value the controls can't represent. */
export const customValues = (alignment: Alignment): string[] => {
  const custom: string[] = [];
  if (!isSpread(alignment) && !toPosition(alignment.justifyContent))
    custom.push(`justify-content: ${alignment.justifyContent}`);
  if (!toPosition(alignment.alignItems))
    custom.push(`align-items: ${alignment.alignItems}`);
  return custom;
};
