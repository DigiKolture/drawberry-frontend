<template>
  <PanelStyle :modifier="name" title="Shadow">
    <div class="shadow__style">
      <div class="shadow__style__tab__item">
        <BaseNumberField
          v-model="shadow.y"
          icon="canvas/panel/styles/shadow/y"
          label="Shadow vertical offset"
          :min="-99"
        />
        <BaseNumberField
          v-model="shadow.x"
          icon="canvas/panel/styles/shadow/x"
          label="Shadow horizontal offset"
          :min="-99"
        />
        <BaseNumberField
          v-model="shadow.blur"
          icon="canvas/panel/styles/shadow/blur"
          label="Shadow blur"
          :min="0"
        />
        <BaseNumberField
          v-model="shadow.spread"
          icon="canvas/panel/styles/shadow/spread"
          label="Shadow spread"
          :min="-99"
        />
        <ColorPickerStyle
          :type="ColorPickerTypes.PANEL_BOX_SHADOW_COLOR"
          v-model="shadow.color"
          title="Color"
        />
      </div>
    </div>
  </PanelStyle>
</template>
<script lang="ts">
import { defineComponent, reactive, ref, watch } from "vue";
import PanelStyle from "./PanelStyle.vue";
import BaseNumberField from "../BaseNumberField.vue";
import ColorPickerStyle from "@/components/canvas/panel/ColorPickerStyle.vue";
import { styles } from "@/composables/canvas/styles";
import { ColorPickerTypes } from "@/store/modules/modals/types";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";

export default defineComponent({
  name: "ShadowStyle",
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
  components: { ColorPickerStyle, BaseNumberField, PanelStyle },

  setup(props) {
    const name = "box-shadow";
    const unit = "px";

    const { parseBoxShadow } = styles();
    const { modifier } = modifiersUpdater(props, name);

    let shadow: any = reactive(parseBoxShadow(modifier.value));

    const updateColor = (newVal: any) => {
      shadow.color = newVal;
    };

    watch(shadow, (newVal) => {
      modifier.value = `${newVal.y}${unit} ${newVal.x}${unit} ${newVal.blur}${unit} ${newVal.spread}${unit} ${newVal.color.hex8}`;
    });

    watch(modifier, (newVal) => {
      const parsedShadow = parseBoxShadow(newVal);
      Object.assign(shadow, parsedShadow);
    });

    return {
      name,
      shadow,
      ColorPickerTypes,
      updateColor,
    };
  },
});
</script>
