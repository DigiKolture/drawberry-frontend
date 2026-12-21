<template>
  <Teleport to="body">
    <div
      v-show="tooltip.visible"
      :id="TOOLTIP_ID"
      ref="box"
      role="tooltip"
      class="tooltip"
      :class="`tooltip--${place.side}`"
      :style="{ top: `${place.top}px`, left: `${place.left}px` }"
    >
      {{ tooltip.text }}
      <span class="tooltip__arrow" :style="{ left: `${place.arrow}px` }" />
    </div>
  </Teleport>
</template>

<script lang="ts">
import { defineComponent, nextTick, reactive, ref, watch } from "vue";
import { tooltip, TOOLTIP_ID } from "@/composables/tooltip";

const GAP = 8;
const EDGE = 8;

/** The app's tooltip: drawn above everything, kept on screen, placed under its control. */
export default defineComponent({
  name: "BaseTooltip",
  setup() {
    const box = ref<HTMLElement | null>(null);
    const place = reactive({ top: 0, left: 0, arrow: 0, side: "below" });

    const position = async () => {
      if (!tooltip.visible) return;
      await nextTick();
      const el = box.value;
      if (!el) return;
      const { width, height } = el.getBoundingClientRect();
      const { rect } = tooltip;
      const center = rect.left + rect.width / 2;

      const left = Math.min(
        Math.max(center - width / 2, EDGE),
        window.innerWidth - width - EDGE
      );
      const fitsBelow = rect.bottom + GAP + height <= window.innerHeight - EDGE;

      place.side = fitsBelow ? "below" : "above";
      place.top = fitsBelow ? rect.bottom + GAP : rect.top - GAP - height;
      place.left = left;
      place.arrow = Math.min(Math.max(center - left, 8), width - 8);
    };

    watch(() => [tooltip.visible, tooltip.text, tooltip.rect], position, {
      deep: true,
    });

    return { tooltip, TOOLTIP_ID, box, place };
  },
});
</script>
