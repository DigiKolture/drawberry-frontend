<template>
  <!-- data-canvas-chrome: editor UI, never part of the design (see measure.ts). Only
       the small target in the middle takes the pointer, so the Sections' edges and
       corners stay clickable. -->
  <div
    class="assistant__gap"
    :class="{ chosen, bottom: !above }"
    data-canvas-chrome
    data-test="assistant-gap"
  >
    <button
      type="button"
      class="assistant__gap__hit"
      aria-label="Insert a Section here"
      @click.stop="choose"
    >
      <span class="assistant__gap__pill">✦ Insert here</span>
    </button>
    <div class="assistant__gap__line" />
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType } from "vue";
import store from "@/store";
import { Scope } from "@/store/modules/assistant/types";

/**
 * The gap between two Sections (or above the first, or below the last). Hovering a
 * Section shows its gaps faintly, and the target brightens on hover; clicking makes the
 * gap the Assistant's Scope.
 */
export default defineComponent({
  name: "AssistantGapInsert",
  props: {
    /** The Section above the gap; null for the top of the email. */
    after: { type: String as PropType<string | null>, default: null },
    /** Drawn at the top of the Section below it (false: at the bottom of `after`). */
    above: { type: Boolean, default: true },
  },
  setup(props) {
    const scope = computed<Scope | null>(
      () => store.getters["assistant/scope"]
    );
    const chosen = computed(
      () =>
        scope.value?.type === "gap" &&
        store.getters["assistant/gap"]?.after === props.after
    );
    const choose = () => store.dispatch("assistant/chooseGap", props.after);
    return { chosen, choose };
  },
});
</script>
