<template>
  <PanelStyle
    v-if="isLayoutContainer"
    modifier="flex-layout"
    title="Flex layout"
    breakpoint-scoped
  >
    <div class="flex__layout__style">
      <BaseSegmentedControl
        :model-value="directionChoice"
        :options="directionOptions"
        label="Direction"
        size="small"
        @update:model-value="setDirection"
      />
      <div class="flex__layout__columns">
        <div class="flex__layout__column">
          <div
            class="flex__layout__grid"
            :class="[currentDirection, { spread }]"
            role="group"
            aria-label="Alignment"
            @mouseleave="endAlignPreview"
          >
            <template v-for="row in rows" :key="row">
              <button
                v-for="column in columns"
                :key="row + column"
                type="button"
                class="flex__layout__square"
                :aria-label="`Align ${row} ${column}`"
                :aria-pressed="isLit(row, column) ? 'true' : 'false'"
                :class="{ active: isLit(row, column) }"
                @mouseenter="previewAlign(row, column)"
                @click="alignTo(row, column)"
              >
                <span
                  class="flex__layout__bars"
                  :class="`cross-${crossOf(row, column)}`"
                >
                  <i /><i /><i />
                </span>
              </button>
            </template>
          </div>
        </div>
        <div class="flex__layout__column flex__layout__column--fill">
          <div
            ref="gapField"
            class="flex__layout__gap"
            :class="{ auto: spread, dragging: !!dragging }"
            @mouseenter="hoveringGap = true"
            @mouseleave="hoveringGap = false"
          >
            <span
              v-tooltip="spread ? 'Auto gap' : 'Gap'"
              class="flex__layout__gap__handle"
              @pointerdown="startDrag"
              @pointermove="moveDrag"
              @pointerup="endDrag"
              @pointercancel="endDrag"
            >
              <svg
                class="flex__layout__gap__icon"
                :class="currentDirection"
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <!-- Two items, and the space between them measured by an arrow. -->
                <rect x="1" y="2" width="2" height="12" rx="1" />
                <rect x="13" y="2" width="2" height="12" rx="1" />
                <path
                  d="M5 8h6M6.75 6.25 5 8l1.75 1.75M9.25 6.25 11 8l-1.75 1.75"
                />
              </svg>
            </span>
            <span class="flex__layout__gap__value">
              <input
                type="text"
                inputmode="numeric"
                aria-label="Gap"
                class="canvas__input__number"
                :value="gapText"
                :style="{ width: `${gapText.length + 1}ch` }"
                @focus="focusedGap = true"
                @blur="focusedGap = false"
                @change="changeGap"
                @keydown="nudgeGap"
              />
              <span v-if="!spread" class="flex__layout__unit">PX</span>
            </span>
            <button
              type="button"
              v-tooltip="'Gap options'"
              class="flex__layout__gap__toggle"
              aria-label="Gap options"
              :aria-expanded="menuOpen ? 'true' : 'false'"
              @click="menuOpen = !menuOpen"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M4.5 6.5 8 10l3.5-3.5" />
              </svg>
            </button>
            <div v-show="menuOpen" class="flex__layout__menu" role="menu">
              <button
                type="button"
                role="menuitemradio"
                aria-label="Fixed gap"
                :aria-checked="spread ? 'false' : 'true'"
                @click="chooseAuto(false)"
              >
                <span>Fixed</span>
                <small>{{ gapPx }} px between items</small>
              </button>
              <button
                type="button"
                role="menuitemradio"
                aria-label="Auto gap"
                :aria-checked="spread ? 'true' : 'false'"
                @click="chooseAuto(true)"
              >
                <span>Auto</span>
                <small>Spread items edge to edge</small>
              </button>
            </div>
          </div>
          <!-- A container that is also a child: its own width, under its children's gap. -->
          <WidthField v-if="childLayout" caption />
        </div>
      </div>
      <!-- One note at most. The grid's comes first: with no square lit, it's the more
           confusing control; the Width field already says Custom. -->
      <p v-if="alignmentHint" class="flex__layout__note">{{ alignmentHint }}</p>
      <p
        v-else-if="childLayout && childSentence"
        class="width__says"
        :title="childSentenceDetail"
      >
        {{ childSentence }}
      </p>
    </div>
  </PanelStyle>
