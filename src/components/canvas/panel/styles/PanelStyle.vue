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
        <span
          v-else-if="showShared"
          v-tooltip="'Changes desktop too'"
          class="panel__style__shared"
          tabindex="0"
          >Changes desktop too</span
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
import { CanvasBreakpoints } from "@/store/modules/canvas/types";
import { canDiffer } from "@/composables/canvas/elements/view-styles";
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
    /** Values in this section can differ on mobile (see view-styles). */
    breakpointScoped: {
      type: Boolean,
      default: false,
    },
  },
  setup(props) {
    const onMobile = computed(
      () => store.getters["canvas/breakpoint"] === CanvasBreakpoints.MOBILE
    );
    // Says which view is being edited when this section's values can differ on mobile.
    const showMobileBadge = computed(
      () =>
        onMobile.value && (props.breakpointScoped || canDiffer(props.modifier))
    );
    // A section whose values are one for both views says an edit on mobile changes desktop
    // too. Not the project-wide sidebar ("general-…"), nor Display, which has its own
    // "On this view only".
    const showShared = computed(
      () =>
        onMobile.value &&
        !!props.title &&
        !props.modifier.startsWith("general-") &&
        props.modifier !== "visibility"
    );
    return { showMobileBadge, showShared };
  },
});
</script>
