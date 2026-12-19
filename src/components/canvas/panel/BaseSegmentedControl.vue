<template>
  <div class="panel__segmented" role="group" :aria-label="label">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="panel__tip"
      :aria-label="option.label"
      :data-tooltip="option.tooltip || option.label"
      :aria-pressed="option.value === modelValue ? 'true' : 'false'"
      :class="{ active: option.value === modelValue }"
      :disabled="option.disabled"
      @click="$emit('update:modelValue', option.value)"
    >
      <BaseIcon v-if="option.icon" :icon="option.icon" />
      <svg v-else-if="option.path" viewBox="0 0 16 16" aria-hidden="true">
        <path :d="option.path" />
      </svg>
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from "vue";
import BaseIcon from "@/components/icon/BaseIcon.vue";

export interface SegmentedOption {
  value: string;
  /** Plain-language name: the button's accessible name and, by default, its tooltip. */
  label: string;
  tooltip?: string;
  /** A BaseIcon name, or a 16×16 stroke path. */
  icon?: string;
  path?: string;
  disabled?: boolean;
}

/** Pick one of a few options, shown as icons in a track. */
export default defineComponent({
  name: "BaseSegmentedControl",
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
  },
  emits: ["update:modelValue"],
});
</script>
