<template>
  <PanelStyle
    v-if="isLayoutContainer"
    modifier="flex-layout"
    title="Flex layout"
  >
    <div class="flex__layout__style">
      <div class="flex__layout__row">
        <div class="flex__layout__direction">
          <button
            v-for="option in directionOptions"
            :key="option.value"
            type="button"
            :aria-label="option.label"
            :aria-pressed="currentDirection === option.value ? 'true' : 'false'"
            :title="`flex-direction: ${option.value}`"
            :class="{ active: currentDirection === option.value }"
            @click="direction = option.value"
          >
            {{ option.symbol }}
          </button>
        </div>
        <label class="flex__layout__gap" title="gap">
          <svg
            class="flex__layout__gap__icon"
            :class="currentDirection"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <rect x="1" y="3" width="4" height="10" rx="1" />
            <rect x="11" y="3" width="4" height="10" rx="1" />
            <path d="M6.5 8h3" />
          </svg>
          <input
            type="number"
            min="0"
            step="1"
            aria-label="Gap"
            class="canvas__input__number"
            :value="gapPx"
            @change="changeGap"
          />
          <span class="flex__layout__unit">PX</span>
        </label>
      </div>
      <div class="flex__layout__row">
        <div
          class="flex__layout__grid"
          :class="currentDirection"
          title="justify-content / align-items"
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
              @click="alignTo(row, column)"
            >
              <span />
            </button>
          </template>
        </div>
        <div class="flex__layout__distribution">
          <button
            type="button"
            aria-label="Packed"
            title="justify-content: flex-start / center / flex-end"
            :aria-pressed="packed ? 'true' : 'false'"
            :class="{ active: packed }"
            @click="distribute(false)"
          >
            Packed
          </button>
          <button
            type="button"
            aria-label="Space between"
            title="justify-content: space-between"
            :aria-pressed="spread ? 'true' : 'false'"
            :class="{ active: spread }"
            @click="distribute(true)"
          >
            Space between
          </button>
        </div>
      </div>
      <p v-for="value in custom" :key="value" class="flex__layout__custom">
        Custom: {{ value }}
      </p>
    </div>
  </PanelStyle>
</template>
<script lang="ts">
import { computed, defineComponent, ref, watch } from "vue";
import store from "@/store";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import ObjectId from "bson-objectid";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";
import { modifiers } from "@/composables/canvas/panel/modifiers";
import {
  GRID_COLUMNS,
  GRID_ROWS,
  GridColumn,
  GridRow,
  alignToSquare,
  customValues,
  SPACE_BETWEEN,
  directionOf,
  isLayoutContainer as isLayoutContainerOn,
  isPacked,
  isSpread,
  isSquareLit,
} from "@/composables/canvas/panel/flex-layout";

export default defineComponent({
  name: "FlexLayoutStyle",
  components: { PanelStyle },
  setup() {
    const focusedElement = computed(
      () => store.getters["canvas/focusedElement"]
    );
    const breakpoint = computed(() => store.getters["canvas/breakpoint"]);

    const isLayoutContainer = computed(() =>
      isLayoutContainerOn(focusedElement.value, breakpoint.value)
    );

    const { updateStyle } = modifiers();
    const { modifier: direction } = modifiersUpdater({}, "flex-direction");

    // A container that doesn't store a direction renders CSS's initial value, side by side.
    const currentDirection = computed(() => directionOf(direction.value));

    const { modifier: gap } = modifiersUpdater({}, "gap");

    // A gap is stored as "<n>px"; anything unparseable (missing, "normal") reads as 0.
    const gapPx = computed(() => {
      const n = parseFloat(gap.value);
      return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
    });

    const changeGap = (event: Event) => {
      const input = event.target as HTMLInputElement;
      const n = Math.max(0, Math.round(Number(input.value) || 0));
      input.value = String(n);
      gap.value = `${n}px`;
    };

    const { modifier: justifyContent } = modifiersUpdater(
      {},
      "justify-content"
    );
    const { modifier: alignItems } = modifiersUpdater({}, "align-items");

    // A container that doesn't store an alignment renders CSS's initial value, "normal".
    const alignment = computed(() => ({
      justifyContent: justifyContent.value || "normal",
      alignItems: alignItems.value || "normal",
    }));
    const spread = computed(() => isSpread(alignment.value));
    const packed = computed(() => isPacked(alignment.value));

    // Where the items sat before they were spread, so Packed can put them back.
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
    const custom = computed(() => customValues(alignment.value));

    const isLit = (row: GridRow, column: GridColumn) =>
      isSquareLit(directionOf(direction.value), alignment.value, row, column);

    const alignTo = (row: GridRow, column: GridColumn) => {
      const next = alignToSquare(
        directionOf(direction.value),
        alignment.value,
        row,
        column
      );
      // Both axes can change at once; they share a history group so one undo reverts both.
      const group = new ObjectId().toHexString();
      if (next.justifyContent !== justifyContent.value)
        updateStyle("justify-content", next.justifyContent, -1, group);
      if (next.alignItems !== alignItems.value)
        updateStyle("align-items", next.alignItems, -1, group);
    };

    const distribute = (toSpread: boolean) => {
      if (toSpread) {
        if (!spread.value) justifyContent.value = SPACE_BETWEEN;
      } else if (!packed.value) {
        justifyContent.value = lastPackedJustify.value;
      }
    };

    const directionOptions = [
      { value: "row", label: "Side by side", symbol: "→" },
      { value: "column", label: "Stacked", symbol: "↓" },
    ];

    return {
      isLayoutContainer,
      direction,
      currentDirection,
      directionOptions,
      gapPx,
      changeGap,
      rows: GRID_ROWS,
      columns: GRID_COLUMNS,
      isLit,
      alignTo,
      spread,
      packed,
      distribute,
      custom,
    };
  },
});
</script>
