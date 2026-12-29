<template>
  <div class="base" @click="handleGlobalClick">
    <Header />

    <main class="main" :class="{ 'small-screen': isSmallScreen }">
      <slot />
      <ManageConnectors v-if="showManageConnectorsPanel" />
    </main>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted } from "vue";
import Header from "./Header.vue";
import ManageConnectors from "@/components/connectors/ManageConnectors.vue";
import store from "@/store";
import { useRoute } from "vue-router";
import { screenConstraint } from "@/composables/canvas/screen-constraint";

export default defineComponent({
  name: "BaseLayout",
  components: { ManageConnectors, Header },

  setup() {
    const route = useRoute();
    const { isSmallScreen } = screenConstraint();

    const authUser = computed(() => {
      return store.getters["auth/authUser"];
    });

    const showManageConnectors = computed(() => {
      return store.getters["modals/manageConnectors"];
    });

    const isCanvas = computed(() => {
      return route.name === "Canvas";
    });

    const showManageConnectorsPanel = computed(() => {
      return authUser.value && isCanvas.value && showManageConnectors.value;
    });

    onMounted(() => {
      store.dispatch("modals/closeAllModals");
    });

    const handleGlobalClick = (event: any) => {
      // The path is fixed when the click starts, so a click that replaces its own
      // target (a dropdown switching views) still counts as inside the modal.
      const path: any[] = event.composedPath ? event.composedPath() : [];
      const inside = path.some(
        (el) => el && (el.id === "modals" || el.id === "modals-trigger")
      );
      if (inside) return;

      store.dispatch("modals/closeModals");
    };

    return {
      showManageConnectorsPanel,
      isSmallScreen,
      handleGlobalClick,
    };
  },
});
</script>

<style></style>
