<template>
  <BaseLayout>
    <section class="workspace-settings">
      <nav class="workspace-settings__side" aria-label="Workspace settings">
        <h5>Workspace</h5>
        <router-link
          v-for="tab in tabs"
          :key="tab.name"
          :to="{ name: tab.name }"
          class="workspace-settings__tab"
        >
          {{ tab.label }}
        </router-link>
      </nav>
      <div class="workspace-settings__main">
        <router-view />
      </div>
    </section>
  </BaseLayout>
</template>
<script lang="ts">
import { defineComponent } from "vue";
import BaseLayout from "@/components/layout/BaseLayout.vue";

// Workspace settings: one tab per child route. Members (roles and permissions) adds
// its own tab here.
const WORKSPACE_SETTINGS_TABS = [
  { name: "BrandKitSettings", label: "Brand kit" },
];

export default defineComponent({
  name: "WorkspaceSettings",
  components: { BaseLayout },
  setup() {
    return { tabs: WORKSPACE_SETTINGS_TABS };
  },
});
</script>
