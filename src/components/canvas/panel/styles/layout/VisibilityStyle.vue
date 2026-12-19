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
import { computed, defineComponent, watch } from "vue";
import BaseSegmentedControl from "@/components/canvas/panel/BaseSegmentedControl.vue";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";
import { HistoryActionTypes } from "@/store/modules/history/types";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import store from "@/store";

export default defineComponent({
  name: "VisibilityStyle",
  components: { PanelStyle, BaseSegmentedControl },
  props: {
    childId: {
      type: String,
      default: "",
      required: false,
    },
    childIndex: {
      type: Number,
      default: -1,
      required: false,
    },
  },

  setup(props) {
    const name = "visibility";
    const { modifier } = modifiersUpdater(
      props,
      name,
      HistoryActionTypes.COMPONENT_CONTENT
    );

    const focusedChildrenElements = computed(() => {
      return store.getters["canvas/focusedChildrenElements"];
    });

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

    watch(modifier, (newVal) => {
      for (const child of focusedChildrenElements.value) {
        child[name] = newVal;
      }
    });

    const changeVisibility = (option: string) => {
      modifier.value = option;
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
