<template>
  <div
    class="panel__segmented"
    :class="[`panel__segmented--${size}`, `panel__segmented--${display}`]"
    role="group"
    :aria-label="label"
  >
    <button
      v-for="option in options"
      :key="option.value"
      v-tooltip="tooltipOf(option)"
      type="button"
      :aria-label="display === 'text' ? undefined : option.label"
      :aria-pressed="option.value === modelValue ? 'true' : 'false'"
      :class="{ active: option.value === modelValue }"
      :aria-disabled="option.disabled ? 'true' : undefined"
      @click="!option.disabled && $emit('update:modelValue', option.value)"
    >
      <template v-if="display !== 'text'">
        <BaseIcon v-if="option.icon" :icon="option.icon" />
        <svg v-else-if="option.path" viewBox="0 0 16 16" aria-hidden="true">
          <path :d="option.path" />
        </svg>
      </template>
      <span v-if="display !== 'icon'">{{ option.label }}</span>
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from "vue";
import BaseIcon from "@/components/icon/BaseIcon.vue";
import { vTooltip } from "@/composables/tooltip";

export interface SegmentedOption {
  value: string;
  /** Plain-language name: the visible text, or for icons the accessible name and tooltip. */
  label: string;
  tooltip?: string;
  /** A BaseIcon name, or a 16×16 stroke path. */
  icon?: string;
  path?: string;
  disabled?: boolean;
}

/**
 * Tabs for picking one of two or more options (the panel's "tab" design).
 * display: "text" (default for words), "icon" (icon only, named by a tooltip) or "both".
 * size: "default" is 32px tall, "small" is 28px for compact icon rows.
 */
export default defineComponent({
  name: "BaseSegmentedControl",
  directives: { tooltip: vTooltip },
  components: { BaseIcon },
  props: {
    modelValue: {
      type: String,
      default: "",
    },
    options: {
      type: Array as PropType<SegmentedOption[]>,
      required: true,
    },
    /** Names the group for screen readers, e.g. "Text align". */
    label: {
      type: String,
      required: true,
    },
    display: {
      type: String as PropType<"icon" | "text" | "both">,
      default: "icon",
    },
    size: {
      type: String as PropType<"default" | "small">,
      default: "default",
    },
  },
  emits: ["update:modelValue"],
  setup(props) {
    // Visible words need no tooltip unless one adds something (e.g. "Inner" → "Padding").
    const tooltipOf = (option: SegmentedOption) =>
      props.display === "text"
        ? option.tooltip ?? ""
        : option.tooltip || option.label;
    return { tooltipOf };
  },
});
</script>
