<template>
  <PanelStyle :modifier="name" title="Vertical Align">
    <BaseSegmentedControl
      :model-value="modifier"
      :options="alignOptions"
      label="Vertical align"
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
  name: "VerticalAlignStyle",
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
    const name = "valign";

    const { modifier } = modifiersUpdater(
      props,
      name,
      HistoryActionTypes.COMPONENT_ATTRIBUTE
    );

    const alignOptions = [
      {
        icon: "canvas/panel/styles/vertical-align/top",
        value: "top",
        label: "Align top",
      },
      {
        icon: "canvas/panel/styles/vertical-align/middle",
        value: "middle",
        label: "Align middle",
      },
      {
        icon: "canvas/panel/styles/vertical-align/bottom",
        value: "bottom",
        label: "Align bottom",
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
PanelTabs
