<template>
  <div class="component__items__container hide" id="component-items">
    <p v-if="showSavedEmpty" class="component__items__empty">
      Nothing saved yet. Select a Section and press ★ Save.
    </p>
    <ComponentItemsContainerListItem
      v-for="(componentItem, itemIndex) in componentItems"
      :key="componentItem.id"
      :component-item="componentItem"
      :item-index="itemIndex"
      :class="{ disabled }"
      @disable="disable"
      @enable="enable"
    >
      {{ disabled }}</ComponentItemsContainerListItem
    >
  </div>
</template>
<script>
import { computed, defineComponent, ref } from "vue";
import ComponentItemsContainerListItem from "@/components/canvas/sidebar/component-items/ComponentItemsContainerListItem.vue";
import store from "@/store";
import { SAVED_CATEGORY_ID } from "@/composables/workspace/saved-component-items";

export default defineComponent({
  name: "ComponentItemsContainer",
  components: { ComponentItemsContainerListItem },

  setup() {
    const componentItems = computed(() => {
      return store.getters["components/componentItems"];
    });
    const disabled = ref(false);

    const showSavedEmpty = computed(
      () =>
        store.getters["components/selectedComponent"]?.id ===
          SAVED_CATEGORY_ID && !componentItems.value?.length
    );

    // watch(
    //   () => selectedComponent.value,
    //   (newComponent, oldComponent) => {
    //     if (newComponent?.id !== oldComponent?.id) {
    //       const modalContent = document.getElementById("component-items");
    //       if (modalContent) {
    //         // Scroll to the top of the component item modal if the selected component changes
    //         modalContent.scrollTo({ top: 0, behavior: "smooth" });
    //       }
    //     }
    //   },
    //   { immediate: true, deep: true }
    // );

    const enable = () => {
      disabled.value = false;
    };
    const disable = () => {
      disabled.value = true;
    };

    return {
      disabled,
      showSavedEmpty,
      enable,
      disable,
      componentItems,
    };
  },
});
</script>

<style scoped>
* {
  box-sizing: content-box;
}
</style>
