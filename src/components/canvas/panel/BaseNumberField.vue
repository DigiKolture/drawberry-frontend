<template>
  <div
    class="panel__number"
    :class="{ dragging: dragging !== null, 'panel__number--slider': slider }"
  >
    <span
      v-tooltip="tooltip || label"
      class="panel__number__handle"
      @pointerdown="startDrag"
      @pointermove="moveDrag"
      @pointerup="endDrag"
      @pointercancel="endDrag"
    >
      <BaseIcon v-if="icon" :icon="icon" />
    </span>
    <span v-if="slider" class="panel__number__track">
      <span
        v-if="range.min < 0 && range.max > 0"
        class="panel__number__zero"
        :style="{ '--at': (0 - range.min) / (range.max - range.min) }"
        aria-hidden="true"
      />
      <input
        class="panel__number__range"
        type="range"
        :min="range.min"
        :max="range.max"
        :step="step"
        :value="dragging?.value ?? current"
        :aria-label="`${label} slider`"
        @pointerdown="holdRange"
        @pointerup="releaseRange"
        @keydown="holdRange"
        @keyup="releaseRange"
        @blur="releaseRange"
        @input="slid"
      />
    </span>
    <span class="panel__number__value">
      <input
        type="text"
        inputmode="decimal"
        :aria-label="label"
        :value="text"
        :placeholder="placeholder"
        :style="{ width: `${Math.max(text.length, 1) + 1}ch` }"
        @change="typed"
        @keydown="nudge"
      />
      <span v-if="unit" class="panel__number__unit">{{ unit }}</span>
    </span>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import BaseIcon from "@/components/icon/BaseIcon.vue";
import { vTooltip } from "@/composables/tooltip";

/** A number in the panel: type it, nudge it with the arrow keys, or drag the icon. */
export default defineComponent({
  name: "BaseNumberField",
  directives: { tooltip: vTooltip },
  components: { BaseIcon },
  props: {
    modelValue: {
      type: [String, Number],
      default: "",
    },
    /** What the number is, in plain words: the field's accessible name and tooltip. */
    label: {
      type: String,
      required: true,
    },
    /** A BaseIcon name for the drag handle. */
    icon: {
      type: String,
      default: "",
    },
    tooltip: {
      type: String,
      default: "",
    },
    /** Shown as a faint suffix right after the number; empty for none. */
    /** Shown when there's no value: "–" for corners or sides that differ. */
    placeholder: {
      type: String,
      default: "0",
    },
    unit: {
      type: String,
      default: "PX",
    },
    min: {
      type: Number,
      default: 0,
    },
    max: {
      type: Number,
      default: 999,
    },
    step: {
      type: Number,
      default: 1,
    },
    /** Adds a slider between the icon and the number (the spacing layout). */
    slider: {
      type: Boolean,
      default: false,
    },
    /** The slider's ends, when it should cover a smaller range than typing allows. A
     *  typed value past either end stretches the slider to reach it. A range that crosses 0
     *  gets a tick there. */
    sliderMin: {
      type: Number,
      default: undefined,
    },
    sliderMax: {
      type: Number,
      default: undefined,
    },
  },
  emits: ["update:modelValue"],
  setup(props, { emit }) {
    const decimals = computed(() => {
      const [, fraction = ""] = String(props.step).split(".");
      return fraction.length;
    });

    const clean = (n: number) => {
      const clamped = Math.min(props.max, Math.max(props.min, n));
      const rounded = Math.round(clamped / props.step) * props.step;
      return Number(rounded.toFixed(decimals.value));
    };

    const current = computed(() => {
      const n = parseFloat(String(props.modelValue));
      return Number.isFinite(n) ? n : 0;
    });

    const dragging = ref<null | {
      startX: number;
      start: number;
      value: number;
    }>(null);

    const text = computed(() =>
      String(
        dragging.value?.value ?? (props.modelValue === "" ? "" : current.value)
      )
    );

    const set = (n: number) => {
      const value = clean(n);
      if (value !== current.value || props.modelValue === "")
        emit("update:modelValue", String(value));
      return value;
    };

    const typed = (event: Event) => {
      const input = event.target as HTMLInputElement;
      const n = parseFloat(input.value);
      input.value = String(set(Number.isFinite(n) ? n : current.value));
    };

    const nudge = (event: KeyboardEvent) => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      const by = (event.shiftKey ? 10 : 1) * props.step;
      set(current.value + (event.key === "ArrowUp" ? by : -by));
    };

    // Dragging updates the value live; the history merges a drag into one undo step.
    const startDrag = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
      dragging.value = {
        startX: event.clientX,
        start: current.value,
        value: current.value,
      };
    };

    const moveDrag = (event: PointerEvent) => {
      if (!dragging.value) return;
      const speed = (event.shiftKey ? 10 : 1) * props.step;
      const value = clean(
        dragging.value.start + (event.clientX - dragging.value.startX) * speed
      );
      if (value === dragging.value.value) return;
      dragging.value = { ...dragging.value, value };
      emit("update:modelValue", String(value));
    };

    const endDrag = () => {
      dragging.value = null;
    };

    // The slider's range: its usual ends, stretched to reach a value typed past them. It
    // holds still while the slider is in use, so the knob doesn't jump under the pointer.
    const usualRange = () => ({
      min: Math.min(props.sliderMin ?? props.min, current.value),
      max: Math.max(props.sliderMax ?? props.max, current.value),
    });
    const heldRange = ref<null | { min: number; max: number }>(null);
    const range = computed(() => heldRange.value ?? usualRange());
    const holdRange = () => {
      heldRange.value ??= usualRange();
    };
    const releaseRange = () => {
      heldRange.value = null;
    };

    const slid = (event: Event) =>
      set(parseFloat((event.target as HTMLInputElement).value));

    return {
      text,
      current,
      dragging,
      typed,
      nudge,
      slid,
      range,
      holdRange,
      releaseRange,
      startDrag,
      moveDrag,
      endDrag,
    };
  },
});
</script>
