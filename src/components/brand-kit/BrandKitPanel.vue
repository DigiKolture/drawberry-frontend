<template>
  <div class="brand-kit-panel__scrim" @click.self="close" />
  <aside
    class="brand-kit-panel"
    role="dialog"
    aria-label="Brand kit"
    @keydown.esc="close"
  >
    <header class="brand-kit-panel__head">
      <div>
        <h4>Brand kit</h4>
        <p>Shared by your whole Workspace</p>
      </div>
      <div class="brand-kit-panel__icons">
        <a
          :href="fullPage"
          target="_blank"
          rel="noopener"
          aria-label="Open full page"
          title="Open full page"
          >⤢</a
        >
        <button
          type="button"
          aria-label="Close Brand kit"
          title="Close"
          @click="close"
        >
          ✕
        </button>
      </div>
    </header>
    <div class="brand-kit-panel__body">
      <BrandKitEditor layout="panel" />
    </div>
  </aside>
</template>
<script lang="ts">
import { defineComponent } from "vue";
import { useRouter } from "vue-router";
import store from "@/store";
import BrandKitEditor from "./BrandKitEditor.vue";

// The Brand kit editor slid over the Canvas, opened from the Style drawer.
export default defineComponent({
  name: "BrandKitPanel",
  components: { BrandKitEditor },
  setup() {
    const router = useRouter();
    const fullPage = router.resolve({ name: "BrandKitSettings" }).href;
    const close = () =>
      store.commit("workspace/SET_BRAND_KIT_PANEL_OPEN", false);
    return { fullPage, close };
  },
});
</script>
