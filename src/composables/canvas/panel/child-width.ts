import { computed, nextTick, ref, watch } from "vue";
import store from "@/store";
import ObjectId from "bson-objectid";
import { modifiers } from "@/composables/canvas/panel/modifiers";
import {
  canvasElement,
  layoutPreview,
} from "@/composables/canvas/panel/layout-preview";
import {
  axisOf,
  layoutParentOf,
  readWidth,
  SIZING_STYLES,
  SizingInline,
  WidthMode,
  widthStyles,
} from "@/composables/canvas/panel/child-sizing";

export const WIDTH_NAMES: Record<WidthMode, string> = {
  fill: "Fill",
  fit: "Fit",
  fixed: "Fixed",
};

// 16×16 strokes. Fill pushes out to both walls, Fit pulls in to its content, Fixed is a measure.
export const WIDTH_ICONS: Record<WidthMode, string> = {
  fill: "M2 3v10M14 3v10M4.5 8h7M6.25 6.25 4.5 8l1.75 1.75M9.75 6.25 11.5 8l-1.75 1.75",
  fit: "M8 3v10M1.5 8h4.25M14.5 8h-4.25M4 6.25 5.75 8 4 9.75M12 6.25 10.25 8 12 9.75",
  fixed: "M2.5 5v6M13.5 5v6M2.5 8h11",
};

/**
 * The focused element's width inside its Layout container: Fill, Fit or Fixed, per breakpoint.
 * Read off the Canvas, because a child's flex parent can be a non-editable wrapper and
 * component items size children in ways the stored styles alone don't settle.
 */
export const useChildWidth = () => {
  const focusedElement = computed(() => store.getters["canvas/focusedElement"]);
  const focusedIndex = computed(() => store.getters["canvas/focusedIndex"]);
  const breakpoint = computed(() => store.getters["canvas/breakpoint"]);
  const { updateStyle } = modifiers();

  // Bumped once the Canvas has redrawn, so the reading below measures again.
  const drawn = ref(0);
  const remeasure = () => {
    nextTick(() => requestAnimationFrame(() => drawn.value++));
  };
  const storedSizing = computed(() =>
    SIZING_STYLES.map(
      (k) =>
        focusedElement.value?.attributes?.style?.value?.[k]?.[breakpoint.value]
    ).join("|")
  );
  watch(
    [
      () => focusedElement.value?.id,
      breakpoint,
      storedSizing,
      () => layoutPreview.tick,
    ],
    remeasure,
    { immediate: true }
  );

  const el = computed(() => {
    void drawn.value;
    if (focusedIndex.value === null || !focusedElement.value) return null;
    return canvasElement(focusedIndex.value, focusedElement.value.id);
  });

  // Images keep their own size controls in Media.
  // Each reading below also depends on `drawn` itself: when the Canvas restyles the same
  // element in place, `el` doesn't change, and Vue wouldn't recompute them.
  const layout = computed(() => {
    void drawn.value;
    if (!el.value || el.value.tagName === "IMG") return null;
    const parent = layoutParentOf(el.value);
    return parent ? { parent, axis: axisOf(parent) } : null;
  });

  const reading = computed(() => {
    void drawn.value;
    if (!el.value || !layout.value) return null;
    const inline: SizingInline = {};
    for (const k of SIZING_STYLES)
      inline[k] = el.value.style.getPropertyValue(k);
    const cs = getComputedStyle(el.value);
    // jsdom doesn't resolve flex-grow from the shorthand; browsers do.
    const grow = parseFloat(cs.flexGrow);
    return readWidth(
      inline,
      {
        flexGrow: Number.isFinite(grow)
          ? grow
          : parseFloat(inline.flex || "0") || 0,
        alignSelf: cs.alignSelf,
        parentAlignItems: getComputedStyle(layout.value.parent).alignItems,
      },
      layout.value.axis
    );
  });

  const mode = computed(() => reading.value?.mode ?? "fit");
  const modeName = computed(() =>
    mode.value === "custom" ? "Custom" : WIDTH_NAMES[mode.value]
  );
  const inRow = computed(() => layout.value?.axis !== "column");

  const measuredPx = computed(() => {
    void drawn.value;
    return el.value ? Math.round(el.value.getBoundingClientRect().width) : 0;
  });
  // Fixed shows its own number; Fill and Fit show what the Canvas draws.
  const px = computed(() =>
    mode.value === "fixed" && reading.value?.fixedPx
      ? Math.round(reading.value.fixedPx)
      : measuredPx.value
  );

  const menuHint = (option: WidthMode) => {
    if (option === "fill")
      return inRow.value
        ? "Stretch into the space left in the row"
        : "Stretch across the column";
    if (option === "fit") return "Shrink to fit what's inside";
    return "Keep a set width";
  };

  const sentence = computed(() => {
    if (mode.value === "fill")
      return inRow.value
        ? "Stretches to fill the space left in the row. Other Fill items share it equally."
        : "Stretches across the full width of the column.";
    if (mode.value === "fit")
      return "As wide as what's inside it, so it grows and shrinks with its content.";
    if (mode.value === "fixed")
      return `Stays ${
        px.value
      } px wide. On a screen too narrow for it, it shrinks to fit the ${
        inRow.value ? "row" : "column"
      }.`;
    return `Sized in the component as ${reading.value?.raw}. Pick Fill, Fit or Fixed to replace it.`;
  });

  /** Writes a width choice on the breakpoint being edited: one undo step. */
  const apply = (choice: WidthMode, fixedPx = px.value) => {
    if (!layout.value) return;
    const styles = widthStyles(choice, layout.value.axis, fixedPx);
    const group = new ObjectId().toHexString();
    const current = focusedElement.value.attributes.style.value;
    for (const k of SIZING_STYLES) {
      if (current[k]?.[breakpoint.value] === styles[k]) continue;
      updateStyle(k, styles[k], -1, group);
    }
  };

  /** A typed width: a number makes it Fixed; anything else puts the field back. */
  const typed = (event: Event) => {
    const input = event.target as HTMLInputElement;
    const n = parseFloat(input.value);
    if (Number.isFinite(n) && n >= 1) apply("fixed", n);
    else input.value = String(px.value);
  };
  const nudge = (event: KeyboardEvent) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const step = (event.shiftKey ? 10 : 1) * (event.key === "ArrowUp" ? 1 : -1);
    apply("fixed", Math.max(1, px.value + step));
  };

  return {
    focusedElement,
    layout,
    mode,
    modeName,
    px,
    sentence,
    menuHint,
    apply,
    typed,
    nudge,
  };
};
