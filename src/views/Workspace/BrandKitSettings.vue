<template>
  <div class="workspace-settings__page">
    <h2>Brand kit</h2>
    <p class="workspace-settings__lead">
      Your logo, colours, fonts and Voice, shared by every project in this
      Workspace. Everything here is optional.
    </p>
    <BrandKitEditor layout="page" />
  </div>
</template>
<script lang="ts">
import { defineComponent, onMounted } from "vue";
import store from "@/store";
import BrandKitEditor from "@/components/brand-kit/BrandKitEditor.vue";

export default defineComponent({
  name: "BrandKitSettings",
  components: { BrandKitEditor },
  setup() {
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
  },
});
</script>
