<template>
  <!-- data-canvas-chrome: editor UI, never part of the design — the compiler's measurement
       skips it (see CANVAS_CHROME_ATTR in composables/canvas/compile/measure.ts). -->
  <div
    class="element-controls"
    :style="elementPositionStyle"
    data-canvas-chrome
  >
    <div v-if="showActions" class="element-controls__actions">
      <button
        draggable="true"
        ref="dragButtonRef"
        @dragstart="handleDragStart"
        @dragend="handleDragEnd"
      >
        <BaseIcon icon="canvas/workspace/element/drag" />
      </button>
      <button @click="duplicate">
        <BaseIcon icon="canvas/workspace/element/duplicate" />
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, watch, nextTick, computed } from "vue";
import store from "@/store";
import BaseIcon from "@/components/icon/BaseIcon.vue";
import { duplicateElements } from "@/composables/canvas/duplicate";
import { helpers } from "@/composables/helpers";
import { elementsDragAndDrop } from "@/composables/canvas/elements/el_drag_and_drop";

export default defineComponent({
  name: "WorkspaceComponentItemFocusedEdit",
  components: { BaseIcon },
  props: {
    itemIndex: {
      type: Number,
      required: true,
    },
  },
  setup(props) {
    const selectedElementId = ref<string | null>(null);
    const elementPositionStyle = ref({ display: "none" }) as any;
    const showActions = ref<boolean>(true);
    const { duplicateItem, getParentBlock } = duplicateElements();
    const { getBlockId, setElementDragData } = elementsDragAndDrop();
    const { find } = helpers();

    const actions = [
      { name: "drag", icon: "canvas/workspace/element/drag" },
      { name: "duplicate", icon: "canvas/workspace/element/duplicate" },
      { name: "display", icon: "canvas/workspace/element/display" },
    ];

    const focusedIndex = computed(() => {
      return store.getters["canvas/focusedIndex"];
    });

    const focusedElement = computed(() => {
      return store.getters["canvas/focusedElement"];
    });

    const workspaceComponents = computed(() => {
      return store.getters["canvas/workspaceComponents"];
    });

    const focusedElementRef = ref<HTMLElement | null>(null) as any;

    const duplicate = () => {
      duplicateItem(focusedIndex.value, focusedElement.value.id);
    };

    const updateElementPosition = async () => {
      await nextTick(); // Wait for DOM updates

      if (focusedIndex.value === null || focusedElement.value === null) {
        elementPositionStyle.value = { display: "none" };
        return;
      }

      const componentContainer = document.getElementById(
        `workspace-component-item-${focusedIndex.value}`
      );
      // const componentContainer = document.getElementById(
      //   `workspace__component__items__list`
      // );

      if (!componentContainer) {
        elementPositionStyle.value = { display: "none" };
        return;
      }

      // const element = componentContainer.querySelector(".focus");
      const element = componentContainer.querySelector(
        `#${focusedElement.value.id}`
      );

      if (!element) {
        elementPositionStyle.value = { display: "none" };
        return;
      }

      // Hide actions for root element or for elements without block attribute
      const componentItem = workspaceComponents.value[focusedIndex.value];
      const hasBlockAttribute = element.hasAttribute("block");
      // const parentBlockId = getParentBlock(componentItem.json, element.id);
      const element2 = find(componentItem.json, "id", element.id);
      const hasParentBlock =
        element2.blockId && element2.children.includes(element2.blockId);

      // if (
      //   !(hasBlockAttribute || hasParentBlock) ||
      //   (componentItem && componentItem.json[0].id === element.id)
      // ) {
      //   showActions.value = false;
      // } else {
      //   showActions.value = true;
      // }

      if (hasBlockAttribute || hasParentBlock) {
        showActions.value = true;
      } else {
        showActions.value = false;
      }

      const containerRect = componentContainer.getBoundingClientRect();
      const elementRect = element.getBoundingClientRect();

      // Hidden so it takes no space: nothing on the Canvas to frame. Its box is 0×0 at
      // the Canvas's corner, where the controls used to float.
      if (elementRect.width === 0 && elementRect.height === 0) {
        elementPositionStyle.value = { display: "none" };
        focusedElementRef.value = element;
        return;
      }

      elementPositionStyle.value = {
        top: `${elementRect.top - containerRect.top}px`,
        left: `${elementRect.left - containerRect.left}px`,
        width: `${elementRect.width}px`,
        height: `${elementRect.height}px`,
        display: "block",
      };

      focusedElementRef.value = element;
    };

    // Watch for changes and update position
    watch(
      () => [
        store.getters["canvas/focusedIndex"],
        store.getters["canvas/focusedElement"],
        store.getters["canvas/workspaceComponents"],
      ],
      updateElementPosition,
      { immediate: true, deep: true }
    );

    const handleDragStart = (e: DragEvent) => {
      if (!focusedElementRef.value || !e.dataTransfer) return;
      const element = focusedElementRef.value;

      const elementId = `workspace-component-item-${focusedIndex.value}`;
      const componentEl = document.getElementById(elementId);
      if (!componentEl) return;

      store.commit("element/SET_IS_DRAGGING", true);
      store.commit("element/SET_LAST_DRAG_FROM_ELEMENT_ID", null);
      store.commit("element/SET_LAST_DRAG_TO_ELEMENT_ID", null);

      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.dropEffect = "move";

      const componentItem = workspaceComponents.value[props.itemIndex];

      /**
       * I am using the blockId because the drag and drop system for elements
       * enables drag and drop ONLY on elements with the block attribute
       */
      const blockId = getBlockId(
        focusedElementRef.value.id,
        componentItem.json
      );

      if (blockId) {
        store.commit("element/SET_FROM_ITEM_ELEMENT_ID", blockId);
        // e.dataTransfer.setData("fromItemElementId", blockId);
        setElementDragData(e, blockId);
      }

      const elementRect = element.getBoundingClientRect();
      const offsetX = e.clientX - elementRect.left;
      const offsetY = e.clientY - elementRect.top;

      e.dataTransfer.setDragImage(element, offsetX, offsetY);

      focusedElementRef.value.classList.add("dragging");
    };

    const handleDragEnd = () => {
      if (!focusedElementRef.value) return;

      focusedElementRef.value.classList.remove("dragging");
      store.commit("element/RESET_ELEMENT_DRAG_AND_DROP");
    };

    return {
      duplicate,
      selectedElementId,
      elementPositionStyle,
      actions,
      showActions,
      handleDragStart,
      handleDragEnd,
    };
  },
});
</script>
