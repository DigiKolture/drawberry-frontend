<template>
  <div class="projects__empty">
    <h6>Start designing your audience’s inbox</h6>
    <p>Bring your ideas to life!</p>
    <StartProjectCards class="projects__empty__start" :show-title="false" />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import StartProjectCards from "@/components/projects/start/StartProjectCards.vue";

export default defineComponent({
  name: "ProjectsEmpty",
  components: { StartProjectCards },
});
</script>

<style>
.projects__empty__start {
  align-self: stretch;
  margin-top: 32px;
}
</style>
