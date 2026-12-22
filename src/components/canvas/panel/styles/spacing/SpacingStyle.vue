<template>
  <PanelStyle :modifier="mode === 'inner' ? 'padding' : 'margin-top'">
    <div class="spacing">
      <!-- Only when both kinds apply; otherwise the helper text says which this is. -->
      <BaseSegmentedControl
        v-if="hasPadding && hasMargin"
        v-model="mode"
        :options="modeOptions"
        label="Spacing"
        display="text"
      />

      <div
        class="spacing__box"
        :class="mode"
        role="group"
        :aria-label="mode === 'inner' ? 'Padding sides' : 'Margin sides'"
      >
        <button
          v-for="side in SIDES"
          :key="side"
          v-tooltip="isEditable(side) ? sideName(side) : 'Top and bottom only'"
          type="button"
          class="spacing__side"
          :class="[side, { active: active === side }]"
          :aria-label="sideName(side)"
          :aria-pressed="active === side ? 'true' : 'false'"
          :aria-disabled="isEditable(side) ? undefined : 'true'"
          @click="isEditable(side) && (active = side)"
        >
          <span>{{ isEditable(side) ? values[side] : "–" }}</span>
        </button>
        <button
          v-tooltip="'All sides'"
          type="button"
          class="spacing__all"
          :class="{ active: active === 'all' }"
          aria-label="All sides"
          :aria-pressed="active === 'all' ? 'true' : 'false'"
          @click="active = 'all'"
        >
          <span>{{ allValue ?? "–" }}</span>
        </button>
      </div>

      <div class="spacing__control">
        <BaseNumberField
          :model-value="String(currentValue)"
          :icon="`canvas/panel/styles/spacing/${mode}`"
          :label="fieldLabel"
          :max="400"
          :slider-max="100"
          slider
          @update:model-value="setValue"
        />
        <p class="spacing__description">{{ description }}</p>
      </div>
    </div>
  </PanelStyle>
</template>

<script lang="ts">
import { computed, defineComponent, ref, watch } from "vue";
import ObjectId from "bson-objectid";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import BaseNumberField from "@/components/canvas/panel/BaseNumberField.vue";
import BaseSegmentedControl from "@/components/canvas/panel/BaseSegmentedControl.vue";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";
import { modifiers } from "@/composables/canvas/panel/modifiers";
import { styles } from "@/composables/canvas/styles";
import { vTooltip } from "@/composables/tooltip";

type Side = "top" | "right" | "bottom" | "left";
type Active = Side | "all";

const SIDES: Side[] = ["top", "right", "bottom", "left"];
const MARGIN_SIDES: Side[] = ["top", "bottom"];

const toNumber = (value: unknown) => {
  const n = parseFloat(String(value ?? ""));
  return Number.isFinite(n) ? n : 0;
};

/**
 * Spacing for one element: Inner is its padding, Outer its margin. Pick a side in the box
 * (or the middle for all sides), then set it with the slider, the number, or a drag of the icon.
 * Emails only support top and bottom margins, so Outer's left and right are shown but locked.
 */
