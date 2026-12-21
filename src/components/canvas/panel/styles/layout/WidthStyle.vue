<template>
  <PanelStyle v-if="layout" modifier="width" title="Width" breakpoint-scoped>
    <div class="width__style">
      <WidthField />
      <p v-if="sentence" class="width__says" :title="sentenceDetail">
        {{ sentence }}
      </p>
    </div>
  </PanelStyle>
</template>
<script lang="ts">
import { defineComponent } from "vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import WidthField from "@/components/canvas/panel/styles/layout/WidthField.vue";
import { useChildWidth } from "@/composables/canvas/panel/child-width";

/**
 * Width of an element that sits in a Layout container but isn't one itself. A Layout
 * container's own width sits in its Flex layout group.
 */
export default defineComponent({
  name: "WidthStyle",
  components: { PanelStyle, WidthField },
  setup() {
    const { layout, sentence, sentenceDetail } = useChildWidth();
    return { layout, sentence, sentenceDetail };
  },
});
</script>
