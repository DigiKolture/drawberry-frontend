<template>
  <PanelStyle :modifier="name" title="Letter spacing">
    <BaseNumberField
      v-model="localValue"
      icon="canvas/panel/styles/typography/letter-spacing"
      label="Letter spacing"
      :min="-20"
      :max="100"
      :step="0.1"
    />
  </PanelStyle>
</template>
<script lang="ts">
import { defineComponent, ref, watch } from "vue";
import PanelStyle from "./PanelStyle.vue";
import BaseNumberField from "@/components/canvas/panel/BaseNumberField.vue";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";

export default defineComponent({
  name: "LetterSpacingStyle",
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
    const name = "letter-spacing";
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
