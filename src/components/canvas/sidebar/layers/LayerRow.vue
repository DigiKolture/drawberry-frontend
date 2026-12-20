<template>
  <div
    role="treeitem"
    class="layer__row"
    :class="{
      'layer__row--section': section,
      'layer__row--selected': selected,
      'layer__row--hovered': hovered,
      'layer__row--on-path': onPath,
      'layer__row--hidden': hidden,
    }"
    :aria-level="depth + 1"
    :aria-expanded="hasChildren ? expanded : undefined"
    :aria-selected="selected"
    :tabindex="focusable ? 0 : -1"
    :style="{ paddingLeft: `${23 + depth * 12}px` }"
    :data-layer-id="layerId"
  >
    <span v-if="section" class="layer__row__drag" aria-hidden="true">
      <BaseIcon icon="canvas/sidebar/layers/dots" />
    </span>
    <button
      v-if="hasChildren"
      type="button"
      tabindex="-1"
      class="layer__row__caret"
      :class="{ 'layer__row__caret--open': expanded }"
      :aria-label="expanded ? `Collapse ${name}` : `Expand ${name}`"
      @click.stop="$emit('toggle', $event)"
    >
      <BaseIcon icon="canvas/sidebar/layers/caret" />
    </button>
    <span v-else class="layer__row__caret" aria-hidden="true"></span>
    <BaseIcon :icon="icon" class="layer__row__icon" aria-hidden="true" />
    <span class="layer__row__name" :title="name">{{ name }}</span>
    <span v-if="holds" class="layer__row__holds">{{ holds }}</span>
    <button
      v-if="canHide"
      type="button"
      tabindex="-1"
      class="layer__row__eye"
      :aria-label="hidden ? `Show ${name}` : `Hide ${name}`"
      :aria-pressed="hidden"
      @click.stop="$emit('eye')"
    >
      <BaseIcon
        :icon="`canvas/panel/styles/visibility/${hidden ? 'none' : 'show'}`"
      />
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import BaseIcon from "@/components/icon/BaseIcon.vue";

// One row of the Layers tree. States follow the Figma "layer-indicator"
// component: Default, Hover, Selected, collapsed or expanded.
export default defineComponent({
  name: "LayerRow",
  components: { BaseIcon },
  props: {
    layerId: { type: String, required: true },
    name: { type: String, required: true },
    icon: { type: String, required: true },
    depth: { type: Number, default: 0 },
    holds: { type: String, default: "" },
    section: { type: Boolean, default: false },
    hasChildren: { type: Boolean, default: false },
    expanded: { type: Boolean, default: false },
    selected: { type: Boolean, default: false },
    hovered: { type: Boolean, default: false },
    onPath: { type: Boolean, default: false },
    hidden: { type: Boolean, default: false },
    canHide: { type: Boolean, default: false },
    focusable: { type: Boolean, default: false },
  },
  emits: ["toggle", "eye"],
});
</script>