</template>
<script lang="ts">
import {
  computed,
  defineComponent,
  onBeforeUnmount,
  ref,
  watch,
  watchEffect,
} from "vue";
import store from "@/store";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import BaseSegmentedControl from "@/components/canvas/panel/BaseSegmentedControl.vue";
import ObjectId from "bson-objectid";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";
import { modifiers } from "@/composables/canvas/panel/modifiers";
import {
  GRID_COLUMNS,
  GRID_ROWS,
  GridColumn,
  GridRow,
  alignToSquare,
  alignmentNote,
  SPACE_BETWEEN,
  directionOf,
  isLayoutContainer as isLayoutContainerOn,
  alignItemsOf,
  withDirection,
  isWrapping,
  isPacked,
  isSpread,
  isSquareLit,
} from "@/composables/canvas/panel/flex-layout";
import {
  canvasElement,
  clearStylePreview,
  layoutPreview,
  previewStyles,
} from "@/composables/canvas/panel/layout-preview";
import { vTooltip } from "@/composables/tooltip";
import WidthField from "@/components/canvas/panel/styles/layout/WidthField.vue";
import { useChildWidth } from "@/composables/canvas/panel/child-width";
import {
  columnTexts,
  followsColumn,
  textAlignFor,
} from "@/composables/canvas/panel/text-follow";
import { writeElementStyle } from "@/composables/canvas/elements/style-writer";

const DIRECTION_OPTIONS = [
  {
    value: "column",
    label: "Vertical",
    path: "M8 2.5v11M4 9.5l4 4 4-4",
    disabled: false,
  },
  {
    value: "row",
    label: "Horizontal",
    path: "M2.5 8h11M9.5 4l4 4-4 4",
    disabled: false,
  },
  {
    value: "wrap",
    label: "Wrap",
    path: "M2.5 4.5h8a3 3 0 0 1 0 6h-7M5.5 8 3 10.5 5.5 13",
    disabled: false,
  },
];

const POSITION: Record<string, "start" | "center" | "end"> = {
  top: "start",
  left: "start",
  middle: "center",
  center: "center",
  bottom: "end",
  right: "end",
};

