<template>
  <PanelStyle :modifier="name" :name="name" title="Size">
    <BaseNumberField
      v-model="localValue"
      icon="canvas/panel/styles/typography/size"
      label="Font size"
      :min="1"
      :max="200"
    />
  </PanelStyle>
</template>
<script lang="ts">
import { defineComponent, ref, watch } from "vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import BaseNumberField from "@/components/canvas/panel/BaseNumberField.vue";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";

export default defineComponent({
  name: "FontSizeStyle",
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
    const name = "font-size";
    const unit = "px";

    const { modifier } = modifiersUpdater(props, name);

    const localValue = ref(modifier.value?.slice(0, -2));

    watch(localValue, (newVal) => {
      modifier.value = `${newVal}${unit}`;
    });

    watch(modifier, (newVal) => {
      localValue.value = newVal?.slice(0, -2);
    });

    return {
      localValue,
      name,
    };
  },
});
</script>
