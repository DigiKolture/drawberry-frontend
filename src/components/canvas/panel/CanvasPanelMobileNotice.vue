<template>
  <!-- The panel's heading on mobile: which view an edit applies to (backlog 13). -->
  <header class="canvas__panel__mobile__notice">
    <BaseIcon icon="canvas/workspace/breakpoint/mobile" aria-hidden="true" />
    <h4>Editing mobile</h4>
  </header>
</template>
<script lang="ts">
import { defineComponent } from "vue";
import BaseIcon from "@/components/icon/BaseIcon.vue";

export default defineComponent({
  name: "CanvasPanelMobileNotice",
  components: { BaseIcon },
});
</script>
