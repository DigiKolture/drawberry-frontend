<template>
  <!-- data-canvas-chrome: editor UI, never part of the design — the compiler's measurement
       skips it (see CANVAS_CHROME_ATTR in composables/canvas/compile/measure.ts). -->
  <div
    v-if="strips.length"
    class="layout-preview"
    :class="`layout-preview--${color}`"
    data-canvas-chrome
    aria-hidden="true"
  >
    <div
      v-for="(strip, i) in strips"
      :key="i"
      class="layout-preview__gap"
      :style="strip"
    />
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, ref, watch } from "vue";
import store from "@/store";
import {
  canvasElement,
  layoutPreview,
} from "@/composables/canvas/panel/layout-preview";

interface Strip {
  top: string;
  left: string;
  width: string;
  height: string;
}

/** Marks the gaps between a Layout container's items while its gap is being adjusted. */
export default defineComponent({
  name: "WorkspaceLayoutPreview",
  props: {
    itemIndex: {
      type: Number,
      required: true,
    },
  },
  setup(props) {
    const strips = ref<Strip[]>([]);
    const color = computed(() => layoutPreview.color);

    const active = computed(
      () =>
        layoutPreview.showGaps &&
        layoutPreview.color !== "off" &&
        store.getters["canvas/focusedIndex"] === props.itemIndex &&
        !!store.getters["canvas/focusedElement"]
    );

    const measure = async () => {
      await nextTick();
      if (!active.value) {
        strips.value = [];
        return;
      }
      const container = document.getElementById(
        `workspace-component-item-${props.itemIndex}`
      );
      const element = canvasElement(
        props.itemIndex,
        store.getters["canvas/focusedElement"].id
      );
      if (!container || !element) {
        strips.value = [];
        return;
      }

      const style = getComputedStyle(element);
      const vertical = style.flexDirection.startsWith("column");
      // The overlay fills the Section's wrapper, so strips are placed relative to it.
      const origin = (
        container.parentElement ?? container
      ).getBoundingClientRect();
      const box = element.getBoundingClientRect();
      // The content box: the gaps run across it, inside border and padding.
      const content = {
        left:
          box.left +
          parseFloat(style.borderLeftWidth) +
          parseFloat(style.paddingLeft),
        right:
          box.right -
          parseFloat(style.borderRightWidth) -
          parseFloat(style.paddingRight),
        top:
          box.top +
          parseFloat(style.borderTopWidth) +
          parseFloat(style.paddingTop),
        bottom:
          box.bottom -
          parseFloat(style.borderBottomWidth) -
          parseFloat(style.paddingBottom),
      };

      const items = Array.from(element.children)
        .filter((child) => {
          const childStyle = getComputedStyle(child);
          return (
            childStyle.display !== "none" &&
            childStyle.position !== "absolute" &&
            childStyle.position !== "fixed"
          );
        })
        .map((child) => child.getBoundingClientRect())
        .filter((rect) => rect.width > 0 || rect.height > 0)
        .sort((a, b) => (vertical ? a.top - b.top : a.left - b.left));

      const next: Strip[] = [];
      for (let i = 1; i < items.length; i++) {
        const start = vertical ? items[i - 1].bottom : items[i - 1].right;
        const end = vertical ? items[i].top : items[i].left;
        if (end - start < 0.5) continue;
        next.push(
          vertical
            ? {
                top: `${start - origin.top}px`,
                left: `${content.left - origin.left}px`,
                width: `${content.right - content.left}px`,
                height: `${end - start}px`,
              }
            : {
                top: `${content.top - origin.top}px`,
                left: `${start - origin.left}px`,
                width: `${end - start}px`,
                height: `${content.bottom - content.top}px`,
              }
        );
      }
      strips.value = next;
    };

    watch(
      () => [
        active.value,
        layoutPreview.tick,
        store.getters["canvas/breakpoint"],
        store.getters["canvas/focusedElement"],
        store.getters["canvas/workspaceComponents"][props.itemIndex]?.html,
      ],
      measure,
      { immediate: true }
    );

    return { strips, color };
  },
});
</script>
