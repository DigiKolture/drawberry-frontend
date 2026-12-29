<template>
  <PanelStyle :modifier="name" name="font" title="Font">
    <div class="font__style">
      <FontPicker v-model="localValue" />
    </div>
  </PanelStyle>
</template>
<script lang="ts">
import { defineComponent, ref, watch } from "vue";
import ObjectId from "bson-objectid";
import PanelStyle from "./PanelStyle.vue";
import FontPicker from "@/components/brand-kit/FontPicker.vue";
import store from "@/store";
import { CanvasBreakpoints } from "@/store/modules/canvas/types";
import { fonts } from "@/composables/canvas/fonts";
import { modifiers } from "@/composables/canvas/panel/modifiers";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";

export default defineComponent({
  name: "FontStyle",
  components: { PanelStyle, FontPicker },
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
    const name = "font-family";

    const { modifier } = modifiersUpdater(props, name);
    const { updateStyle } = modifiers();
    const { extractFirstFontFamily, getFullFamily, getFont, getFontWeights } =
      fonts();

    // Flag to prevent circular updates during redo
    const isUpdatingFromModifier = ref(false);

    // const localValue = ref(extractFirstFontFamily(modifier.value));
    const localValue = ref(extractFirstFontFamily(modifier.value));

    watch(localValue, (newVal, oldValue) => {
      if (!newVal || isUpdatingFromModifier.value) return;

      modifier.value = getFullFamily(newVal);
      const font = getFont(newVal);
      if (font) {
        const weights = getFontWeights(font.variants);
        store.commit("canvas/SET_FONT_WEIGHTS", weights);
      }
      // Reset the weight after changing the font. The font is one value for both views, so
      // the reset is too: desktop first, then mobile drops any weight of its own.
      const group = new ObjectId().toHexString();
      for (const view of [CanvasBreakpoints.DESKTOP, CanvasBreakpoints.MOBILE])
        updateStyle("font-weight", "400", props.childIndex, group, view);
    });

    watch(modifier, (newVal) => {
      // Set flag to prevent triggering localValue watcher
      isUpdatingFromModifier.value = true;
      localValue.value = extractFirstFontFamily(newVal);
      // Reset flag on next tick
      setTimeout(() => {
        isUpdatingFromModifier.value = false;
      }, 0);
    });

    return { name, localValue };
  },
});
</script>
