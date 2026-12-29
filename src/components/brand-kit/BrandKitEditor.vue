<template>
  <div class="brand-kit" :class="`brand-kit--${layout}`">
    <p class="brand-kit__warn">
      Changes here apply to every project in this Workspace.
    </p>
    <p v-if="!loaded" class="brand-kit__hint">Loading Brand kit…</p>
    <div v-else class="brand-kit__grid">
      <BrandKitLogo />
      <BrandKitColors />
      <BrandKitFonts />
      <BrandKitVoice />
    </div>
  </div>
</template>
<script lang="ts">
import { defineComponent, PropType } from "vue";
import BrandKitLogo from "./BrandKitLogo.vue";
import BrandKitColors from "./BrandKitColors.vue";
import BrandKitFonts from "./BrandKitFonts.vue";
import BrandKitVoice from "./BrandKitVoice.vue";
import { useBrandKit } from "@/composables/workspace/brand-kit";

// The one Brand kit editor: the Workspace settings page and the editor's panel both
// show this. Every edit saves straight away.
export default defineComponent({
  name: "BrandKitEditor",
  components: { BrandKitLogo, BrandKitColors, BrandKitFonts, BrandKitVoice },
  props: {
    layout: { type: String as PropType<"page" | "panel">, default: "page" },
  },
  setup() {
    const { loaded } = useBrandKit();
    return { loaded };
  },
});
</script>