export default defineComponent({
  name: "SpacingStyle",
  directives: { tooltip: vTooltip },
  components: { PanelStyle, BaseNumberField, BaseSegmentedControl },
  props: {
    childId: {
      type: String,
      default: "",
      required: false,
    },
    childIndex: {
      type: Number,
      default: -1,
      required: false,
    },
    hasPadding: {
      type: Boolean,
      default: false,
    },
    hasMargin: {
      type: Boolean,
      default: false,
    },
    /** An image, or the wrapper it sits in: its spacing is the space around the image. */
    isImage: {
      type: Boolean,
      default: false,
    },
  },
  setup(props) {
    const { parsePadding } = styles();
    const { updateStyle } = modifiers();
    const { modifier: padding } = modifiersUpdater(props, "padding");
    const { modifier: marginTop } = modifiersUpdater(props, "margin-top");
    const { modifier: marginBottom } = modifiersUpdater(props, "margin-bottom");

    const mode = ref<"inner" | "outer">(props.hasPadding ? "inner" : "outer");
    // Both tabs always show, so it's clear which kind of spacing this is; one with
    // nothing to edit on this element is locked.
    const modeOptions = computed(() => [
      {
        value: "inner",
        label: "Inner",
        tooltip: props.hasPadding ? "Padding" : "No padding here",
        disabled: !props.hasPadding,
      },
      {
        value: "outer",
        label: "Outer",
        tooltip: props.hasMargin ? "Margin" : "No margin here",
        disabled: !props.hasMargin,
      },
    ]);

    const values = computed<Record<Side, number>>(() => {
      if (mode.value === "inner") {
        const p = parsePadding(padding.value || "0px");
        return {
          top: toNumber(p.top),
          right: toNumber(p.right),
          bottom: toNumber(p.bottom),
          left: toNumber(p.left),
        };
      }
      return {
        top: toNumber(marginTop.value),
        right: 0,
        bottom: toNumber(marginBottom.value),
        left: 0,
      };
    });

    const editableSides = computed(() =>
      mode.value === "inner" ? SIDES : MARGIN_SIDES
    );
    const isEditable = (side: Side) => editableSides.value.includes(side);

    /** The shared value when every editable side matches; null when they differ. */
    const allValue = computed(() => {
      const [first, ...rest] = editableSides.value.map((s) => values.value[s]);
      return rest.every((v) => v === first) ? first : null;
    });

    const pickDefault = (): Active => (allValue.value !== null ? "all" : "top");
    const active = ref<Active>(pickDefault());
    watch(mode, () => (active.value = pickDefault()));

    const currentValue = computed(() =>
      active.value === "all"
        ? allValue.value ?? values.value.top
        : values.value[active.value]
    );

    const sideName = (side: Side) => side[0].toUpperCase() + side.slice(1);

    const fieldLabel = computed(() => {
      const what = mode.value === "inner" ? "Padding" : "Margin";
      return active.value === "all" ? what : `${what} ${active.value}`;
    });

    // Says what the spacing does, in place of the Inner/Outer switch when only one applies.
    const description = computed(() => {
      if (mode.value === "inner") {
        const where =
          active.value === "all" ? "on all sides" : `on the ${active.value}`;
        // An image's wrapper: its padding is the space around the image.
        if (props.isImage) return `Space around the image, ${where}.`;
        return `Space between this element's edge and its content, ${where}.`;
      }
      const what = props.isImage ? "the image" : "this element";
      if (active.value === "top") return `Space above ${what}.`;
      if (active.value === "bottom") return `Space below ${what}.`;
      return `Space above and below ${what}.`;
    });

    // A drag sends many values; changes less than a moment apart share one undo step.
    let group = "";
    let lastChange = 0;
    const historyGroup = () => {
      const now = Date.now();
      if (now - lastChange > 800) group = new ObjectId().toHexString();
      lastChange = now;
      return group;
    };

    const setValue = (raw: string) => {
      const n = toNumber(raw);
      const targets =
        active.value === "all" ? editableSides.value : [active.value];

      if (mode.value === "inner") {
        const next = { ...values.value };
        for (const side of targets) next[side] = n;
        padding.value = `${next.top}px ${next.right}px ${next.bottom}px ${next.left}px`;
        return;
      }

      const shared = historyGroup();
      for (const side of targets) {
        const name = side === "top" ? "margin-top" : "margin-bottom";
        const current = side === "top" ? marginTop.value : marginBottom.value;
        if (current !== `${n}px`)
          updateStyle(name, `${n}px`, props.childIndex, shared);
      }
    };

    return {
      SIDES,
      mode,
      modeOptions,
      values,
      active,
      allValue,
      currentValue,
      isEditable,
      sideName,
      fieldLabel,
      description,
      setValue,
    };
  },
});
</script>