export default defineComponent({
  name: "FlexLayoutStyle",
  directives: { tooltip: vTooltip },
  components: { WidthField, PanelStyle, BaseSegmentedControl },
  setup() {
    const focusedElement = computed(
      () => store.getters["canvas/focusedElement"]
    );
    const focusedIndex = computed(() => store.getters["canvas/focusedIndex"]);
    const breakpoint = computed(() => store.getters["canvas/breakpoint"]);

    const isLayoutContainer = computed(() =>
      isLayoutContainerOn(focusedElement.value, breakpoint.value)
    );

    const { updateStyle } = modifiers();
    const { modifier: direction } = modifiersUpdater({}, "flex-direction");
    // A container that doesn't store a direction renders CSS's initial value, horizontal.
    const currentDirection = computed(() => directionOf(direction.value));

    const { modifier: flexWrap } = modifiersUpdater({}, "flex-wrap");
    // Sections made before flex-wrap was stored still wrap from their markup, so when
    // nothing is stored, read what the Canvas draws.
    const wraps = computed(() => {
      if (flexWrap.value) return isWrapping(flexWrap.value);
      if (focusedIndex.value === null || !focusedElement.value) return false;
      const el = canvasElement(focusedIndex.value, focusedElement.value.id);
      return !!el && isWrapping(getComputedStyle(el).flexWrap);
    });

    // Wrap is a horizontal row whose items flow onto the next line.
    const directionChoice = computed(() =>
      wraps.value && currentDirection.value === "row"
        ? "wrap"
        : currentDirection.value
    );

    /** Vertical, Horizontal or Wrap. Direction and wrap change together: one undo step. */
    const setDirection = (picked: "row" | "column" | "wrap") => {
      if (picked === directionChoice.value) return;
      const group = new ObjectId().toHexString();
      const nextDirection = withDirection(
        direction.value,
        picked === "column" ? "column" : "row"
      );
      if (nextDirection !== (direction.value || "row"))
        updateStyle("flex-direction", nextDirection, -1, group);
      if (picked === "wrap") updateStyle("flex-wrap", "wrap", -1, group);
      else if (wraps.value) updateStyle("flex-wrap", "nowrap", -1, group);
    };

    const { modifier: gap } = modifiersUpdater({}, "gap");

    // A gap is stored as "<n>px"; anything unparseable (missing, "normal") reads as 0.
    const gapPx = computed(() => {
      const n = parseFloat(gap.value);
      return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
    });

    const { modifier: justifyContent } = modifiersUpdater(
      {},
      "justify-content"
    );
    const { modifier: alignItems } = modifiersUpdater({}, "align-items");

    // A container that doesn't store an alignment renders CSS's initial value, "normal":
    // items packed at the start, and stretched across the other axis.
    const alignment = computed(() => ({
      justifyContent: justifyContent.value || "normal",
      alignItems: alignItemsOf(alignItems.value),
    }));
    const spread = computed(() => isSpread(alignment.value));
    const alignmentHint = computed(() =>
      alignmentNote(alignment.value, currentDirection.value)
    );

    // Where the items sat before they were spread, so Fixed can put them back.
    const lastPackedJustify = ref("flex-start");
    watch(
      [() => focusedElement.value?.id, breakpoint],
      () => (lastPackedJustify.value = "flex-start")
    );
    watch(
      justifyContent,
      (value) => {
        if (isPacked({ justifyContent: value, alignItems: "" }))
          lastPackedJustify.value = value;
      },
      { immediate: true }
    );

    // ── Canvas preview ────────────────────────────────────────────────────────────────────
    const preview = (styles: Record<string, string>) => {
      if (focusedIndex.value === null || !focusedElement.value) return;
      previewStyles(focusedIndex.value, focusedElement.value.id, styles);
    };

    // ── Gap ───────────────────────────────────────────────────────────────────────────────
    const dragging = ref<null | {
      startX: number;
      start: number;
      value: number;
    }>(null);
    const hoveringGap = ref(false);
    const focusedGap = ref(false);
    watchEffect(() => {
      layoutPreview.showGaps =
        hoveringGap.value || focusedGap.value || !!dragging.value;
    });

    const gapText = computed(() =>
      spread.value ? "Auto" : String(dragging.value?.value ?? gapPx.value)
    );

    /** Sets a fixed gap; leaves Auto if it was on. One undo step. */
    const commitGap = (n: number) => {
      const group = new ObjectId().toHexString();
      if (spread.value)
        updateStyle("justify-content", lastPackedJustify.value, -1, group);
      if (`${n}px` !== gap.value) updateStyle("gap", `${n}px`, -1, group);
    };

    const changeGap = (event: Event) => {
      const input = event.target as HTMLInputElement;
      if (input.value.trim().toLowerCase() === "auto") {
        chooseAuto(true);
        input.value = gapText.value;
        return;
      }
      const n = Math.max(0, Math.round(Number(input.value) || 0));
      commitGap(n);
      input.value = String(n);
    };

    const nudgeGap = (event: KeyboardEvent) => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      const step =
        (event.shiftKey ? 10 : 1) * (event.key === "ArrowUp" ? 1 : -1);
      commitGap(Math.max(0, gapPx.value + step));
    };

    const startDrag = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
      dragging.value = {
        startX: event.clientX,
        start: gapPx.value,
        value: gapPx.value,
      };
    };

    const moveDrag = (event: PointerEvent) => {
      if (!dragging.value) return;
      const speed = event.shiftKey ? 10 : 1;
      const value = Math.max(
        0,
        Math.round(
          dragging.value.start + (event.clientX - dragging.value.startX) * speed
        )
      );
      if (value === dragging.value.value) return;
      dragging.value = { ...dragging.value, value };
      preview({ gap: `${value}px` });
    };

    const endDrag = () => {
      const drag = dragging.value;
      if (!drag) return;
      dragging.value = null;
      clearStylePreview();
      if (drag.value !== drag.start) commitGap(drag.value);
    };

    // ── Auto (space between) ──────────────────────────────────────────────────────────────
    const menuOpen = ref(false);
    const gapField = ref<HTMLElement | null>(null);
    const closeMenuOutside = (event: PointerEvent) => {
      if (!gapField.value?.contains(event.target as Node))
        menuOpen.value = false;
    };
    const closeMenuOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") menuOpen.value = false;
    };
    watch(menuOpen, (open) => {
      if (open) document.addEventListener("pointerdown", closeMenuOutside);
      else document.removeEventListener("pointerdown", closeMenuOutside);
      if (open) document.addEventListener("keydown", closeMenuOnEscape);
      else document.removeEventListener("keydown", closeMenuOnEscape);
    });

    const chooseAuto = (auto: boolean) => {
      menuOpen.value = false;
      if (auto && !spread.value) justifyContent.value = SPACE_BETWEEN;
      else if (!auto && spread.value)
        justifyContent.value = lastPackedJustify.value;
    };

    // ── Alignment grid ────────────────────────────────────────────────────────────────────
    const isLit = (row: GridRow, column: GridColumn) =>
      isSquareLit(currentDirection.value, alignment.value, row, column);

    /** Where a square's bars sit across the flow: columns for vertical, rows for horizontal. */
    const crossOf = (row: GridRow, column: GridColumn) =>
      POSITION[currentDirection.value === "column" ? column : row];

    const previewAlign = (row: GridRow, column: GridColumn) => {
      if (isLit(row, column)) return endAlignPreview();
      const next = alignToSquare(
        currentDirection.value,
        alignment.value,
        row,
        column
      );
      preview({
        "justify-content": next.justifyContent,
        "align-items": next.alignItems,
      });
    };
    const endAlignPreview = () => clearStylePreview();

    const alignTo = (row: GridRow, column: GridColumn) => {
      clearStylePreview();
      const next = alignToSquare(
        currentDirection.value,
        alignment.value,
        row,
        column
      );
      // Both axes can change at once; they share a history group so one undo reverts both.
      const group = new ObjectId().toHexString();
      if (next.justifyContent !== justifyContent.value)
        updateStyle("justify-content", next.justifyContent, -1, group);
      if (next.alignItems !== alignItems.value) {
        if (currentDirection.value === "column")
          followWithText(alignItems.value, next.alignItems, group);
        updateStyle("align-items", next.alignItems, -1, group);
      }
    };

    /** Texts that followed the column's old alignment take its new one (see text-follow). */
    const followWithText = (from: string, to: string, group: string) => {
      const index = focusedIndex.value;
      const component = store.getters["canvas/workspaceComponents"]?.[index];
      if (!component || !focusedElement.value) return;
      for (const id of columnTexts(component.html, focusedElement.value.id)) {
        const el = canvasElement(index, id);
        // A hidden text follows too, so it matches when it's shown again.
        if (!el) continue;
        if (!followsColumn(getComputedStyle(el).textAlign, from)) continue;
        writeElementStyle(
          index,
          id,
          "text-align",
          textAlignFor(to),
          breakpoint.value,
          group
        );
      }
    };

    onBeforeUnmount(() => {
      menuOpen.value = false;
      dragging.value = null;
      hoveringGap.value = false;
      focusedGap.value = false;
      layoutPreview.showGaps = false;
      clearStylePreview();
    });

    // When the container is itself a child of a Layout container, its width sits here too.
    const {
      layout: childLayout,
      sentence: childSentence,
      sentenceDetail: childSentenceDetail,
    } = useChildWidth();

    return {
      childLayout,
      childSentence,
      childSentenceDetail,
      isLayoutContainer,
      breakpoint,
      direction,
      setDirection,
      currentDirection,
      directionChoice,
      directionOptions: DIRECTION_OPTIONS,
      gapPx,
      gapText,
      gapField,
      changeGap,
      nudgeGap,
      dragging,
      startDrag,
      moveDrag,
      endDrag,
      hoveringGap,
      focusedGap,
      menuOpen,
      chooseAuto,
      rows: GRID_ROWS,
      columns: GRID_COLUMNS,
      isLit,
      crossOf,
      previewAlign,
      endAlignPreview,
      alignTo,
      spread,
      alignmentHint,
    };
  },
});
</script>
