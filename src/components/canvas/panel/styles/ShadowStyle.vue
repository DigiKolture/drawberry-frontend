<template>
  <PanelStyle :modifier="name" title="Shadow">
    <div class="shadow__style">
      <BaseNumberField
        v-model="shadow.y"
        icon="canvas/panel/styles/shadow/y"
        label="Shadow Y offset"
        tooltip="Y offset"
        slider
        :min="-200"
        :max="200"
        :slider-min="-20"
        :slider-max="20"
      />
      <BaseNumberField
        v-model="shadow.x"
        icon="canvas/panel/styles/shadow/x"
        label="Shadow X offset"
        tooltip="X offset"
        slider
        :min="-200"
        :max="200"
        :slider-min="-20"
        :slider-max="20"
      />
      <BaseNumberField
        v-model="shadow.blur"
        icon="canvas/panel/styles/shadow/blur"
        label="Shadow blur"
        tooltip="Blur"
        slider
        :min="0"
        :max="200"
        :slider-max="50"
      />
      <BaseNumberField
        v-model="shadow.spread"
        icon="canvas/panel/styles/shadow/spread"
        label="Shadow spread"
        tooltip="Spread"
        slider
        :min="-100"
        :max="100"
        :slider-min="-20"
        :slider-max="20"
      />
      <ColorPickerStyle
        :type="ColorPickerTypes.PANEL_BOX_SHADOW_COLOR"
        v-model="shadow.color"
        title="HEX"
      />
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

/**
 * The Figma "Effects / Shadow active" design: each value has a slider and a number. Sliders
 * cover the usual range for an email card; typing goes further and stretches the slider to
 * match. Offsets and spread can go negative, so their sliders centre on 0.
 */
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
      modifier.value = `${newVal.x}${unit} ${newVal.y}${unit} ${newVal.blur}${unit} ${newVal.spread}${unit} ${newVal.color.hex8}`;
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
