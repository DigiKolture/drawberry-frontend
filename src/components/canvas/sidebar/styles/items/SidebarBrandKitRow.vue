<template>
  <div class="sidebar__brand-kit">
    <span class="sidebar__brand-kit__dots" aria-hidden="true">
      <i
        v-for="(color, index) in dots"
        :key="index"
        :style="{ background: color.value }"
      />
    </span>
    <span class="sidebar__brand-kit__label">Brand kit</span>
    <button
      type="button"
      class="sidebar__brand-kit__edit"
      aria-label="Edit Brand kit"
      @click="open"
    >
      Edit ›
    </button>
  </div>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import store from "@/store";
import { useBrandKit } from "@/composables/workspace/brand-kit";

// The Workspace's Brand kit at a glance, opening the Brand kit editor over the Canvas.
export default defineComponent({
  name: "SidebarBrandKitRow",
  setup() {
    const { brandKit } = useBrandKit();
    const dots = computed(() => brandKit.value.colors.slice(0, 5));
    const open = () => store.commit("workspace/SET_BRAND_KIT_PANEL_OPEN", true);
    return { dots, open };
  },
});
</script>
