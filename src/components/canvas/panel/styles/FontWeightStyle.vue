<template>
  <PanelStyle :modifier="name" name="font-weight" title="Weight">
    <div class="font__weight__style">
      <select v-model="weight" class="canvas__select" aria-label="Font weight">
        <option
          v-for="option in options"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </option>
      </select>
    </div>
  </PanelStyle>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import PanelStyle from "./PanelStyle.vue";
import store from "@/store";
import { fonts } from "@/composables/canvas/fonts";
import { modifiers } from "@/composables/canvas/panel/modifiers";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";
import { styleValueAt } from "@/composables/canvas/modifiers/style-value";
import {
  normalizeWeight,
  weightOptions,
} from "@/composables/canvas/font-weights";

export default defineComponent({
  name: "FontWeightStyle",
  components: { PanelStyle },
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
    const name = "font-weight";

    const breakpoint = computed(() => store.getters["canvas/breakpoint"]);

    const { getTargetElement } = modifiers();
    const { modifier } = modifiersUpdater(props, name);
    const { getFont, extractFirstFontFamily } = fonts();

    // This element's own font: the shared store list follows whichever font picker or
    // weight field touched it last, which may be another element's font.
    const variants = computed<string[]>(() => {
      const family = styleValueAt(
        getTargetElement(props.childId, props.childIndex)?.attributes.style
          .value["font-family"],
        breakpoint.value
      );
      return getFont(extractFirstFontFamily(family ?? ""))?.variants ?? [];
    });

    const options = computed(() =>
      weightOptions(variants.value, modifier.value)
    );

    // Shown by name ("Bold"); stored as the CSS number ("700"), even if saved as "bold".
    const weight = computed({
      get: () => normalizeWeight(modifier.value),
      set: (value: string) => {
        modifier.value = value;
      },
    });

    return { name, weight, options };
  },
});
</script>
