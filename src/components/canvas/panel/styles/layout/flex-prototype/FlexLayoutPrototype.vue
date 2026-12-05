<!-- PROTOTYPE — host for the Flex layout variants. Shown in the Layout tab, under
     Visibility, when the focused element is a Layout container (display: flex).
     Writes nothing: the stub state and a CSS readout are shown instead. -->
<template>
  <div v-if="f.isFlex.value" class="flex__proto">
    <FlexVariantA v-if="variant === 'A'" :f="f" />
    <FlexVariantB v-else-if="variant === 'B'" :f="f" />
    <FlexVariantC v-else :f="f" />
    <pre class="flex__proto__state">
PROTOTYPE · {{ f.breakpoint.value }} · not saved
{{ f.cssLine.value }}</pre
    >
    <PrototypeSwitcher :variants="variants" :current="variant" />
  </div>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import { useRoute } from "vue-router";
import FlexVariantA from "./FlexVariantA.vue";
import FlexVariantB from "./FlexVariantB.vue";
import FlexVariantC from "./FlexVariantC.vue";
import PrototypeSwitcher from "@/components/helpers/PrototypeSwitcher.vue";
import { flexPrototypeState } from "./flex-prototype-state";

export default defineComponent({
  name: "FlexLayoutPrototype",
  components: { FlexVariantA, FlexVariantB, FlexVariantC, PrototypeSwitcher },
  setup() {
    const route = useRoute();
    const variants = [
      { key: "A", name: "Compact" },
      { key: "B", name: "Live diagram" },
      { key: "C", name: "Labelled rows" },
    ];
    const variant = computed(() => {
      const v = String(route.query.variant || "A").toUpperCase();
      return variants.some((x) => x.key === v) ? v : "A";
    });
    const f = flexPrototypeState();
    return { f, variant, variants };
  },
});
</script>
<style scoped>
.flex__proto {
  display: flex;
  flex-direction: column;
  row-gap: 8px;
}
.flex__proto__state {
  white-space: pre-wrap;
  font-size: 10px;
  line-height: 14px;
  color: #848f9f;
  background: #2d3039;
  border: 1px dashed #e3a33b;
  border-radius: 4px;
  padding: 6px 8px;
}
</style>
