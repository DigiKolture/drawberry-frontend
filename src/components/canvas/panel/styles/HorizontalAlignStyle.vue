<template>
  <PanelStyle :modifier="name" title="Horizontal Align">
    <BaseSegmentedControl
      :model-value="modifier"
      :options="alignOptions"
      label="Horizontal align"
      @update:model-value="changeAlignment"
    />
  </PanelStyle>
</template>
<script lang="ts">
import { defineComponent } from "vue";
import PanelStyle from "./PanelStyle.vue";
import BaseSegmentedControl from "@/components/canvas/panel/BaseSegmentedControl.vue";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";
import { HistoryActionTypes } from "@/store/modules/history/types";

export default defineComponent({
  name: "HorizontalAlignStyle",
  components: { BaseSegmentedControl, PanelStyle },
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
    const name = "align";
    const { modifier } = modifiersUpdater(
      props,
      name,
      HistoryActionTypes.COMPONENT_ATTRIBUTE
    );

    const alignOptions = [
      {
        icon: "canvas/panel/styles/horizontal-align/left",
        value: "left",
        label: "Align left",
      },
      {
        icon: "canvas/panel/styles/horizontal-align/center",
        value: "center",
        label: "Align center",
      },
      {
        icon: "canvas/panel/styles/horizontal-align/right",
        value: "right",
        label: "Align right",
      },
    ];

    const changeAlignment = (option: string) => {
      modifier.value = option;
    };

    return {
      name,
      alignOptions,
      modifier,
      changeAlignment,
    };
  },
});
</script>
