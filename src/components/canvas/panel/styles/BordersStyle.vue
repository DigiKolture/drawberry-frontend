<template>
  <PanelStyle modifier="borders" class="borders__style">
    <BaseSegmentedControl
      v-model="tab"
      :options="tabOptions"
      label="Borders"
      display="text"
    />

    <template v-if="tab === 'radius'">
      <div class="borders__row">
        <BaseNumberField
          :model-value="sameCorners(corners) ? corners[0] : ''"
          :placeholder="sameCorners(corners) ? '0' : '–'"
          icon="canvas/panel/styles/border-radius"
          label="Corner radius"
          tooltip="Radius"
          slider
          :max="200"
          :slider-max="40"
          @update:model-value="setAllCorners"
        />
        <button
          type="button"
          class="borders__toggle"
          v-tooltip="'Each corner'"
          aria-label="Set each corner"
          :aria-pressed="perCorner ? 'true' : 'false'"
          @click="perCorner = !perCorner"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path :d="CORNERS_ICON" />
          </svg>
        </button>
      </div>
      <div v-if="perCorner" class="borders__grid">
        <label v-for="corner in CORNER_FIELDS" :key="corner.label">
          <span class="borders__caption">{{ corner.label }}</span>
          <BaseNumberField
            :model-value="cornerValue(corner.index)"
            :placeholder="'–'"
            :label="`${corner.label} radius`"
            :max="200"
            @update:model-value="setCorner(corner.index, $event)"
          />
        </label>
      </div>
      <p v-if="corners.some((c) => c > 0)" class="borders__note">
        Outlook shows square corners.
      </p>
    </template>

    <template v-else>
      <div class="borders__row">
        <BaseNumberField
          :model-value="shared ? shared.width : ''"
          :placeholder="shared ? '0' : '–'"
          icon="canvas/panel/styles/border/all"
          label="Outline width"
          tooltip="Width"
          slider
          :max="40"
          :slider-max="10"
          @update:model-value="setAllWidths"
        />
        <button
          type="button"
          class="borders__toggle"
          v-tooltip="'Each side'"
          aria-label="Set each side"
          :aria-pressed="perSide ? 'true' : 'false'"
          @click="perSide = !perSide"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path :d="SIDES_ICON" />
          </svg>
        </button>
      </div>
      <div v-if="perSide" class="borders__grid">
        <label v-for="side in SIDE_FIELDS" :key="side">
          <span class="borders__caption">{{ side }}</span>
          <BaseNumberField
            :model-value="outline.sides[side].width"
            :label="`${side} outline width`"
            :max="40"
            @update:model-value="setSideWidth(side, $event)"
          />
        </label>
      </div>

      <span class="borders__caption">Style</span>
      <BaseSegmentedControl
        :model-value="shared?.style ?? outline.sides.top.style"
        :options="styleOptions"
        label="Outline style"
        size="small"
        @update:model-value="setStyle"
      />

      <span class="borders__caption">Colour</span>
      <ColorPickerStyle
        :type="ColorPickerTypes.PANEL_BORDER_COLOR"
        :model-value="{ hex8: shared?.color ?? outline.sides.top.color }"
        title="HEX"
        @update:model-value="setColor($event.hex8)"
      />

      <p v-if="showsLineNote" class="borders__note">
        Some Outlook versions show this line as solid.
      </p>
    </template>
  </PanelStyle>
</template>

<script lang="ts">
import { computed, defineComponent, ref, watch } from "vue";
import ObjectId from "bson-objectid";
import store from "@/store";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import BaseNumberField from "@/components/canvas/panel/BaseNumberField.vue";
import BaseSegmentedControl, {
  SegmentedOption,
} from "@/components/canvas/panel/BaseSegmentedControl.vue";
import ColorPickerStyle from "@/components/canvas/panel/ColorPickerStyle.vue";
import { ColorPickerTypes } from "@/store/modules/modals/types";
import { modifiers } from "@/composables/canvas/panel/modifiers";
import { styleValueAt } from "@/composables/canvas/modifiers/style-value";
import { vTooltip } from "@/composables/tooltip";
import {
  Corners,
  formatRadius,
  Line,
  LineStyle,
  readOutline,
  readRadius,
  sameCorners,
  sharedLine,
  Side,
  SIDES,
  writeOutline,
  writeSides,
} from "@/composables/canvas/panel/borders";

type Tab = "radius" | "outline";

// The tab picked last stays picked as you select other elements.
const lastTab = ref<Tab>("radius");

const BORDER_KEYS = ["border", ...SIDES.map((side) => `border-${side}`)];

/** Corner fields in the panel's grid order, with their place in CSS's order. */
const CORNER_FIELDS = [
  { label: "Top left", index: 0 },
  { label: "Top right", index: 1 },
  { label: "Bottom left", index: 3 },
  { label: "Bottom right", index: 2 },
];
const SIDE_FIELDS: Side[] = ["top", "bottom", "left", "right"];

const CORNERS_ICON =
  "M2.5 5.5v-2a1 1 0 0 1 1-1h2M10.5 2.5h2a1 1 0 0 1 1 1v2M13.5 10.5v2a1 1 0 0 1-1 1h-2M5.5 13.5h-2a1 1 0 0 1-1-1v-2";
