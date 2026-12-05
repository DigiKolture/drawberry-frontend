// PROTOTYPE — throwaway. Three variants of the Flex layout group in the Layout tab,
// switchable via `?variant=A|B|C` on the existing canvas route.
// State is an in-memory stub seeded from the focused element; nothing is written to the
// store, history or the database.
import { computed, reactive, watch } from "vue";
import store from "@/store";

export type Axis = "start" | "center" | "end";
export type Direction = "row" | "column";
export type Distribution = "packed" | "space-between";

export interface FlexStub {
  direction: Direction;
  gap: number;
  justify: string; // raw CSS justify-content
  align: string; // raw CSS align-items
}

const toAxis = (v: string): Axis | null => {
  if (["flex-start", "start", "left", "top", "normal"].includes(v))
    return "start";
  if (v === "center") return "center";
  if (["flex-end", "end", "right", "bottom"].includes(v)) return "end";
  return null;
};
const fromAxis = (a: Axis) =>
  a === "start" ? "flex-start" : a === "end" ? "flex-end" : "center";

const parseGap = (v: string | undefined) => {
  const n = parseFloat(v || "0");
  return Number.isFinite(n) ? n : 0;
};

export function flexPrototypeState() {
  const focusedElement = computed(() => store.getters["canvas/focusedElement"]);
  const breakpoint = computed(() => store.getters["canvas/breakpoint"]);

  const read = (prop: string): string =>
    focusedElement.value?.attributes?.style?.value?.[prop]?.[
      breakpoint.value
    ] ?? "";

  const state = reactive<FlexStub>({
    direction: "row",
    gap: 0,
    justify: "flex-start",
    align: "stretch",
  });

  const seed = () => {
    state.direction = read("flex-direction").startsWith("column")
      ? "column"
      : "row";
    state.gap = parseGap(read("gap"));
    state.justify = read("justify-content") || "flex-start";
    state.align = read("align-items") || "stretch";
  };

  watch(() => [focusedElement.value?.id, breakpoint.value], seed, {
    immediate: true,
  });

  const isFlex = computed(() => read("display") === "flex");

  const distribution = computed<Distribution>(() =>
    state.justify === "space-between" ? "space-between" : "packed"
  );

  const mainAxis = computed(() => toAxis(state.justify));
  const crossAxis = computed(() => toAxis(state.align));

  /** Values the grid can't show, e.g. "align-items: stretch". */
  const customValues = computed(() => {
    const out: string[] = [];
    if (distribution.value === "packed" && !mainAxis.value)
      out.push(`justify-content: ${state.justify}`);
    if (!crossAxis.value) out.push(`align-items: ${state.align}`);
    return out;
  });

  /**
   * Grid cell (col = horizontal position, row = vertical position) is visual. In a row
   * layout, horizontal is the main axis; in a column layout, vertical is.
   */
  const cellToAxes = (col: Axis, row: Axis) =>
    state.direction === "row"
      ? { main: col, cross: row }
      : { main: row, cross: col };

  const isCellActive = (col: Axis, row: Axis) => {
    const { main, cross } = cellToAxes(col, row);
    if (crossAxis.value !== cross) return false;
    if (distribution.value === "space-between") return true; // whole line lights up
    return mainAxis.value === main;
  };

  const pickCell = (col: Axis, row: Axis) => {
    const { main, cross } = cellToAxes(col, row);
    state.align = fromAxis(cross);
    if (distribution.value === "packed") state.justify = fromAxis(main);
  };

  const setDistribution = (d: Distribution) => {
    if (d === "space-between") state.justify = "space-between";
    else state.justify = fromAxis(mainAxis.value ?? "start");
  };

  const setDirection = (d: Direction) => {
    state.direction = d;
  };
  const toggleDirection = () =>
    setDirection(state.direction === "row" ? "column" : "row");

  const setGap = (v: string | number) => {
    const n = Math.max(0, Math.round(Number(v) || 0));
    state.gap = n;
  };

  const cssLine = computed(
    () =>
      `flex-direction: ${state.direction}; gap: ${state.gap}px; justify-content: ${state.justify}; align-items: ${state.align};`
  );

  return {
    state,
    isFlex,
    breakpoint,
    distribution,
    customValues,
    isCellActive,
    pickCell,
    setDistribution,
    setGap,
    setDirection,
    toggleDirection,
    cssLine,
    axes: ["start", "center", "end"] as Axis[],
  };
}
