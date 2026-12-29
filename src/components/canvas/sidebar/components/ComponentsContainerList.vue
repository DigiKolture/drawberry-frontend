<template>
  <ul class="components__list" id="components-list">
    <ComponentsContainerListItem
      v-for="component in components"
      :key="component.id"
      :component="component"
    />
    <li class="components__list__heading">Your Workspace</li>
    <ComponentsContainerListItem :component="saved" />
  </ul>
</template>
<script>
import { computed, defineComponent, watch } from "vue";
import ComponentsContainerListItem from "./ComponentsContainerListItem";
import store from "@/store";
import {
  SAVED_CATEGORY_ID,
  toComponentItem,
} from "@/composables/workspace/saved-component-items";

export default defineComponent({
  name: "ComponentsContainerList",
  components: { ComponentsContainerListItem },

  setup() {
    const components = computed(() => {
      return store.getters["components/components"];
    });

    // The Workspace's Saved component items, listed like one more Category.
    const saved = computed(() => {
      const items =
        store.getters["workspace/savedComponentItems"].map(toComponentItem);
      return {
        id: SAVED_CATEGORY_ID,
        name: `★ Saved (${items.length})`,
        items,
      };
    });

    // Keep an open ★ Saved list current when a Section is saved meanwhile.
    watch(saved, (current) => {
      if (store.getters["components/selectedComponent"]?.id !== current.id)
        return;
      store.commit("components/SET_SELECTED_COMPONENT", current);
      store.commit("components/SET_COMPONENT_ITEMS", current.items);
    });

    return {
      components,
      saved,
    };
  },
});
</script>
