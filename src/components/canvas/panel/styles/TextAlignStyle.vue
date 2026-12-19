<template>
  <PanelStyle :modifier="name" title="Text Align">
    <BaseSegmentedControl
      :model-value="modifier"
      :options="alignOptions"
      label="Text align"
      @update:model-value="changeAlignment"
    />
  </PanelStyle>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import PanelStyle from "./PanelStyle.vue";
import BaseSegmentedControl from "@/components/canvas/panel/BaseSegmentedControl.vue";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";

export default defineComponent({
  name: "TextAlignStyle",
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
    const name = "text-align";
    const { modifier } = modifiersUpdater(props, name);

    const alignOptions = [
      {
        icon: "canvas/panel/styles/text-align/left",
        value: "left",
        label: "Align text left",
      },
      {
        icon: "canvas/panel/styles/text-align/center",
        value: "center",
        label: "Align text center",
      },
      {
        icon: "canvas/panel/styles/text-align/right",
        value: "right",
        label: "Align text right",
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
