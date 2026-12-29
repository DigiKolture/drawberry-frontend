<template>
  <PanelStyle :modifier="name" title="Display">
    <BaseSegmentedControl
      :model-value="modifier"
      :options="alignOptions"
      label="Display"
      size="small"
      @update:model-value="changeVisibility"
    />
  </PanelStyle>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import BaseSegmentedControl from "@/components/canvas/panel/BaseSegmentedControl.vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import store from "@/store";
import {
  Visibility,
  visibilityOf,
} from "@/composables/canvas/elements/layer-visibility";
import { setLayerVisibility } from "@/composables/canvas/panel/visibility-writer";

export default defineComponent({
  name: "VisibilityStyle",
  components: { PanelStyle, BaseSegmentedControl },

  setup() {
    const name = "visibility";
    const focusedElement = computed(
      () => store.getters["canvas/focusedElement"]
    );
    const modifier = computed(() => visibilityOf(focusedElement.value));

    const alignOptions = [
      {
        icon: "canvas/panel/styles/visibility/show",
        value: "show",
        label: "Visible",
      },
      {
        icon: "canvas/panel/styles/visibility/ghost",
        value: "ghost",
        label: "Hidden, keeps its space",
      },
      {
        icon: "canvas/panel/styles/visibility/none",
        value: "none",
        label: "Hidden, takes no space",
      },
    ];

    // The whole layer (the element and what it's drawn with, such as the link around an
    // icon) changes together, as one undo step.
    const changeVisibility = (option: Visibility) => {
      const index = store.getters["canvas/focusedIndex"];
      const component = store.getters["canvas/workspaceComponents"]?.[index];
      if (!component || !focusedElement.value) return;
      setLayerVisibility(
        { componentItemId: component.id, elementId: focusedElement.value.id },
        option
      );
    };

    return {
      name,
      alignOptions,
      modifier,
      changeVisibility,
    };
  },
});
</script>
