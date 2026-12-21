<template>
  <div
    class="layers__component__item"
    role="none"
    :id="`layer-component-item-${itemIndex}`"
  >
    <LayerElementDropIndicator v-if="dropIndex === itemIndex" />
    <LayerRow
      section
      :layer-id="sectionElement.id"
      :name="componentItem.componentItemName"
      icon="canvas/sidebar/layers/component"
      :depth="0"
      :has-children="tree.length > 0"
      :expanded="showElements"
      :selected="isSelected(sectionElement.id)"
      :hovered="isHovered(sectionElement.id)"
      :on-path="isFocusedSection && !isSelected(sectionElement.id)"
      :focusable="isFocusable(sectionElement.id)"
      draggable="true"
      @toggle="toggleShowElements"
      @click="select(sectionElement.id)"
      @dblclick="closeAllTabs"
      @mouseenter="hover(sectionElement)"
      @dragstart.self="dragComponentItem($event)"
      @drop="dropComponentItemLayer($event)"
      @dragover="handleDragOver($event)"
      @dragleave="handleDragLeave($event)"
      @dragover.prevent
      @dragenter.prevent
    />
    <div v-if="showElements" role="group">
      <LayerRow
        v-for="{ node, depth } in rows"
        :key="node.id"
        :layer-id="node.id"
        :name="node.name"
        :icon="iconOf(node)"
        :holds="node.holds"
        :depth="depth"
        :has-children="node.children.length > 0"
        :expanded="expandedLayers.has(node.id)"
        :selected="isSelected(node.id)"
        :hovered="isHovered(node.id)"
        :on-path="selectedPath.includes(node.id) && !isSelected(node.id)"
        :hidden="node.hidden"
        :focusable="isFocusable(node.id)"
        can-hide
        @toggle="toggle(node, $event)"
        @eye="toggleVisibility(node)"
        @click="select(node.id)"
        @mouseenter="hover(componentItem.json[node.jsonIndex])"
      />
    </div>
  </div>
</template>
<script lang="ts">
import { computed, defineComponent, nextTick, ref, watch } from "vue";
import LayerRow from "@/components/canvas/sidebar/layers/LayerRow.vue";
import { layers } from "@/composables/canvas/layers";
import { hover as canvasHover } from "@/composables/canvas/hover";
import store from "@/store";
import { drag_and_drop } from "@/composables/canvas/drag_and_drop";
import { focus } from "@/composables/canvas/focus";
import { history } from "@/composables/canvas/history";
import LayerElementDropIndicator from "@/components/canvas/sidebar/layers/utilities/LayerElementDropIndicator.vue";
import { indicators } from "@/composables/canvas/indicators";
import { updateDom } from "@/composables/canvas/update_dom";
import { HistoryActionTypes } from "@/store/modules/history/types";
import {
  LAYER_ICONS,
  LayerNode,
  buildLayerTree,
  expandedLayers,
  layerBranchIds,
  layerPath,
  visibleLayerRows,
} from "@/composables/canvas/layer-tree";

