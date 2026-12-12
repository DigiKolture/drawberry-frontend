<template>
  <div class="workspace-settings__page">
    <h2>Brand kit</h2>
    <p class="workspace-settings__lead">
      Your logo, colours, fonts and Voice, shared by every project in this
      Workspace. Everything here is optional.
      <button
        type="button"
        class="workspace-settings__fill"
        @click="filling = true"
      >
        ✦ Fill this in with the Assistant
      </button>
    </p>
    <BrandKitEditor layout="page" />
    <BrandKitAssistant v-if="filling" @close="filling = false" />
  </div>
</template>
<script lang="ts">
import { defineComponent, onMounted, ref } from "vue";
import store from "@/store";
import BrandKitEditor from "@/components/brand-kit/BrandKitEditor.vue";
import BrandKitAssistant from "@/components/brand-kit/BrandKitAssistant.vue";

export default defineComponent({
  name: "BrandKitSettings",
  components: { BrandKitAssistant, BrandKitEditor },
  setup() {
    // "✦ Fill this in with the Assistant" is open.
    const filling = ref(false);
    onMounted(() => {
      store.dispatch("workspace/fetchBrandKit").catch(() =>
        store.dispatch("toast/showToast", {
          message: "Couldn't load the Brand kit.",
          type: "error",
        })
      );
      if (!(store.getters["canvas/googleFonts"] || []).length)
        store.dispatch("canvas/getGoogleFonts").catch(() => undefined);
    });
    return { filling };
  },
});
</script>
