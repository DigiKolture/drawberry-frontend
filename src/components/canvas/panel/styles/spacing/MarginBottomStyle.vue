<template>
  <PanelStyle :modifier="name" :name="name" title="Margin bottom">
    <BaseNumberField
      v-model="localStyleValue"
      icon="canvas/panel/styles/margin/bottom"
      label="Margin bottom"
      :max="400"
    />
  </PanelStyle>
</template>

<script lang="ts">
import { defineComponent, ref, watch } from "vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import BaseNumberField from "@/components/canvas/panel/BaseNumberField.vue";
import { helpers } from "@/composables/helpers";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";

export default defineComponent({
  name: "MarginBottomStyle",
  components: { PanelStyle, BaseNumberField },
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
    const name = "margin-bottom";
    const unit = "px";
    const { modifier } = modifiersUpdater(props, name);
    const { isNumeric } = helpers();

    const localStyleValue = ref(modifier.value?.slice(0, -2));

    watch(localStyleValue, (newVal) => {
      if (isNumeric(newVal)) {
        modifier.value = `${newVal}${unit}`;
      }
    });

    watch(modifier, (newVal) => {
      localStyleValue.value = newVal?.slice(0, -2);
    });

    return {
      localStyleValue,
      name,
      unit,
    };
  },
});
</script>