export default defineComponent({
  name: "LayersContainerItem",
  components: { LayerElementDropIndicator, LayerRow },
  props: {
    componentItem: { type: Object, required: true },
    itemIndex: { type: Number, required: true },
    showElements: { type: Boolean, required: true },
  },

  setup(props) {
    const { getComponentElementIndexUsingId, dragComponentItemLayer } =
      layers();
    const { changeComponentItemPosition } = drag_and_drop();
    const { updateElementDom } = updateDom();
    const { removeHoverElement, addHoverToElement } = canvasHover();
    const { validateIndicator } = indicators();
    const { updateHistory } = history();
    const { focusComponentElement, removeCurrentFocus, FOCUS_SCROLL_TYPES } =
      focus();

    const dropIndex = ref(-1);

    const sectionElement = computed(() => props.componentItem.json[0]);
    const tree = computed(() => buildLayerTree(props.componentItem));
    const rows = computed(() => visibleLayerRows(tree.value, expandedLayers));

    const focusedIndex = computed(() => store.getters["canvas/focusedIndex"]);
    const focusedElement = computed(
      () => store.getters["canvas/focusedElement"]
    );
    const currentHoverElement = computed(
      () => store.getters["canvas/currentHoverElement"]
    );
    const isFocusedSection = computed(
      () => focusedIndex.value === props.itemIndex
    );

    // A folded element (a button's link, say) shows as its parent's row.
    const selectedId = computed(() => {
      if (!isFocusedSection.value || !focusedElement.value) return null;
      return focusedElement.value.parent || focusedElement.value.id;
    });
    const selectedPath = computed(() =>
      selectedId.value ? layerPath(tree.value, selectedId.value) : []
    );

    const isSelected = (id: string) => selectedId.value === id;
    const isHovered = (id: string) =>
      currentHoverElement.value?.componentIndex === props.itemIndex &&
      currentHoverElement.value?.id === id;
    // Roving tabindex: the selected row, else the first Section row.
    const isFocusable = (id: string) =>
      selectedId.value
        ? isSelected(id)
        : focusedIndex.value === null &&
          props.itemIndex === 0 &&
          id === sectionElement.value.id;

    const iconOf = (node: LayerNode) => LAYER_ICONS[node.kind];

    const toggleShowElements = () => {
      store.commit("layers/TOGGLE_TAB_STATE", props.itemIndex.toString());
    };

    // Alt/Option-click opens or closes everything below, as in Figma.
    const toggle = (node: LayerNode, e: MouseEvent) => {
      const ids = e.altKey
        ? [node.id, ...layerBranchIds(node.children)]
        : [node.id];
      const open = !expandedLayers.has(node.id);
      ids.forEach((id) =>
        open ? expandedLayers.add(id) : expandedLayers.delete(id)
      );
    };

    const hover = (element: any) => {
      if (!element || element.parent) return;
      removeHoverElement();
      addHoverToElement(props.itemIndex, element.id, props.componentItem);
    };

    const select = (elementId: string) => {
      removeCurrentFocus();
      const jsonIndex = getComponentElementIndexUsingId(
        props.componentItem,
        elementId
      );
      focusComponentElement(
        props.itemIndex,
        jsonIndex,
        FOCUS_SCROLL_TYPES.FROM_LAYER
      );
    };

    const toggleVisibility = (node: LayerNode) => {
      const element = props.componentItem.json[node.jsonIndex];
      const previous = element.visibility || "show";
      const value = previous === "show" ? "none" : "show";
      updateHistory({
        type: HistoryActionTypes.COMPONENT_CONTENT,
        workspaceComponentItemId: props.componentItem.id,
        elementId: element.id,
        modifier: "visibility",
        previousValue: previous,
        value,
      });
      element.visibility = value;
      const components = store.getters["canvas/workspaceComponents"];
      const item = components[props.itemIndex];
      item.html = updateElementDom(item.html, element);
      // Marks the canvas as changed, so it saves.
      store.commit("canvas/SET_WORKSPACE_COMPONENTS", components);
    };

    // A new selection opens the path to its row and brings it into view. Keyed
    // on the selection, not the path: every canvas edit rebuilds the tree, and
    // that must not reopen a branch the designer closed.
    watch(
      selectedId,
      async (id) => {
        if (!id) return;
        const path = layerPath(tree.value, id);
        path.slice(0, -1).forEach((above) => expandedLayers.add(above));
        await nextTick();
        document
          .querySelector(
            `#layer-component-item-${props.itemIndex} [data-layer-id="${id}"]`
          )
          ?.scrollIntoView({ block: "nearest" });
      },
      { immediate: true }
    );

    const dragComponentItem = (e: any) => {
      dragComponentItemLayer(e, props.itemIndex);
    };

    const dropComponentItemLayer = async (e: any) => {
      const toIndex = props.itemIndex;
      const fromIndex = e.dataTransfer.getData("fromLayerComponentItemIndex");
      if (!fromIndex) return;
      dropIndex.value = -1;
      await changeComponentItemPosition(parseInt(fromIndex), toIndex);
    };

    const handleDragOver = (e: any) => {
      const fromIndex = e.dataTransfer.getData("fromLayerComponentItemIndex");
      if (!validateIndicator(fromIndex, props.itemIndex)) return;
      dropIndex.value = props.itemIndex;
    };

    const handleDragLeave = () => {
      dropIndex.value = -1;
    };

    const closeAllTabs = () => {
      store.commit("layers/CLOSE_ALL_TAB_STATES");
    };

    return {
      dropIndex,
      sectionElement,
      tree,
      rows,
      expandedLayers,
      selectedPath,
      isFocusedSection,
      isSelected,
      isHovered,
      isFocusable,
      iconOf,
      toggle,
      toggleShowElements,
      toggleVisibility,
      hover,
      select,
      closeAllTabs,
      handleDragOver,
      handleDragLeave,
      dragComponentItem,
      dropComponentItemLayer,
    };
  },
});
</script>