const SIDES_ICON =
  "M2.5 2.5h11M2.5 13.5h11M2.5 2.5v11M13.5 2.5v11M8 6.5v3M6.5 8h3";

/**
 * The Borders group: Radius (all corners, or each corner) and Outline (all sides, or each
 * side, with a style and a colour). Shown for containers, buttons and images.
 */
export default defineComponent({
  name: "BordersStyle",
  directives: { tooltip: vTooltip },
  components: {
    PanelStyle,
    BaseNumberField,
    BaseSegmentedControl,
    ColorPickerStyle,
  },
  props: {
    childId: { type: String, default: "" },
    childIndex: { type: Number, default: -1 },
  },
  setup(props) {
    const { getTargetElement, updateStyle } = modifiers();
    const breakpoint = computed(() => store.getters["canvas/breakpoint"]);
    const element = computed(() =>
      getTargetElement(props.childId, props.childIndex)
    );

    const stored = (key: string): string | undefined =>
      styleValueAt(
        element.value?.attributes?.style?.value?.[key],
        breakpoint.value
      );

    const styles = computed(() =>
      Object.fromEntries(BORDER_KEYS.map((key) => [key, stored(key)]))
    );
    const corners = computed<Corners>(() =>
      readRadius(stored("border-radius"))
    );
    const outline = computed(() => readOutline(styles.value));
    const shared = computed(() => sharedLine(outline.value));

    const tab = computed<Tab>({
      get: () => lastTab.value,
      set: (value) => (lastTab.value = value),
    });

    // Each corner / each side opens when the element's values differ; you can open it anyway.
    const perCorner = ref(false);
    const perSide = ref(false);
    watch(
      () => element.value?.id,
      () => {
        perCorner.value = !sameCorners(corners.value);
        perSide.value = outline.value.perSide && !shared.value;
      },
      { immediate: true }
    );

    /** Writes styles as one undo step. */
    const write = (writes: Record<string, string | null | undefined>) => {
      const entries = Object.entries(writes);
      const group =
        entries.length > 1 ? new ObjectId().toHexString() : undefined;
      for (const [key, value] of entries)
        updateStyle(key, value ?? "", props.childIndex, group);
    };

    // Radius
    const setRadius = (next: Corners) =>
      write({ "border-radius": formatRadius(next) });
    const setAllCorners = (value: string) => {
      const n = parseFloat(value) || 0;
      setRadius([n, n, n, n]);
    };
    const cornerValue = (index: number) => {
      const value = corners.value[index];
      return Number.isNaN(value) ? "" : value;
    };
    const setCorner = (index: number, value: string) => {
      const next = corners.value.map((c) =>
        Number.isNaN(c) ? 0 : c
      ) as Corners;
      next[index] = parseFloat(value) || 0;
      setRadius(next);
    };

    // Outline
    const setAll = (change: Partial<Line>) => {
      const base = shared.value ?? outline.value.sides.top;
      write(writeOutline({ ...base, ...change }, styles.value));
    };
    const setEachSide = (change: (line: Line, side: Side) => Line) => {
      const sides = Object.fromEntries(
        SIDES.map((side) => [side, change(outline.value.sides[side], side)])
      ) as Record<Side, Line>;
      write(writeSides(sides, styles.value));
    };

    const setAllWidths = (value: string) =>
      setAll({ width: parseFloat(value) || 0 });

    const setSideWidth = (side: Side, value: string) =>
      setEachSide((line, s) =>
        s === side ? { ...line, width: parseFloat(value) || 0 } : line
      );

    // Style and colour apply to every side. Per side they're written as one step, so a
    // colour drag waits for a pause rather than adding a step for every move.
    let colorTimer: ReturnType<typeof setTimeout> | undefined;
    const setStyle = (value: string) =>
      shared.value
        ? setAll({ style: value as LineStyle })
        : setEachSide((line) => ({ ...line, style: value as LineStyle }));
    const setColor = (hex8: string) => {
      if (shared.value) return setAll({ color: hex8 });
      clearTimeout(colorTimer);
      colorTimer = setTimeout(
        () => setEachSide((line) => ({ ...line, color: hex8 })),
        150
      );
    };

    const showsLineNote = computed(() =>
      SIDES.some(
        (side) =>
          outline.value.sides[side].width > 0 &&
          outline.value.sides[side].style !== "solid"
      )
    );

    const tabOptions: SegmentedOption[] = [
      { value: "radius", label: "Radius" },
      { value: "outline", label: "Outline" },
    ];
    const styleOptions: SegmentedOption[] = [
      { value: "solid", label: "Solid", path: "M2 8h12" },
      { value: "dashed", label: "Dashed", path: "M2 8h3M6.5 8h3M11 8h3" },
      {
        value: "dotted",
        label: "Dotted",
        path: "M2.5 8h.01M5.5 8h.01M8.5 8h.01M11.5 8h.01M13.5 8h.01",
      },
    ];

    return {
      ColorPickerTypes,
      CORNER_FIELDS,
      SIDE_FIELDS,
      CORNERS_ICON,
      SIDES_ICON,
      tab,
      tabOptions,
      styleOptions,
      corners,
      outline,
      shared,
      perCorner,
      perSide,
      sameCorners,
      cornerValue,
      setAllCorners,
      setCorner,
      setAllWidths,
      setSideWidth,
      setStyle,
      setColor,
      showsLineNote,
    };
  },
});
</script>
