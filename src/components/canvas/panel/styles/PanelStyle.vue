<template>
  <section :id="modifier" class="panel__style">
    <div v-if="title" class="panel__style__head">
      <h5>{{ title }}</h5>
      <slot name="badge">
        <span
          v-if="showMobileBadge"
          v-tooltip="'Mobile only'"
          class="panel__style__badge"
          tabindex="0"
          >Mobile</span
        >
      </slot>
    </div>
    <div class="panel__style__body">
      <slot />
    </div>
  </section>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import store from "@/store";
import {
  BREAKPOINT_SCOPED_STYLES,
  CanvasBreakpoints,
} from "@/store/modules/canvas/types";
import { vTooltip } from "@/composables/tooltip";

export default defineComponent({
  name: "PanelStyle",
  directives: { tooltip: vTooltip },
  props: {
    modifier: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: false,
    },
    title: {
      type: String,
      required: false,
      default: "",
    },
    /** Values in this section are saved per breakpoint (styles in BREAKPOINT_SCOPED_STYLES are). */
    breakpointScoped: {
      type: Boolean,
      default: false,
    },
  },
  setup(props) {
    // Says which breakpoint is being edited when this section's values differ per breakpoint.
    const showMobileBadge = computed(
      () =>
        (props.breakpointScoped ||
          BREAKPOINT_SCOPED_STYLES.has(props.modifier)) &&
        store.getters["canvas/breakpoint"] === CanvasBreakpoints.MOBILE
    );
    return { showMobileBadge };
  },
});
</script>
